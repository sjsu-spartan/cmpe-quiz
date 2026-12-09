# Direct Preference Optimization: Loss, Reference Ratios, and Distribution Shift

> **Final exam weight:** Module 4, Post-Training Alignment: RLHF (PPO), GRPO and DPO: **20% of the exam** (post-midterm), the instructor's figure. Topic: DPO and on-policy vs off-policy, about **6.7% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M4 | phase=post | topic="DPO and on-policy vs off-policy" | weight=20.0% -->

## Overview

Direct Preference Optimization (DPO), introduced by Rafailov et al. (2023), eliminates the online reinforcement learning loop by training a language model directly on a static dataset of human or synthetic preferences. Rather than fitting an explicit reward model and optimizing the policy via PPO or GRPO rollouts, DPO reparameterizes the KL-constrained RL objective into a closed-form binary classification-style loss over chosen and rejected response pairs. This simplicity reduces GPU memory usage and engineering overhead, making alignment feasible on modest hardware, while introducing an off-policy distribution shift that limits performance on deep multi-step reasoning tasks.

## Key Concepts

- **Components removed relative to PPO.** PPO typically holds four models in GPU memory (trainable policy, frozen reference policy, reward model, and value critic) and runs an online rollout loop. DPO removes the generation loop, the separate reward model, and the value critic. It retains only two models in memory: the trainable policy $\pi_\theta$ and the frozen reference policy $\pi_{\text{ref}}$, cutting model memory roughly in half relative to PPO.
- **Static preference dataset.** DPO trains off-policy on fixed triples $(x, y_w, y_l)$, where $x$ is the prompt, $y_w$ is the preferred (winning) completion, and $y_l$ is the dispreferred (losing) completion. Unlike standard language modeling, DPO requires labeled preference pairs rather than unlabeled text.
- **Implicit reward formulation.** Under a KL-constrained RL objective with penalty weight $\beta$, the optimal policy relates to the underlying reward by:

$$
r_\theta(x, y) = \beta \log \frac{\pi_\theta(y \mid x)}{\pi_{\text{ref}}(y \mid x)} + \beta \log Z(x)
$$

  Substituting this expression into the Bradley-Terry pairwise preference model causes the intractable partition function $Z(x)$ to cancel in the difference $r_\theta(x, y_w) - r_\theta(x, y_l)$. The language model itself thus serves as an implicit reward model.
- **The DPO objective.** Minimizing the negative log-likelihood of the preference labels yields:

$$
\mathcal{L}_{\text{DPO}}(\theta) = -\mathbb{E}_{(x, y_w, y_l) \sim \mathcal{D}} \left[ \log \sigma \left( \beta \log \frac{\pi_\theta(y_w \mid x)}{\pi_{\text{ref}}(y_w \mid x)} - \beta \log \frac{\pi_\theta(y_l \mid x)}{\pi_{\text{ref}}(y_l \mid x)} \right) \right]
$$

  Here $\sigma(z) = (1 + e^{-z})^{-1}$ is the logistic sigmoid. The loss decreases when the chosen response gains log-probability relative to $\pi_{\text{ref}}$ faster than the rejected response does, and penalizes updates where the rejected response grows faster than the chosen one.
- **Reference log-ratios and length behavior.** Each term $\log \frac{\pi_\theta(y \mid x)}{\pi_{\text{ref}}(y \mid x)}$ measures the policy's shift relative to the frozen reference rather than raw sequence probability. Comparing relative progress against $\pi_{\text{ref}}$ helps avoid naive penalties against longer outputs that naturally have smaller raw probabilities. However, because sequence log-probability is still a sum over all tokens in $y$, the log-ratio magnitude can still grow with response length unless length normalization is explicitly applied.
- **Role of $\beta$.** The hyperparameter $\beta > 0$ corresponds to the KL regularization coefficient in the underlying RL objective: larger $\beta$ anchors $\pi_\theta$ more tightly to $\pi_{\text{ref}}$. Inside the DPO loss, $\beta$ scales the log-ratio margin before the sigmoid, so larger $\beta$ saturates the loss with smaller deviations from $\pi_{\text{ref}}$.
- **Off-policy distribution shift.** Training exclusively on a static dataset is both DPO's main operational advantage and its central theoretical limitation. As $\theta$ updates, the policy's natural generations drift away from the fixed responses in $\mathcal{D}$. The optimizer continues adjusting probabilities on completions the model no longer produces, leaving out-of-distribution behaviors under-constrained.
- **Best-fit tasks versus reasoning limits.** DPO excels at stylistic and behavioral alignment (such as improving politeness, conciseness, tone, or formatting) where static preference pairs capture the target style well. It is less effective for deep multi-step reasoning in mathematics and programming, where on-policy exploration (as in PPO or GRPO) allows the model to generate its own solution attempts, encounter its own mistakes, and refine its search trajectories.

### Common Pitfalls

- **Claiming DPO needs no reference model.** DPO removes the reward model and value critic, but still requires the frozen reference policy $\pi_{\text{ref}}$ to compute both log-ratios.
- **Claiming DPO eliminates rewards entirely.** DPO removes a separate neural reward network, but optimizes an implicit reward proportional to $\beta \log (\pi_\theta / \pi_{\text{ref}})$.
- **Reversing the margin sign.** The chosen log-ratio enters with a positive sign and the rejected log-ratio is subtracted: $\Delta_w - \Delta_l$.
- **Describing DPO as on-policy.** Standard DPO performs no online rollout generation during training; all updates come from static offline pairs.

### ELI5

Instead of building a separate referee to grade new essays the student writes, you hand the student pairs of existing essays marked "better" and "worse." You nudge the student so that, compared to its original habits, it becomes more likely to write the better essay and less likely to write the worse one.

## Worked Examples

### Example 1: Computing the DPO loss for one preference pair

Suppose $\beta = 0.1$ and the sequence log-probabilities for a single pair $(x, y_w, y_l)$ are:

- $\log \pi_\theta(y_w \mid x) = -12.0$ and $\log \pi_{\text{ref}}(y_w \mid x) = -14.0$
- $\log \pi_\theta(y_l \mid x) = -20.0$ and $\log \pi_{\text{ref}}(y_l \mid x) = -19.0$

Step-by-step calculation:

1. Chosen log-ratio shift: $\Delta_w = -12.0 - (-14.0) = +2.0$.
2. Rejected log-ratio shift: $\Delta_l = -20.0 - (-19.0) = -1.0$.
3. Scaled margin: $m = \beta (\Delta_w - \Delta_l) = 0.1 \times (2.0 - (-1.0)) = 0.1 \times 3.0 = 0.30$.
4. Sigmoid probability: $\sigma(0.30) = \frac{1}{1 + e^{-0.30}} = \frac{1}{1.7408} = 0.5744$.
5. Loss: $\mathcal{L}_{\text{DPO}} = -\ln(0.5744) = 0.5544$.

Because the policy already shifted probability upward on $y_w$ and downward on $y_l$ relative to $\pi_{\text{ref}}$, the loss is strictly below $\ln 2 \approx 0.6931$.

### Example 2: Loss at initialization (policy equal to reference)

At the start of DPO training, the trainable policy equals the frozen reference policy ($\pi_\theta = \pi_{\text{ref}} $). Both log-ratios equal zero ($\Delta_w = 0, \Delta_l = 0 $), so the margin is $m = 0$, $\sigma(0) = 0.5$, and:

$$
\mathcal{L}_{\text{DPO}} = -\ln(0.5) = \ln 2 \approx 0.6931
$$

This provides a useful sanity check when monitoring initial training loss.

### Example 3: Scaling the margin with a larger beta

Keep the exact same shifts from Example 1 ($\Delta_w = +2.0, \Delta_l = -1.0 $) and increase $\beta$ from $0.1$ to $0.5$:

1. Scaled margin: $m = 0.5 \times (2.0 - (-1.0)) = 1.50$.
2. Sigmoid probability: $\sigma(1.50) = \frac{1}{1 + e^{-1.50}} = \frac{1}{1.2231} = 0.8176$.
3. Loss: $\mathcal{L}_{\text{DPO}} = -\ln(0.8176) = 0.2014$.

At larger $\beta$, the same policy shift produces a much larger margin and a smaller remaining gradient (since $1 - \sigma(m)$ shrinks), keeping $\pi_\theta$ anchored closer to $\pi_{\text{ref}}$.

## Practice Questions

**Q1.** What data does DPO require, and how does its GPU memory footprint compare to PPO?

> **Answer:** DPO requires a static dataset of labeled preference triples $(x, y_w, y_l)$ containing a prompt, a chosen completion, and a rejected completion. Unlike PPO, which typically loads four models (policy, reference, reward model, and value critic) plus an online generation loop, DPO removes the reward model, critic, and rollout loop, retaining only the trainable policy and frozen reference model (roughly half the model memory of PPO).

**Q2.** Explain each component of the DPO loss and why the partition function $Z(x)$ disappears.

> **Answer:** For each pair $(x, y_w, y_l)$, DPO computes the log probability ratio $\log(\pi_\theta / \pi_{\text{ref}})$ for the chosen and rejected responses, takes their difference $\Delta_w - \Delta_l$, scales by $\beta$, applies the logistic sigmoid $\sigma$, and takes the negative log. Under the Bradley-Terry model, substituting the implicit reward $r_\theta(x, y) = \beta \log(\pi_\theta / \pi_{\text{ref}}) + \beta \log Z(x)$ into $r_\theta(x, y_w) - r_\theta(x, y_l)$ cancels the prompt-dependent partition function $\beta \log Z(x)$.

**Q3.** Explain why the DPO loss equals $\ln 2$ at initialization and what a loss below $\ln 2$ signals about the policy compared with the reference.

> **Answer:** At initialization $\pi_\theta = \pi_{\text{ref}}$, so both log-ratio shifts are $0$, the scaled margin is $0$, $\sigma(0) = 0.5$, and the loss is $-\ln(0.5) = \ln 2 \approx 0.6931$. This is a useful sanity check on the first training step. A loss below $\ln 2$ means the margin $\beta(\Delta_w - \Delta_l)$ is positive, so the policy has raised the chosen response relative to the rejected response compared with the reference, which is the desired direction.

**Q4.** What is off-policy distribution shift in DPO, and why does it make DPO less suitable for complex multi-step reasoning?

> **Answer:** Because DPO trains exclusively on a static offline preference dataset, updating $\theta$ causes the model's generated outputs to drift away from the fixed completions in the dataset. The loss then optimizes preferences over text the current policy rarely generates. Deep multi-step reasoning benefits from on-policy exploration (PPO or GRPO), where the model generates trajectories under its current policy, encounters its own reasoning errors, and learns directly from those states.

**Q5.** How does normalizing against $\pi_{\text{ref}}$ affect sequence length bias in DPO, and what caveat still applies?

> **Answer:** Dividing by $\pi_{\text{ref}}(y \mid x)$ measures relative probability change rather than raw sequence likelihood, which reduces the trivial bias toward shorter responses that carry higher raw probabilities. However, because sequence log-probability is still a sum over all tokens in the response, the total log-ratio $\sum_t \log \frac{\pi_\theta(y_t \mid x, y_{<t})}{\pi_{\text{ref}}(y_t \mid x, y_{<t})}$ can still scale with response length unless explicit per-token length normalization is added.

---

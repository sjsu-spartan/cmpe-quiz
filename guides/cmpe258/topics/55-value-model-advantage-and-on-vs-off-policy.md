# The Value Model, Advantage, and On-Policy vs. Off-Policy Learning

> **Final exam weight:** Module 4, Post-Training Alignment: RLHF (PPO), GRPO and DPO: **20% of the exam** (post-midterm), the instructor's figure. Topic: RLHF and PPO, about **6.7% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M4 | phase=post | topic="RLHF and PPO" | weight=20.0% -->

## Overview

A reward model supplies only one scalar preference score at the end of a response. Updating every token in a $500$-token sequence with that single number gives identical credit or blame to helpful reasoning steps and irrelevant mistakes alike. PPO resolves this credit-assignment problem by introducing a trainable value model (critic) $V_\omega(s_t)$ that estimates expected future return at every token position, enabling per-token advantage estimates $A_t$.

This topic covers how the critic produces advantages via TD errors and Generalized Advantage Estimation (GAE), how token-level probabilities are gathered and reduced into a single scalar actor loss, how the critic is trained with unclipped and clipped squared-error losses, why the critic drives a steep memory cost, and how on-policy methods (PPO, GRPO) compare with off-policy methods (DPO).

## Key Concepts

- **Value model / critic ($V_\omega(s_t) $).** A trainable neural network (typically initialized from the reward model with a scalar value head) that takes the partial sequence state $s_t = (x, y_{<t})$ and predicts the expected cumulative future reward from step $t$ onward.
- **Credit assignment via advantages ($A_t $).** The advantage measures how much better or worse the sampled token $a_t$ turned out compared with the critic's expectation from state $s_t$. If $A_t > 0$, the token outperformed expectations and its probability is increased; if $A_t < 0$, the token underperformed and its probability is decreased.
- **TD error and GAE.** Describing advantage as "actual reward minus predicted value" captures the intuition, but intermediate tokens ($t < T $) receive only small KL penalties rather than the final reward score. PPO therefore computes one-step temporal-difference (TD) errors:

$$\delta_t = r_t + \gamma V(s_{t+1}) - V(s_t)$$

with $V(s_{T+1}) = 0$ at the terminal state, and aggregates them via Generalized Advantage Estimation (GAE):

$$A_t = \sum_{l=0}^{T-t} (\gamma \lambda)^l \delta_{t+l} = \delta_t + \gamma \lambda A_{t+1}$$

where $\gamma \in (0, 1]$ is the discount factor (often $\gamma = 1$ in finite-horizon LLM episodes) and $\lambda \in [0, 1]$ controls the bias-variance tradeoff (commonly $\lambda = 0.95$).
- **Per-token gather and sequence tensors.** A transformer forward pass produces next-token probabilities of shape $(B, T, |\mathcal{V}|)$ (for example, $|\mathcal{V}| = 50{,}000$ or $100{,}000$). An index-gather operation (`torch.gather`) selects the probability of the specific sampled token $a_t$ at each position, producing a $(B, T)$ tensor of scalar probabilities $\pi_\theta(a_t \mid s_t)$. Dividing element-wise by the stored rollout probabilities $\pi_{\text{old}}(a_t \mid s_t)$ yields $T$ probability ratios $r_t(\theta)$ per sequence.
- **Actor loss assembly.** Each token's clipped surrogate term $\min(r_t(\theta) A_t, \mathrm{clip}(r_t(\theta), 1 - \varepsilon, 1 + \varepsilon) A_t)$ is averaged across valid response tokens into a single scalar objective. Optimizers minimize the negated scalar loss $-\mathcal{L}^{\text{CLIP}}(\theta)$ in one backward pass with respect to $\theta$ (not $T$ separate optimizer steps).
- **Critic return target and value loss.** Using the stored rollout value $V_{\text{old}}(s_t)$ and computed GAE advantage $A_t$, the critic's regression target is:

$$R_t = A_t + V_{\text{old}}(s_t)$$

The unclipped value loss is half the mean squared error:

$$\mathcal{L}^{\text{VF}}(\omega) = \frac{1}{2} \mathbb{E}_t \left[ \left( V_\omega(s_t) - R_t \right)^2 \right]$$

To prevent overly aggressive critic updates across mini-batch epochs, PPO implementations often use a clipped value loss with $V_{\text{clipped}}(s_t) = V_{\text{old}}(s_t) + \mathrm{clip}(V_\omega(s_t) - V_{\text{old}}(s_t), -\varepsilon, \varepsilon)$:

$$\mathcal{L}^{\text{VF-CLIP}}(\omega) = \frac{1}{2} \mathbb{E}_t \left[ \max\!\left( \left(V_\omega(s_t) - R_t\right)^2,\; \left(V_{\text{clipped}}(s_t) - R_t\right)^2 \right) \right]$$

Notice the symmetry: the actor maximization objective uses $\min$ (pessimistic lower bound), whereas the critic minimization loss uses $\max$ (pessimistic upper bound).
- **Two losses, two parameter sets.** The actor objective updates $\theta$ while the value loss updates $\omega$. Keeping separate networks prevents representation interference between next-token generation and scalar value prediction, though at substantial VRAM cost.
- **Memory cost of the critic.** Because the critic is a full trainable LLM, it consumes not just weights but also gradients and optimizer states (16 bytes per parameter in full fp32 with AdamW, or $4\times$ the weight memory of a frozen copy). Eliminating this critic is a primary motivation for critic-free methods like GRPO.
- **On-policy vs. off-policy alignment.**
  - **On-policy (PPO, GRPO):** The active policy generates fresh responses during training and learns from feedback on its own outputs. Pro: training data tracks the model's evolving distribution, supporting a higher alignment ceiling. Con: online autoregressive generation is slow and memory-intensive.
  - **Off-policy (DPO):** Trains directly on static, pre-collected preference datasets (generated by an older or external model) without sampling trajectories online. Pro: fast and memory-efficient, with no critic or reward model in memory. Con: performance can degrade when the static dataset diverges from the policy's own generation distribution (distribution shift).
- **Why PPO uses importance-sampling ratios despite being called on-policy.** PPO collects each rollout batch on-policy from $\pi_{\text{old}}$, then reuses that batch for several mini-batch gradient epochs. After the first gradient step, $\pi_\theta \neq \pi_{\text{old}}$, so subsequent steps are slightly off-policy. The ratio $r_t(\theta) = \pi_\theta / \pi_{\text{old}}$ provides an importance-sampling correction, and clipping restricts how far $\pi_\theta$ can stray before fresh rollouts are required.

### Common Pitfalls

- **Confusing $V_{\text{old}}(s_t)$ with the current critic $V_\omega(s_t)$.** Both the return target $R_t = A_t + V_{\text{old}}(s_t)$ and the value-clip center use the rollout-time estimate $V_{\text{old}}(s_t)$, not the live prediction $V_\omega(s_t)$.
- **Approximating intermediate token advantage as $r_t - V(s_t)$.** Because the reward model score arrives at the end of the response, naive $r_t - V(s_t)$ on early tokens ignores future rewards and often flips the sign of the true GAE advantage.
- **Assuming $500$ tokens mean $500$ separate backward passes.** PPO averages the token-level clipped terms across the sequence (and batch) into one scalar loss and runs a single backward pass per mini-batch.
- **Reversing $\min$ and $\max$ between actor and critic clipping.** Actor clipping maximizes a $\min$ (pessimistic lower bound); critic clipping minimizes a $\max$ (pessimistic upper bound).
- **Treating "on-policy" as strictly single-step.** PPO reuses each rollout across multiple mini-batch updates; the probability ratio $r_t(\theta)$ exists precisely to handle the mild staleness introduced after the first update.

### ELI5

The critic is a coach watching a play unfold word by word and predicting the final score from each moment. The advantage is how much better or worse the play actually turned out compared with the coach's prediction, giving each move fair credit or blame. On-policy training is practicing live scrimmages with the current team (accurate but slow); off-policy training is watching old game tapes (fast and cheap, but less useful if the team now plays a very different style).

## Worked Examples

### Example 1: Four-Token Actor Clipped Loss Assembly

Set $\varepsilon = 0.2$ (clip interval $[0.8, 1.2]$) for a four-token response with rollout probabilities $\pi_{\text{old}}$, updated probabilities $\pi_\theta$, and GAE advantages $A_t$:

| $t$ | $\pi_{\text{old}}$ | $\pi_\theta$ | $r_t = \pi_\theta / \pi_{\text{old}}$ | $A_t$ | Unclipped $r_t A_t$ | Clipped $\mathrm{clip}(r_t) A_t$ | Token $\min$ |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | 0.20 | 0.30 | 1.5 | 1.0 | 1.50 | 1.20 | 1.20 |
| 2 | 0.50 | 0.45 | 0.9 | -0.5 | -0.45 | -0.45 | -0.45 |
| 3 | 0.10 | 0.20 | 2.0 | 2.0 | 4.00 | 2.40 | 2.40 |
| 4 | 0.40 | 0.40 | 1.0 | 0.0 | 0.00 | 0.00 | 0.00 |

1. Mean clipped objective over the four tokens:

$$\mathcal{L}^{\text{CLIP}}(\theta) = \frac{1.20 - 0.45 + 2.40 + 0.00}{4} = \frac{3.15}{4} = 0.7875$$

2. Scalar loss passed to the minimizer: $-\mathcal{L}^{\text{CLIP}}(\theta) = -0.7875$.

Tokens 1 and 3 exceed $r_t = 1.2$ with positive advantages, so clipping caps their contributions at $1.20$ and $2.40$ respectively.

### Example 2: Unclipped vs. Clipped Critic Loss

Using the same advantages $A_t$ with rollout values $V_{\text{old}}$, new critic predictions $V_\omega$, and $\varepsilon = 0.2$:

| $t$ | $A_t$ | $V_{\text{old}}$ | $R_t = A_t + V_{\text{old}}$ | $V_\omega$ | $(V_\omega - R_t)^2$ | $V_{\text{clipped}}$ | $(V_{\text{clipped}} - R_t)^2$ | $\max$ error |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | 1.0 | 0.5 | 1.5 | 1.0 | 0.25 | 0.7 | 0.64 | 0.64 |
| 2 | -0.5 | 0.8 | 0.3 | 0.6 | 0.09 | 0.6 | 0.09 | 0.09 |
| 3 | 2.0 | 0.3 | 2.3 | 1.0 | 1.69 | 0.5 | 3.24 | 3.24 |
| 4 | 0.0 | 0.1 | 0.1 | 0.1 | 0.00 | 0.1 | 0.00 | 0.00 |

1. **Unclipped critic loss:**

$$\mathcal{L}^{\text{VF}}(\omega) = \frac{1}{2} \cdot \frac{0.25 + 0.09 + 1.69 + 0.00}{4} = \frac{1}{2} \cdot 0.5075 = 0.25375$$

2. **Clipped critic loss:**

$$\mathcal{L}^{\text{VF-CLIP}}(\omega) = \frac{1}{2} \cdot \frac{0.64 + 0.09 + 3.24 + 0.00}{4} = \frac{1}{2} \cdot 0.9925 = 0.49625$$

For tokens 1 and 3, $V_\omega$ shifted by $+0.5$ and $+0.7$ from $V_{\text{old}}$, exceeding $\varepsilon = 0.2$. Taking the element-wise $\max$ prevents the critic from lowering its loss by jumping beyond $\pm 0.2$ from $V_{\text{old}}$.

### Example 3: GAE vs. Single-Step Reward Minus Value

Consider a two-token sequence $s_1 \to s_2 \to s_3$ (terminal) with $r_1 = 0$, $r_2 = 1$, $V(s_1) = 0.4$, $V(s_2) = 0.6$, $V(s_3) = 0$, $\gamma = 1$, and $\lambda = 0.95$.

1. TD errors:
   - $\delta_2 = r_2 + \gamma V(s_3) - V(s_2) = 1 + 0 - 0.6 = 0.4$.
   - $\delta_1 = r_1 + \gamma V(s_2) - V(s_1) = 0 + 0.6 - 0.4 = 0.2$.
2. GAE advantages (computed backward):
   - $A_2 = \delta_2 = 0.4$.
   - $A_1 = \delta_1 + \gamma \lambda A_2 = 0.2 + (1)(0.95)(0.4) = 0.2 + 0.38 = 0.58$.
3. Comparison with naive single-step $r_1 - V(s_1)$:
   - $r_1 - V(s_1) = 0 - 0.4 = -0.4$, which has the wrong sign because it ignores the terminal reward propagated through $V(s_2)$ and $\delta_2$.

### Example 4: Full-Precision Memory Cost of One 7B Critic

Assume a $7\text{B}$-parameter critic trained in full fp32 with AdamW (ignoring activations, $1\text{ GB} = 10^9\text{ bytes}$):

- Weights (fp32, $4$ B/param): $7 \times 10^9 \times 4 = 28\text{ GB}$.
- Gradients (fp32, $4$ B/param): $7 \times 10^9 \times 4 = 28\text{ GB}$.
- Adam first and second moments ($m, v$ in fp32, $8$ B/param): $7 \times 10^9 \times 8 = 56\text{ GB}$.
- Total trainable critic footprint: $16\text{ B/param} \implies 112\text{ GB}$, which is $4\times$ the $28\text{ GB}$ needed for a frozen fp32 copy.

## Practice Questions

**Q1.** Why does PPO in RLHF use a per-token value model when the reward model already scores every generated response?

> **Answer:** The reward model outputs a single scalar score for the entire response. Applying that sequence score uniformly to every token gives identical credit or blame to strong reasoning tokens and poor filler tokens, creating high gradient variance. The critic predicts expected future return $V_\omega(s_t)$ at every token state, providing a context-specific baseline so GAE advantages $A_t$ isolate which individual tokens improved or hurt the trajectory.

**Q2.** Under PPO clipping, a token has negative advantage and its ratio $r_t(\theta)$ has dropped below $1 - \varepsilon$. Another token has negative advantage and its ratio has risen above $1 + \varepsilon$. Explain whether gradients flow through $r_t(\theta)$ in each case and why.

> **Answer:** In the first case the clipped branch $(1 - \varepsilon) A_t$ is the more negative of the two terms, so the $\min$ selects it. The clipped branch is constant with respect to $r_t(\theta)$, so no gradient flows: the policy has already lowered that token's probability far enough for this update. In the second case the policy moved the wrong way (it raised the probability of a negative-advantage token). The unclipped branch $r_t A_t$ is the more negative term and stays selected, so a nonzero gradient pulls the probability back down.

**Q3.** Why does the clipped critic loss take the element-wise $\max$ of the unclipped and clipped squared errors, and how does this mirror the $\min$ in the actor objective?

> **Answer:** The clipped value $V_{\text{clipped}}$ stays within $\varepsilon$ of the rollout value $V_{\text{old}}$. Taking the $\max$ of the two squared errors keeps the larger (more pessimistic) loss, so the critic gains nothing from jumping far beyond $\pm \varepsilon$ from $V_{\text{old}}$ in one update, even if that jump would lower the unclipped error. The actor maximizes a $\min$ (pessimistic lower bound on the objective), and the critic minimizes a $\max$ (pessimistic upper bound on the loss). Both use the pessimistic choice to discourage oversized updates.

**Q4.** Explain what a TD error and Generalized Advantage Estimation (GAE) compute, and what the parameter $\lambda$ controls.

> **Answer:** The one-step TD error $\delta_t = r_t + \gamma V(s_{t+1}) - V(s_t)$ compares the observed reward plus the next state's predicted value with the current prediction, with $V = 0$ at the terminal state. GAE sums discounted TD errors, $A_t = \sum_l (\gamma \lambda)^l \delta_{t+l}$, and is computed backward as $A_t = \delta_t + \gamma \lambda A_{t+1}$. This lets a reward at the end of the response reach earlier tokens. The parameter $\lambda$ controls the bias-variance tradeoff, and a common value is $0.95$.

**Q5.** PPO is categorized as an on-policy algorithm, yet its loss relies on an importance-sampling ratio $r_t(\theta) = \pi_\theta / \pi_{\text{old}}$. Explain why both facts are true and what the on-policy label means in practice.

> **Answer:** PPO is on-policy in data collection: at the start of every iteration, the active policy generates fresh rollouts and learns from feedback on its own current outputs. However, for sample efficiency, PPO performs multiple mini-batch gradient updates over that same rollout buffer. After the very first gradient step, $\pi_\theta$ differs from the sampling snapshot $\pi_{\text{old}}$, so later mini-batch updates are slightly off-policy. The ratio $r_t(\theta) = \pi_\theta / \pi_{\text{old}}$ reweights samples for this mismatch, and clipping bounds the trust region until the next fresh rollout.

---

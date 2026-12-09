# Do We Need a Value LLM? The GRPO Group Baseline

> **Final exam weight:** Module 4, Post-Training Alignment: RLHF (PPO), GRPO and DPO: **20% of the exam** (post-midterm), the instructor's figure. Topic: GRPO, DeepSeek-R1, and RLVR, about **6.7% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M4 | phase=post | topic="GRPO, DeepSeek-R1, and RLVR" | weight=20.0% -->

## Overview

Proximal Policy Optimization (PPO) relies on a per-token advantage estimate produced by a separate Value LLM (critic) that predicts expected future reward from each token state. Maintaining this critic alongside the policy, reference, and reward models makes standard RLHF memory-intensive and difficult to tune. Group Relative Policy Optimization (GRPO) removes the Value LLM and computes a relative baseline directly from a group of responses sampled for the same prompt. This note explains why PPO needs a value baseline, how the GRPO group baseline replaces it, and what assumptions and edge cases follow.

## Key Concepts

- **Role of the Value LLM in PPO.** The Value LLM (critic) estimates expected future return $V(s_t)$ from any token state $s_t$. PPO defines the advantage as the difference between the observed return and this predicted baseline. A positive advantage indicates that a token performed better than expected, so the update raises its probability; a negative advantage lowers its probability.
- **Memory footprint of four-model PPO.** Standard RLHF with PPO holds four full LLMs in GPU VRAM simultaneously: the trainable Actor (policy $\pi_\theta$), the frozen Reference model ($\pi_{\text{ref}} $), the frozen Reward model ($r_\phi $), and the trainable Critic ($V_\omega$, typically initialized from the Reward model and matching the Actor in size). Because both Actor and Critic store weights, gradients, and optimizer states, peak memory is high.
- **Eliminating the critic in GRPO.** GRPO removes the Value LLM entirely, dropping the active footprint from four LLMs to three (Actor, Reference, and Reward) when using a learned reward model, and reducing trainable models from two to one. (When rule-based verifiers also replace the Reward model, only the Actor and Reference models remain.)
- **Group baseline formula.** For a single prompt $q$, GRPO samples a group of $G$ candidate responses $\{o_1, o_2, \dots, o_G\}$ (for example, $G = 4$ to $8$ in small setups, or $16$ to $64$ in reasoning runs) from the current policy snapshot $\pi_{\text{old}}$. Each response receives a scalar reward $r_i$, and its normalized group advantage is:

$$A_i = \frac{r_i - \mathrm{mean}(\{r_1, \dots, r_G\})}{\mathrm{std}(\{r_1, \dots, r_G\})}$$

- **Relative advantage sign.** A response scoring above the group mean receives $A_i > 0$ and is reinforced; a response scoring below the group mean receives $A_i < 0$ and is suppressed. The advantage measures relative standing within the group rather than an absolute quality score.
- **Sequence-level credit assignment.** Unlike PPO's per-token value baseline, $A_i$ is a single scalar per response that is broadcast across every token in $o_i$.
- **On-policy classification.** Like PPO, GRPO is classified as an on-policy RL method because the policy generates fresh rollouts from the prompt during training. When a rollout batch is reused across multiple inner gradient steps, the probability ratio and PPO-style clipping keep updates close to the sampling policy $\pi_{\text{old}}$.

### Common Pitfalls

- **Confusing "no value model" with "no reward model."** Core GRPO removes only the Value LLM while keeping a Reward model (or an external verifier) to score responses. Replacing the Reward model with deterministic rules is a separate design choice for verifiable tasks.
- **Assuming GRPO produces per-token advantages.** The group formula outputs one scalar $A_i$ per response, not a separate baseline per token.
- **Ignoring zero-variance groups.** When all $G$ responses receive identical rewards, $\mathrm{std}(\{r_1, \dots, r_G\}) = 0$ and the raw formula produces $0 / 0$. Production implementations prevent division by zero by adding a small constant $\epsilon$ (such as $10^{-8}$) to the denominator or explicitly assigning $A_i = 0$.
- **Underestimating small-group variance.** With small $G$ (such as $G = 4$), a single outlier reward shifts both the group mean and standard deviation substantially, increasing batch-to-batch variance in the advantage estimates.

### ELI5

PPO hires a separate full-sized judge network to guess how well each token should do, then rewards tokens that beat the guess. GRPO fires that judge network, asks the model to answer the same question several times, grades all of those answers, and compares each grade against the group average.

## Worked Examples

### Example 1: Group baseline with binary-scale rewards

Suppose a prompt generates $G = 4$ responses with reward model scores $r = (0.99, 0.01, 0.99, 0.01)$.

1. **Group mean:**

$$\mu = \frac{0.99 + 0.01 + 0.99 + 0.01}{4} = \frac{2.00}{4} = 0.50$$

2. **Deviations from the mean:** $+0.49,\; -0.49,\; +0.49,\; -0.49$.
3. **Population standard deviation (dividing by $G = 4$):** each squared deviation is $0.49^2 = 0.2401$, so the variance is $\sigma^2 = 0.2401$ and $\sigma = 0.49$.
4. **Advantages (population convention):**

$$A = \left(\frac{+0.49}{0.49},\; \frac{-0.49}{0.49},\; \frac{+0.49}{0.49},\; \frac{-0.49}{0.49}\right) = (+1,\; -1,\; +1,\; -1)$$

Under the sample standard deviation convention (dividing by $G - 1 = 3$), $s = \sqrt{4 \times 0.2401 / 3} \approx 0.5658$, giving $A \approx (+0.8660, -0.8660, +0.8660, -0.8660)$. Either way, no critic network produced the $0.50$ baseline; responses 1 and 3 receive positive advantages while responses 2 and 4 receive negative advantages.

### Example 2: Degenerate group with identical rewards

Suppose all four responses receive the same score: $r = (0.5, 0.5, 0.5, 0.5)$.

1. **Mean:** $\mu = 0.5$.
2. **Deviations:** $r_i - \mu = 0$ for every response $i \in \{1, 2, 3, 4\}$.
3. **Standard deviation:** $\sigma = 0$.
4. **Result:** the unguarded ratio $0 / 0$ is undefined. Adding a numerical guard $\epsilon = 10^{-8}$ in the denominator gives $A_i = 0 / (0 + 10^{-8}) = 0$ for all four responses, contributing zero advantage gradient.

### Example 3: Model slot count in PPO versus GRPO

| Component | Standard PPO-RLHF | Reward-Model GRPO | Trainable? |
| :--- | :--- | :--- | :--- |
| Actor (Policy $\pi_\theta$) | Loaded | Loaded | Yes |
| Reference ($\pi_{\text{ref}} $) | Loaded | Loaded | No (frozen) |
| Reward ($r_\phi $) | Loaded | Loaded | No (frozen) |
| Critic / Value ($V_\omega $) | Loaded | Removed | Yes (in PPO) |

Dropping the Critic removes one of four full model slots and eliminates one of the two trainable networks (along with its gradients and optimizer states, which dominate training VRAM).

## Practice Questions

**Q1.** Explain how GRPO constructs an advantage baseline without a Value LLM, and state the group advantage formula.

> **Answer:** GRPO samples a group of $G$ responses $\{o_1, \dots, o_G\}$ to the exact same prompt and scores each response to obtain rewards $r_1, \dots, r_G$. It uses the group mean as the baseline and the group standard deviation as the scale: $A_i = (r_i - \mathrm{mean}(\mathbf{r})) / \mathrm{std}(\mathbf{r})$. Because the baseline comes from empirical group statistics rather than a learned value network, no Value LLM is needed.

**Q2.** A student claims that GRPO removes both the value model and the reward model by definition. Clarify what core GRPO removes and when the reward model is also removed.

> **Answer:** Core GRPO removes only the Value LLM (critic), replacing its baseline with group-relative reward normalization while still allowing a Reward LLM to score each response. Removing the Reward LLM is a separate step (used in DeepSeek-R1 for verifiable domains like math and code) where deterministic rule-based verifiers replace learned reward scoring.

**Q3.** Give two statistical consequences of choosing a very small group size (such as $G = 4$) in GRPO.

> **Answer:** First, the empirical mean estimated from only four samples has high variance, so a single unusually strong or weak rollout shifts the baseline significantly for all other responses in the group. Second, the empirical standard deviation is noisy at small $G$, causing the scale of the advantages (and effective update step size) to fluctuate across batches, and increasing the chance of degenerate all-equal groups.

**Q4.** In GRPO, what does the sign of the group advantage $A_i$ mean, and why is it a relative measure rather than an absolute quality score?

> **Answer:** The advantage is $A_i = (r_i - \mathrm{mean}) / \mathrm{std}$ over the group of responses sampled for the same prompt. A response above the group mean gets $A_i > 0$ and is reinforced, and a response below the mean gets $A_i < 0$ and is suppressed. Because the baseline is the group's own mean, the same reward can be positive in one group and negative in another. The value depends only on standing within the group. No critic network is needed to produce the baseline.

**Q5.** Compare PPO and reward-model GRPO in terms of loaded models and why removing the Critic produces an outsized VRAM reduction.

> **Answer:** Standard PPO loads four LLMs (Actor, Reference, Reward, and Critic), of which two (Actor and Critic) are trainable. Reward-model GRPO drops the Critic, leaving three LLMs (Actor, Reference, and Reward) with only the Actor trainable. Because a trainable network stores not just weights but also gradients and optimizer states (such as Adam first and second moments), removing the Critic eliminates roughly half of the trainable memory footprint in addition to its parameter weights.

---

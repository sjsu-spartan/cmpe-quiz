# PPO Clipped Objective, KL Penalty, and Reward Hacking

> **Final exam weight:** Module 4, Post-Training Alignment: RLHF (PPO), GRPO and DPO: **20% of the exam** (post-midterm), the instructor's figure. Topic: RLHF and PPO, about **6.7% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M4 | phase=post | topic="RLHF and PPO" | weight=20.0% -->

## Overview

When a policy directly maximizes a learned reward model without constraints, it inevitably exploits approximation errors in that scorer, producing outputs that receive high scalar scores while degrading in actual quality. This failure mode is known as reward hacking (an instance of Goodhart's Law).

PPO in RLHF relies on two distinct stabilization mechanisms that operate against different anchor policies and timescales. First, a per-token KL divergence penalty anchors the actor $\pi_\theta$ to the frozen SFT reference model $\pi_{\text{ref}}$ across the entire training run. Second, the clipped surrogate objective limits how far the probability ratio between $\pi_\theta$ and the rollout policy $\pi_{\text{old}}$ can move within a single batch update.

## Key Concepts

- **Unconstrained RL objective.** Maximizing raw reward alone, $\max_\theta \mathbb{E}_{x, y \sim \pi_\theta}[r_\phi(x, y)]$, ignores how far $\pi_\theta$ strays from coherent language modeling. Because $r_\phi$ is trained on finite preference data, its predictions become unreliable out of distribution.
- **Reward hacking.** The policy discovers loopholes in the frozen reward model, such as repeating specific phrases, generating sycophantic filler, or emitting nonsensical text that triggers spuriously high reward scores.
- **Sequence-level KL-regularized objective.** Adding a KL penalty anchored to the frozen SFT reference model $\pi_{\text{ref}}$ yields:

$$\max_{\theta} \; \mathbb{E}_{x \sim \mathcal{D},\, y \sim \pi_\theta(\cdot \mid x)} \left[ r_\phi(x, y) - \beta \, D_{\text{KL}}\!\left(\pi_\theta(y \mid x) \,\Vert\, \pi_{\text{ref}}(y \mid x)\right) \right]$$

where $\beta > 0$ scales the penalty strength. For a single sampled trajectory $(x, y)$, the empirical KL-adjusted sequence reward is:

$$R(x, y) = r_\phi(x, y) - \beta \log \frac{\pi_\theta(y \mid x)}{\pi_{\text{ref}}(y \mid x)}$$

- **Token-level reward decomposition.** Because autoregressive sequence probabilities factorize as $\pi(y \mid x) = \prod_{t=1}^{T} \pi(a_t \mid s_t)$, the log-ratio decomposes into a sum over tokens, giving dense per-token rewards:

$$r_t = \begin{cases}
-\beta \log \dfrac{\pi_\theta(a_t \mid s_t)}{\pi_{\text{ref}}(a_t \mid s_t)}, & t < T \\[10pt]
r_\phi(x, y) - \beta \log \dfrac{\pi_\theta(a_T \mid s_T)}{\pi_{\text{ref}}(a_T \mid s_T)}, & t = T
\end{cases}$$

Summing $r_t$ from $t = 1$ to $T$ recovers the sequence-level adjusted reward $R(x, y)$ exactly. Note that on an individual token where $\pi_\theta(a_t \mid s_t) < \pi_{\text{ref}}(a_t \mid s_t)$, the log-ratio is negative so $-\beta \log(\pi_\theta / \pi_{\text{ref}})$ is positive, even though the expected KL divergence $\mathbb{E}_{\pi_\theta}[\log(\pi_\theta / \pi_{\text{ref}})] \ge 0$ is always non-negative.
- **Probability ratio ($r_t(\theta) $).** During mini-batch updates, PPO compares the updated policy against the policy $\pi_{\text{old}}$ that generated the rollout buffer:

$$r_t(\theta) = \frac{\pi_\theta(a_t \mid s_t)}{\pi_{\text{old}}(a_t \mid s_t)} = \exp\!\left(\log \pi_\theta(a_t \mid s_t) - \log \pi_{\text{old}}(a_t \mid s_t)\right)$$

At the first gradient step of a batch, $\pi_\theta = \pi_{\text{old}}$, so $r_t(\theta) = 1$.
- **PPO clipped surrogate objective.** To prevent destructively large policy jumps within a batch, PPO maximizes:

$$\mathcal{L}^{\text{CLIP}}(\theta) = \mathbb{E}_t \left[ \min\!\left( r_t(\theta) A_t,\; \mathrm{clip}\!\left(r_t(\theta),\, 1 - \varepsilon,\, 1 + \varepsilon\right) A_t \right) \right]$$

where $\varepsilon$ is typically $0.1$ to $0.2$ (commonly $\varepsilon = 0.2$, giving the interval $[0.8, 1.2]$).
- **Asymmetric behavior of the $\min$ operator.** The $\min$ selects the more pessimistic (lower) bound:
  - If $A_t > 0$ and $r_t(\theta) > 1 + \varepsilon$, the clipped branch $(1 + \varepsilon) A_t$ is selected and the gradient with respect to $r_t(\theta)$ is zero, removing incentive to push the token probability higher in this batch.
  - If $A_t < 0$ and $r_t(\theta) < 1 - \varepsilon$, the clipped branch $(1 - \varepsilon) A_t$ is more negative and selected, zeroing the gradient so the policy stops lowering that token's probability further in this batch.
  - If the ratio moves in the harmful direction ($A_t < 0$ with $r_t(\theta) > 1 + \varepsilon$, or $A_t > 0$ with $r_t(\theta) < 1 - \varepsilon$), the unclipped branch is smaller (more pessimistic) and stays active, keeping a nonzero gradient that pulls the policy back.
- **Two constraints, two anchors, two timescales.** The KL penalty ($\beta $) anchors $\pi_\theta$ to the frozen $\pi_{\text{ref}}$ across all training iterations to prevent long-run reward hacking. Clipping ($\varepsilon $) anchors $\pi_\theta$ to $\pi_{\text{old}}$ within one batch's mini-batch epochs to stabilize each update. Clipping is a local trust-region heuristic rather than an absolute mathematical proof of global stability; overly large learning rates or extreme advantages can still destabilize training.

### Common Pitfalls

- **Confusing $\pi_{\text{ref}}$ and $\pi_{\text{old}}$.** The KL penalty compares $\pi_\theta$ to the frozen SFT reference $\pi_{\text{ref}}$; the PPO ratio compares $\pi_\theta$ to $\pi_{\text{old}}$, the policy snapshot that generated the current rollout batch.
- **Believing PPO clipping prevents long-run drift from SFT.** Clipping only limits per-update movement relative to $\pi_{\text{old}}$. Because $\pi_{\text{old}}$ resets every iteration, cumulative drift across hundreds of iterations must be controlled by the KL penalty against $\pi_{\text{ref}}$.
- **Thinking clipping stops harmful updates from being penalized.** Because of the $\min$ operator, a ratio moving in the wrong direction (such as $r_t > 1 + \varepsilon$ when $A_t < 0$) remains unclipped and still receives full corrective gradient.
- **Forgetting the negative sign in the KL reward term.** The adjusted reward subtracts $\beta \log(\pi_\theta / \pi_{\text{ref}})$, not adds it.
- **Assuming larger $\beta$ is always better.** Excessively large $\beta$ suppresses learning by locking $\pi_\theta$ near $\pi_{\text{ref}}$, while $\beta \to 0$ invites reward hacking.

### ELI5

An automated judge always has blind spots that a clever writer can game. The KL penalty acts like a long leash tied to the writer's original style, charging a fee whenever the writer wanders too far into weird phrasing. PPO clipping acts like a speed limit on each practice session, capping how much the writer can change its habits in one round so a single lucky draft never causes an extreme overcorrection.

## Worked Examples

### Example 1: Token-Level and Sequence-Level KL-Adjusted Reward

Consider a two-token response with reward model score $r_\phi(x, y) = 0.99$ and KL coefficient $\beta = 0.1$.

| Token $t$ | $\pi_\theta(a_t \mid s_t)$ | $\pi_{\text{ref}}(a_t \mid s_t)$ | Ratio $\pi_\theta / \pi_{\text{ref}}$ | $\ln(\pi_\theta / \pi_{\text{ref}})$ |
| :--- | :--- | :--- | :--- | :--- |
| 1 | 0.90 | 0.30 | 3.0 | 1.098612 |
| 2 | 0.50 | 0.25 | 2.0 | 0.693147 |

**Sequence-level calculation:**

1. Sum of log-ratios: $1.098612 + 0.693147 = 1.791759$.
2. Total KL penalty: $\beta \times 1.791759 = 0.1 \times 1.791759 = 0.179176$.
3. Adjusted sequence reward: $R(x, y) = 0.99 - 0.179176 = 0.810824$.

**Per-token calculation (reward score placed on the terminal token $T = 2$):**

1. $r_1 = -0.1 \times 1.098612 = -0.109861$.
2. $r_2 = 0.99 - 0.1 \times 0.693147 = 0.99 - 0.069315 = 0.920685$.
3. Sum: $r_1 + r_2 = -0.109861 + 0.920685 = 0.810824$.

The per-token rewards sum identically to $R(x, y)$, providing dense regularization at every decoding step.

### Example 2: Evaluating the PPO Clipped Objective Across Four Regimes

Let $\varepsilon = 0.2$, so the clipping interval is $[0.8, 1.2]$. For each case, compare the unclipped term $r A$ with the clipped term $\mathrm{clip}(r, 0.8, 1.2) A$ and take the minimum.

| Case | $r$ | $A$ | Unclipped $r A$ | Clipped $\mathrm{clip}(r) A$ | Objective $\min$ | Gradient through $r$ |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| a | 1.5 | 2 | 3.0 | $1.2 \times 2 = 2.4$ | 2.4 | Zero (clipped) |
| b | 0.5 | -1 | -0.5 | $0.8 \times (-1) = -0.8$ | -0.8 | Zero (clipped) |
| c | 1.5 | -1 | -1.5 | $1.2 \times (-1) = -1.2$ | -1.5 | Nonzero (unclipped) |
| d | 0.9 | 1 | 0.9 | $0.9 \times 1 = 0.9$ | 0.9 | Nonzero (inside interval) |

- **Case a:** Ratio exceeds $1.2$ with positive advantage. The clipped branch is lower, flattening the gradient so the actor gets no extra credit for pushing the token probability past $1.2\times$.
- **Case b:** Ratio drops below $0.8$ with negative advantage. The clipped branch ($-0.8 $) is lower than $-0.5$, flattening the gradient so the actor stops reducing the token probability further in this update.
- **Case c:** Ratio exceeds $1.2$ despite a negative advantage (harmful move). The unclipped branch ($-1.5 $) is lower than $-1.2$, so $\min$ keeps it active and applies a strong corrective gradient.
- **Case d:** Ratio lies inside $[0.8, 1.2]$, so both branches agree and standard policy gradients flow.

### Example 3: Comparing the KL Penalty and PPO Clipping

| Property | KL penalty ($\beta $) | Clipped objective ($\varepsilon $) |
| :--- | :--- | :--- |
| Anchor policy | Frozen SFT reference $\pi_{\text{ref}}$ | Rollout policy $\pi_{\text{old}}$ |
| Effective timescale | Entire RLHF training run | Single PPO iteration (mini-batch epochs) |
| Primary failure prevented | Cumulative drift and reward hacking | Destructive single-batch policy jumps |
| Diagnostic metric | Mean sequence KL $D_{\text{KL}}(\pi_\theta \,\Vert\, \pi_{\text{ref}})$ | Clip fraction (share of tokens outside $[1-\varepsilon, 1+\varepsilon]$) |

## Practice Questions

**Q1.** Explain why maximizing an unconstrained reward model objective leads to reward hacking, and describe a concrete symptom.

> **Answer:** A reward model $r_\phi(x, y)$ is an imperfect neural approximation trained on finite human rankings. Under an unconstrained objective $\max_\theta \mathbb{E}[r_\phi(x, y)]$, gradient ascent actively searches for out-of-distribution inputs where $r_\phi$ overestimates quality. Concrete symptoms include repeating specific trigger words, producing verbose sycophantic filler, or generating incoherent text that earns high RM scores despite failing human evaluation.

**Q2.** The adjusted sequence reward is $R(x, y) = r_\phi(x, y) - \beta \log(\pi_\theta(y \mid x) / \pi_{\text{ref}}(y \mid x))$. Explain how it decomposes into per-token rewards, where the reward model score is placed, and why a single token can receive a positive KL adjustment.

> **Answer:** Because $\pi(y \mid x)$ factorizes over tokens, the log-ratio is a sum of per-token log-ratios, so each token $t < T$ receives $r_t = -\beta \log(\pi_\theta(a_t \mid s_t) / \pi_{\text{ref}}(a_t \mid s_t))$. The reward model score $r_\phi(x, y)$ is added only at the terminal token $T$. Summing $r_t$ over all tokens recovers $R(x, y)$ exactly. On a token where $\pi_\theta < \pi_{\text{ref}}$ the log-ratio is negative, so its adjustment is positive, even though the expected KL divergence over sampled tokens is always non-negative.

**Q3.** With $\varepsilon = 0.2$, $r_t(\theta) = 1.5$, and $A_t = -1$, explain why the PPO objective does not zero out the gradient even though $r_t(\theta)$ exceeds $1 + \varepsilon$.

> **Answer:** The unclipped term is $1.5 \times (-1) = -1.5$, while the clipped term is $1.2 \times (-1) = -1.2$. Because the PPO surrogate takes the minimum of the two terms, it selects $-1.5$ (the unclipped branch). Here the policy increased the probability of a negative-advantage token, which is a harmful move; keeping the unclipped branch preserves a nonzero gradient that pushes the token's probability back down.

**Q4.** Distinguish the roles of $\beta$ and $\varepsilon$ in PPO-RLHF by naming each constraint's anchor policy and operating timescale.

> **Answer:** The coefficient $\beta$ scales the KL divergence penalty between the active policy $\pi_\theta$ and the frozen SFT reference model $\pi_{\text{ref}}$; because $\pi_{\text{ref}}$ never changes, $\beta$ constrains cumulative drift across the entire training run. The parameter $\varepsilon$ sets the clipping bounds $[1 - \varepsilon, 1 + \varepsilon]$ on the probability ratio $\pi_\theta / \pi_{\text{old}}$, where $\pi_{\text{old}}$ is the policy that sampled the current rollout batch; thus $\varepsilon$ bounds step size within a single batch's mini-batch updates.

**Q5.** Why is it inaccurate to claim that PPO clipping alone keeps a policy close to the original SFT model or mathematically proves global training stability?

> **Answer:** First, clipping constrains $\pi_\theta$ only relative to the immediately preceding rollout policy $\pi_{\text{old}}$, which resets every iteration; small clipped steps can still compound into large drift away from the original SFT model unless the KL penalty against $\pi_{\text{ref}}$ is present. Second, clipping flattens the gradient only after a ratio crosses $1 \pm \varepsilon$ in the favorable direction on sampled tokens, acting as a local trust-region heuristic rather than a formal stability proof; large learning rates or noisy advantage estimates can still cause divergence.

---

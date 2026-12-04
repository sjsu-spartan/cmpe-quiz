# The GRPO Objective, Group Advantage, and the KL Term

> **Final exam weight:** Module 4, Post-Training Alignment: RLHF (PPO), GRPO and DPO: **20% of the exam** (post-midterm), the instructor's figure. Topic: GRPO, DeepSeek-R1, and RLVR, about **6.7% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

## Overview

Group Relative Policy Optimization (GRPO) combines three building blocks into a single policy objective: group-relative advantage normalization (replacing the PPO value model), a PPO-style clipped probability ratio surrogate, and a token-level KL divergence penalty against a frozen reference policy. This note examines every term in the objective, how sequence-level advantages interact with per-token ratios and clipping, and how standard deviation and length-normalization conventions affect updates.

## Key Concepts

- **GRPO objective.** For a prompt $q$ with a group of $G$ sampled responses $\{o_1, \dots, o_G\}$ where response $o_i$ has length $T_i$, the objective in its unnormalized token-sum form is:

$$J_{\text{GRPO}}(\theta) = \frac{1}{G} \sum_{i=1}^{G} \sum_{t=1}^{T_i} \left[ \min\left( \rho_{i,t}(\theta) A_i,\; \operatorname{clip}\left(\rho_{i,t}(\theta), 1 - \varepsilon, 1 + \varepsilon\right) A_i \right) - \beta D_{\text{KL}}\left(\pi_\theta \parallel \pi_{\text{ref}}\right)_t \right]$$

- **Group averaging ($\frac{1}{G} \sum_{i=1}^{G}$).** The outer sum averages across the $G$ responses sampled for the same prompt. Normalizing rewards within each group supplies the baseline without a learned critic.
- **Token-level summation and length weighting.** The inner sum runs over every token $t = 1, \dots, T_i$ in response $i$. Without an explicit $\frac{1}{T_i}$ length-normalization factor, longer responses contribute more token terms to the sum than shorter responses with the same advantage. Many implementations (including the original DeepSeekMath formulation) divide each response's inner sum by $T_i$ to weight responses equally regardless of length, whereas removing $\frac{1}{T_i}$ weights every token equally across the group.
- **Importance probability ratio ($\rho_{i,t}$).** Defined per token as:

$$\rho_{i,t}(\theta) = \frac{\pi_\theta(a_{i,t} \mid s_{i,t})}{\pi_{\text{old}}(a_{i,t} \mid s_{i,t})}$$

  It compares the updated policy $\pi_\theta$ against the snapshot $\pi_{\text{old}}$ that generated the rollouts. Immediately after rollout generation, $\pi_\theta = \pi_{\text{old}}$ so $\rho_{i,t} = 1$.
- **Sequence-level ("shared fate") advantage ($A_i$).** The group advantage $A_i = (r_i - \mu) / \sigma$ has no token index $t$. The same scalar $A_i$ is broadcast to every token $t = 1, \dots, T_i$ in response $i$.
- **Clipped surrogate objective.** Inherited from PPO, the term $\min(\rho_{i,t} A_i, \operatorname{clip}(\rho_{i,t}, 1 - \varepsilon, 1 + \varepsilon) A_i)$ restricts updates to a trust region (commonly $\varepsilon = 0.2$, giving clip interval $[0.8, 1.2]$). Taking the minimum forms a pessimistic lower bound:
  - When $A_i > 0$ and $\rho_{i,t} > 1 + \varepsilon$, the clipped value $(1 + \varepsilon) A_i$ is smaller than $\rho_{i,t} A_i$, capping further probability increases.
  - When $A_i < 0$ and $\rho_{i,t} < 1 - \varepsilon$, the clipped value $(1 - \varepsilon) A_i$ is more negative than $\rho_{i,t} A_i$, capping further probability decreases.
  - When a token moves in the wrong direction (such as $A_i < 0$ with $\rho_{i,t} > 1 + \varepsilon$, or $A_i > 0$ with $\rho_{i,t} < 1 - \varepsilon$), $\min$ selects the unclipped term so the full corrective gradient remains active.
- **Token-level KL penalty ($-\beta D_{\text{KL}}$).** Applied directly inside the objective at each token $t$ rather than folded into the reward before advantage normalization. The coefficient $\beta$ controls how tightly $\pi_\theta$ stays anchored to the frozen reference policy $\pi_{\text{ref}}$ to preserve general language capabilities and prevent policy collapse. GRPO implementations commonly use Schulman's nonnegative unbiased per-token estimator:

$$\hat{D}_{\text{KL}}(\pi_\theta \parallel \pi_{\text{ref}})_t = \frac{\pi_{\text{ref}}(a_{i,t} \mid s_{i,t})}{\pi_\theta(a_{i,t} \mid s_{i,t})} - \log \frac{\pi_{\text{ref}}(a_{i,t} \mid s_{i,t})}{\pi_\theta(a_{i,t} \mid s_{i,t})} - 1$$

- **Population versus sample standard deviation.** Dividing variance by $G$ (population) versus $G - 1$ (sample) scales every advantage in the group by the constant factor $\sqrt{G / (G - 1)}$. Response rankings and signs remain identical, while gradient magnitude shifts slightly (most noticeably at small $G$).

### Common Pitfalls

- **Reading $\frac{1}{G}$ as a per-token average.** The factor $\frac{1}{G}$ averages over the $G$ responses in the group, not over the $T_i$ tokens inside each response.
- **Assuming clipping always selects the unclipped product when $A_i < 0$.** Because multiplying by a negative scalar reverses inequalities, for $A_i < 0$ and $\rho_{i,t} < 1 - \varepsilon$, the clipped product $(1 - \varepsilon) A_i$ is more negative (smaller) than $\rho_{i,t} A_i$, so $\min$ selects the clipped bound.
- **Confusing GRPO's KL placement with PPO's reward-level KL.** Standard PPO-RLHF often subtracts $\beta \log(\pi_\theta / \pi_{\text{ref}})$ from the per-token reward before computing advantages; GRPO keeps the reward pure for group normalization and subtracts $-\beta D_{\text{KL}}$ directly in the objective.
- **Overlooking the effect of sequence length.** Without dividing by $T_i$, a 500-token response contributes ten times as many token terms to the gradient sum as a 50-token response with the same $A_i$, which can bias optimization toward longer correct responses or shorter incorrect responses depending on normalization.

### ELI5

GRPO grades each answer relative to its classmates' average, then applies that same grade to every word in the answer. Clipping makes sure no single update moves any word's probability too far at once, and the KL penalty acts like a leash keeping the model close to its starting language skills.

## Worked Examples

### Example 1: Group advantage for G = 4 under both standard deviation conventions

Consider four responses to one prompt with rewards $r = (0.9, 0.2, 0.6, 0.3)$.

1. **Group mean:**

$$\mu = \frac{0.9 + 0.2 + 0.6 + 0.3}{4} = \frac{2.0}{4} = 0.5$$

2. **Deviations from the mean:** $+0.4,\; -0.3,\; +0.1,\; -0.2$.
3. **Sum of squared deviations:** $0.16 + 0.09 + 0.01 + 0.04 = 0.30$.
4. **Population standard deviation (divide by $G = 4$):**
   - Variance: $\sigma^2 = 0.30 / 4 = 0.075$; $\sigma = \sqrt{0.075} \approx 0.2739$.
   - Advantages: $A_1 = +0.4 / 0.2739 = +1.4606$, $A_2 = -0.3 / 0.2739 = -1.0954$, $A_3 = +0.1 / 0.2739 = +0.3651$, $A_4 = -0.2 / 0.2739 = -0.7303$.
   - Sum check: $1.4606 - 1.0954 + 0.3651 - 0.7303 = 0.0000$.
5. **Sample standard deviation (divide by $G - 1 = 3$):**
   - Variance: $s^2 = 0.30 / 3 = 0.10$; $s = \sqrt{0.10} \approx 0.3162$.
   - Advantages: $A_1 = +1.2649$, $A_2 = -0.9487$, $A_3 = +0.3162$, $A_4 = -0.6325$.
   - Sum check: $1.2649 - 0.9487 + 0.3162 - 0.6325 \approx 0$.

Both conventions preserve zero sum and identical response ordering; population advantages are larger by $\sqrt{4/3} \approx 1.155$ (about $15.5\%$).

### Example 2: Clipped surrogate across four token cases (clip = 0.2)

Using the advantages from Example 1 and clip interval $[0.8, 1.2]$, evaluate $\min(\rho A_i, \operatorname{clip}(\rho, 0.8, 1.2) A_i)$:

| Case | $A_i$ | $\rho_{i,t}$ | Unclipped ($\rho_{i,t} A_i$) | Clipped ($\operatorname{clip}(\rho_{i,t}) A_i$) | $\min$ (Active Term) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| a | $+1.4606$ | $1.3$ | $+1.8988$ | $1.2 \times 1.4606 = +1.7527$ | $+1.7527$ (clipped) |
| b | $-1.0954$ | $0.7$ | $-0.7668$ | $0.8 \times (-1.0954) = -0.8763$ | $-0.8763$ (clipped) |
| c | $+0.3651$ | $1.1$ | $+0.4016$ | $1.1 \times 0.3651 = +0.4016$ | $+0.4016$ (inside range) |
| d | $-1.0954$ | $1.3$ | $-1.4240$ | $1.2 \times (-1.0954) = -1.3145$ | $-1.4240$ (unclipped) |

- **Cases a and b:** the policy moved aggressively in the rewarded direction beyond the trust region, so clipping flattens the objective and stops further gradient push.
- **Case c:** the ratio lies inside $[0.8, 1.2]$, so clipping has no effect.
- **Case d:** the token moved in the wrong direction (probability rose despite negative advantage), so $\min$ keeps the unclipped penalty $-1.4240$ to pull the policy back.

### Example 3: Symmetric binary rewards

For $r = (0.99, 0.01, 0.99, 0.01)$, $\mu = 0.50$, deviations are $\pm 0.49$, and population $\sigma = 0.49$, giving exact unit advantages $A = (+1, -1, +1, -1)$.

## Practice Questions

**Q1.** Break down each term in the GRPO objective $J_{\text{GRPO}}(\theta)$ and identify which quantities are computed per response versus per token.

> **Answer:** The factor $\frac{1}{G} \sum_{i=1}^G$ averages across the $G$ responses sampled for one prompt, and the inner sum $\sum_{t=1}^{T_i}$ accumulates over all tokens in response $i$. Inside the sum, $\min(\rho_{i,t} A_i, \operatorname{clip}(\rho_{i,t}, 1-\varepsilon, 1+\varepsilon) A_i)$ is the clipped policy surrogate, and $-\beta D_{\text{KL}}(\pi_\theta \parallel \pi_{\text{ref}})_t$ is the KL regularization penalty. The advantage $A_i$ is computed once per response and broadcast to every token, whereas the probability ratio $\rho_{i,t}$ and the KL divergence term vary at every token $t$.

**Q2.** Given group rewards $r = (0.9, 0.2, 0.6, 0.3)$, calculate the normalized advantages under the population standard deviation and explain why they always sum to zero.

> **Answer:** The mean is $0.5$, the deviations are $+0.4, -0.3, +0.1, -0.2$, the population variance is $0.30 / 4 = 0.075$, and $\sigma = 0.2739$. Dividing each deviation by $0.2739$ gives $+1.4606, -1.0954, +0.3651, -0.7303$. Because deviations around a sample mean always sum to zero ($\sum_i (r_i - \mu) = 0$) and every term is divided by the same positive scalar $\sigma$, the normalized advantages necessarily sum to zero.

**Q3.** For a token with $A_i = -1.0954$ and probability ratio $\rho_{i,t} = 0.7$ under $\varepsilon = 0.2$, compute the unclipped term, the clipped term, and the value chosen by $\min$. Why is this called a pessimistic bound?

> **Answer:** The unclipped product is $0.7 \times (-1.0954) = -0.7668$. Clipping $\rho_{i,t}$ to $[0.8, 1.2]$ gives $0.8$, so the clipped product is $0.8 \times (-1.0954) = -0.8763$. The minimum is $-0.8763$. Because we maximize $J_{\text{GRPO}}$, selecting the lower (more negative) constant $-0.8763$ removes any incentive to push the token probability further below $0.8 \cdot \pi_{\text{old}}$, bounding step size pessimistically.

**Q4.** For $r = (0.9, 0.2, 0.6, 0.3)$, compare the advantage of the $0.9$-reward response under population ($\div G$) versus sample ($\div (G-1)$) standard deviation, and describe the practical impact on training.

> **Answer:** Under population std ($\sigma = 0.2739$), $A_1 = 0.4 / 0.2739 = +1.4606$. Under sample std ($s = 0.3162$), $A_1 = 0.4 / 0.3162 = +1.2649$. Because both conventions divide every deviation by a constant differing by $\sqrt{G / (G - 1)} = \sqrt{4/3} \approx 1.155$, response signs and rankings are identical, and only the effective policy gradient scale changes (by about $15.5\%$ at $G = 4$, shrinking as $G$ grows).

**Q5.** Explain the function of $-\beta D_{\text{KL}}(\pi_\theta \parallel \pi_{\text{ref}})_t$ in GRPO and how its placement differs from standard PPO-RLHF.

> **Answer:** At each token $t$, the KL term penalizes divergence between the active policy $\pi_\theta$ and the frozen reference policy $\pi_{\text{ref}}$, with $\beta$ setting regularization strength so the model retains fluency and avoids reward-hacking collapse. Unlike standard PPO-RLHF, which typically folds the KL penalty into per-token rewards before computing advantages, GRPO leaves the outcome reward $r_i$ untouched for group normalization and subtracts $-\beta D_{\text{KL}}$ directly inside the policy objective.

---

## Group 4A: RLHF, PPO, GRPO, and DPO Alignment

Covers Parts 52 to 61 (Weeks 12 to 13, Post-Midterm).

### RLHF and PPO (Four-Model Architecture)

- **Pipeline:** `Pre-training -> SFT -> Reward Model (Bradley-Terry pairwise preferences) -> On-Policy RL (PPO)`.
- **Four Models in PPO Memory:** **Actor (Policy)**, **Reference Policy** (frozen SFT anchor for KL penalty), **Reward Model** (frozen scalar scorer), and **Critic / Value Model** (trainable baseline estimating expected return per token).
- **PPO Objective & Safeguards:** Clips probability ratio $r_t(\theta) = \pi_\theta / \pi_{\text{old}}$ within $[1 - \epsilon, 1 + \epsilon]$ to avoid destructive updates, and subtracts a **KL penalty** $\beta \, D_{\text{KL}}(\pi_\theta \parallel \pi_{\text{ref}})$ to prevent reward hacking and style collapse.

### GRPO and Reasoning RL (DeepSeek-R1)

- **Eliminating the Value Model:** **GRPO** samples a group of $G$ rollouts $\{o_1, \dots, o_G\}$ per prompt and computes group-relative normalized advantages directly from their rewards:

$$A_i = \frac{r_i - \text{mean}(\mathbf{r})}{\text{std}(\mathbf{r}) + \epsilon}$$

  Dropping the Value LLM cuts training VRAM dramatically while keeping on-policy exploration.
- **Verifiable Rewards (RLVR):** For math and code, replacing learned neural reward models with **hard verifiers** (answer checkers, compilers) eliminates reward-model hacking and powered DeepSeek-R1 / o1 reasoning breakthroughs.
- **GRPO Limits:** **Zero-signal groups** (all $G$ rollouts pass or all fail -> zero variance/gradient), **pass@k vs pass@1 debate** (re-ranking vs genuine capability expansion), **entropy collapse** (loss of exploration diversity), **sparse credit assignment**, and high rollout cost.

### DPO (Direct Preference Optimization)

- Eliminates both the explicit reward model and online RL rollouts by reparameterizing the KL-constrained optimal policy directly into a closed-form classification loss over offline `(chosen, rejected)` pairs $(y_w, y_l)$ relative to $\pi_{\text{ref}}$.
- **Tradeoff:** Much cheaper and sufficient for tone/style ("System 1" alignment), but **off-policy** (vulnerable to distribution shift as the policy drifts away from static preference pairs).

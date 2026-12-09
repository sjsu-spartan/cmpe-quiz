# Why GRPO Works: Difficulty Calibration, Zero-Signal Groups, and the Memory Trade

> **Final exam weight:** Module 4, Post-Training Alignment: RLHF (PPO), GRPO and DPO: **20% of the exam** (post-midterm), the instructor's figure. Topic: GRPO, DeepSeek-R1, and RLVR, about **6.7% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M4 | phase=post | topic="GRPO, DeepSeek-R1, and RLVR" | weight=20.0% -->

## Overview

Introduced in DeepSeekMath (Shao et al., 2024) and popularized at scale in DeepSeek-R1 (DeepSeek-AI, 2025), Group Relative Policy Optimization (GRPO) has become a standard reinforcement learning algorithm for reasoning LLMs. Its effectiveness rests on four mechanisms and engineering trade-offs: automatic difficulty calibration via group normalization, the zero-signal boundary condition when all group rewards match, elimination of PPO's critic memory and lag, and a hardware trade-off that exchanges scarce GPU memory for parallel rollout compute.

## Key Concepts

- **Origin and adoption.** GRPO was introduced in **DeepSeekMath** (Shao et al., 2024) for mathematical reasoning and popularized in **DeepSeek-R1** (DeepSeek-AI, 2025) alongside rule-based verifiable rewards.
- **Automatic difficulty calibration.** Under binary rewards ($r_i \in \{0, 1\} $) with $k$ successes out of $G$ rollouts ($0 < k < G $) and population standard deviation, the normalized advantages take the closed form:

$$A_{\text{success}} = \sqrt{\frac{G - k}{k}}, \qquad A_{\text{failure}} = -\sqrt{\frac{k}{G - k}}$$

  On a hard prompt where only 1 of 8 rollouts succeeds, that rare success receives a large positive advantage ($\sqrt{7} \approx +2.65 $) while each common failure receives a mild penalty ($-1/\sqrt{7} \approx -0.38 $). As the model improves and solves most rollouts, the advantage magnitude shifts toward penalizing rare regressions rather than boosting already-routine successes.
- **Zero-signal groups.** When every rollout in the group obtains the exact same reward (all $1$ on an overly easy prompt, or all $0$ on an overly hard prompt), every deviation $r_i - \mu$ is zero, so every advantage is $0$ (with numerical stability guard $\sigma + \epsilon$). All $G$ rollouts consume generation compute while contributing zero policy-gradient signal from the advantage term. Follow-up variants (such as dynamic sampling in DAPO) filter or resample zero-variance groups to reclaim this wasted compute.
- **Comparability assumption.** Group normalization yields a valid baseline only when all $G$ rollouts are sampled from the **exact same prompt**, scored in the **same environment/verifier**, and generated under the **same policy snapshot** $\pi_{\text{old}}$. Mixing prompts, stale snapshots, or inconsistent verifiers corrupts the empirical mean and standard deviation.
- **Three PPO bottlenecks removed by dropping the Critic.**
  - **VRAM savings:** standard PPO maintains a trainable critic network roughly equal in size to the policy (plus its gradients and optimizer states); removing it nearly halves the RL training memory footprint.
  - **Synchronous baseline (no critic lag):** a learned PPO critic can lag behind a rapidly updating actor and emit stale or biased value baselines; GRPO's empirical group mean always reflects the policy's exact capability at the current training step.
  - **Reduced hyperparameter fragility:** removing the value network eliminates value-loss scaling, critic learning rates, GAE parameters, and critic divergence failure modes.
- **Hardware fit (VRAM vs. compute trade-off).** Modern AI accelerators are primarily constrained by High Bandwidth Memory (HBM / VRAM) capacity rather than raw compute (FLOPS). GRPO frees HBM by eliminating the critic and pays for it with additional rollout generation compute ($G = 16$ to $64$ samples per prompt). Optimized inference engines such as **vLLM** (using paged KV caches and continuous batching) make generating large rollout groups fast and economical.
- **Parallel search in verifiable domains.** In mathematics and coding, where compilers or symbolic verifiers provide exact binary feedback, sampling a large group (such as $G = 64$) acts as parallel search over reasoning trajectories. Even when single-attempt accuracy (`pass@1`) is low, finding a single valid chain of thought out of 64 rollouts gives it a strong positive advantage ($\sqrt{63} \approx +7.94 $) that pulls the policy toward that reasoning strategy.

### Common Pitfalls

- **Assuming automatic difficulty calibration guarantees signal on every prompt.** Calibration breaks down at the two extremes ($k = 0$ and $k = G$), where identical rewards produce zero advantage and waste rollout compute.
- **Treating GRPO's memory reduction as free.** Eliminating the critic saves HBM capacity, but sampling $G$ rollouts per prompt shifts the bottleneck toward inference/rollout generation compute.
- **Pooling rollouts across different prompts into one group baseline.** Normalization requires all $G$ responses to share one prompt, one environment, and one policy snapshot; pooling across prompts compares easy prompts against hard prompts and distorts credit assignment.
- **Ignoring the prompt-diversity trade-off for a fixed response budget.** For a fixed global batch size of responses, doubling the group size $G$ halves the number of distinct prompts seen per optimizer step.

### ELI5

Grading a quiz on a curve makes one right answer on a super-hard question stand out dramatically, so the model learns a lot from that lucky breakthrough. If everyone gets 100% or everyone gets 0%, nobody stands out and the model learns nothing, even though it spent time writing all those answers.

## Worked Examples

### Example 1: Binary advantage when 1 of 8 rollouts succeeds

Suppose $G = 8$ rollouts on a hard prompt produce rewards $r = (1, 0, 0, 0, 0, 0, 0, 0)$.

1. **Group mean:** $\mu = 1 / 8 = 0.125$.
2. **Deviations:** $+0.875$ for the success, $-0.125$ for each of the $7$ failures.
3. **Population variance ($\div 8 $):**

$$\sigma^2 = \frac{0.875^2 + 7 \times (-0.125)^2}{8} = \frac{0.765625 + 0.109375}{8} = \frac{0.875}{8} = 0.109375$$

   Standard deviation: $\sigma = \sqrt{0.109375} \approx 0.3307$.
4. **Advantages (population convention):**
   - Success: $A_{\text{success}} = 0.875 / 0.3307 \approx +2.6458$ (exact value $\sqrt{7}$).
   - Each failure: $A_{\text{failure}} = -0.125 / 0.3307 \approx -0.3780$ (exact value $-1/\sqrt{7}$).
   - Check sum: $2.6458 + 7 \times (-0.3780) = 2.6458 - 2.6460 \approx 0$.
5. **Sample standard deviation ($\div 7 $):** $s^2 = 0.875 / 7 = 0.125$, $s = \sqrt{0.125} \approx 0.3536$, giving $A_{\text{success}} \approx +2.4749$ and $A_{\text{failure}} \approx -0.3536$.

Under either convention, the lone breakthrough receives roughly $7\times$ the magnitude of each failure penalty.

### Example 2: Zero-signal group when all 8 rollouts succeed

If rewards are $r = (1, 1, 1, 1, 1, 1, 1, 1)$:

1. **Mean:** $\mu = 1$.
2. **Deviations:** $1 - 1 = 0$ for all $8$ responses.
3. **Standard deviation:** $\sigma = 0$.
4. **Advantages:** with numerical guard $\epsilon > 0$, $A_i = 0 / (0 + \epsilon) = 0$ for every response.

All $8$ rollouts consumed generation compute but yielded zero advantage gradient. The exact same collapse occurs if all $8$ rollouts score $0$.

### Example 3: Rollout budget versus prompt diversity

Consider a global batch budget of $1{,}024$ generated responses per training step:

- At $G = 64$ rollouts per prompt, each batch covers $1{,}024 / 64 = 16$ distinct prompts (high parallel search depth, lower prompt diversity per step).
- At $G = 16$ rollouts per prompt, each batch covers $1{,}024 / 16 = 64$ distinct prompts (four times more prompts per step, but higher chance of zero-signal all-fail groups on hard prompts).

## Practice Questions

**Q1.** Explain why a hard prompt where only one rollout in a group succeeds produces a strong learning signal in GRPO under binary rewards.

> **Answer:** The group mean is low, so the single success deviates far above it and receives a large positive advantage. Each of the many failures deviates only slightly below the mean and receives a mild penalty. The rare valid trajectory is strongly reinforced while common failures are lightly penalized. As the model improves and most rollouts succeed, the weighting shifts toward penalizing rare regressions instead of boosting routine successes.

**Q2.** What happens when all $G$ responses in a group receive the same reward, and why is this a major efficiency concern in GRPO training?

> **Answer:** Every response equals the group mean, so every deviation is $0$, the group standard deviation is $0$, and (with a stability epsilon) every normalized advantage is $0$. The policy receives no advantage gradient from that prompt even though generating all $G$ rollouts consumed substantial inference compute, motivating dynamic sampling methods that filter or replace zero-variance groups.

**Q3.** State the three-part comparability assumption required for a valid GRPO group baseline and give one example of violating it.

> **Answer:** All $G$ responses in a group must be sampled from one prompt, evaluated under one environment/verifier, and generated by one policy snapshot $\pi_{\text{old}}$. Pooling rollouts from two prompts of different difficulty into a single group violates this assumption because easy prompts inflate the shared mean, causing valid-effort responses on harder prompts to receive artificially negative advantages.

**Q4.** Summarize the three advantages GRPO gains over PPO by removing the Value LLM.

> **Answer:** First, **VRAM efficiency**: dropping a critic roughly equal in size to the policy (along with its optimizer states and gradients) nearly halves training memory. Second, **synchronous baselines**: the empirical group mean always matches the policy's exact capability at the current step instead of lagging behind like a separately trained critic. Third, **simpler tuning**: removing value loss, critic learning rates, and critic-instability failure modes shrinks the hyperparameter search space.

**Q5.** Explain how GRPO aligns with modern GPU hardware bottlenecks and what cost replaces the memory saved by dropping the critic.

> **Answer:** Modern AI accelerators are primarily bottlenecked by High Bandwidth Memory (HBM) capacity rather than raw compute (FLOPS). GRPO trades HBM (removing the critic) for additional rollout generation compute (sampling 16 to 64 responses per prompt). Optimized inference engines like vLLM lower the wall-clock cost of parallel rollouts, though rollout generation remains the dominant compute budget constraint.

---

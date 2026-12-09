# GRPO Limits: Pass@k, Entropy Collapse, Sparse Credit, and Rollout Cost

> **Final exam weight:** Module 4, Post-Training Alignment: RLHF (PPO), GRPO and DPO: **20% of the exam** (post-midterm), the instructor's figure. Topic: GRPO, DeepSeek-R1, and RLVR, about **6.7% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M4 | phase=post | topic="GRPO, DeepSeek-R1, and RLVR" | weight=20.0% -->

## Overview

Group Relative Policy Optimization (GRPO) removes the learned value critic by normalizing rewards within a group of sampled completions per prompt. While the clipped surrogate update is mathematically straightforward, practical post-training with GRPO runs into four core bottlenecks: whether RL expands capability or merely sharpens existing distributions (pass@1 versus pass@k), loss of output diversity (entropy collapse), delayed sequence-level credit assignment over long reasoning traces, and the high compute cost of autoregressive rollout generation. Alongside these limits, deterministic rule-based verifiers (as used in DeepSeek-R1) illustrate how verifiable tasks replace subjective neural reward models while introducing their own design considerations.

## Key Concepts

- **Pass@1 and pass@k.** Pass@1 is the probability that a model produces a correct answer on its first sampled attempt. Pass@k is the probability that at least one correct answer appears among $k$ independent attempts. For a prompt with per-sample success probability $p$, the expected pass@k is $1 - (1 - p)^k$; empirically, with $n \ge k$ samples and $c$ correct completions, the unbiased estimator is $1 - \binom{n - c}{k} / \binom{n}{k}$.
- **Capability expansion versus distribution sharpening.** Comparing pass@1 and pass@k before and after RL tests what post-training actually achieved. When pass@1 rises sharply while pass@k remains flat for large $k$, RL is primarily sharpening the output distribution, acting as a re-ranker that concentrates probability mass on correct paths the base model could already sample. Genuine capability expansion requires pass@k to rise as well, and the extent to which RL expands the frontier across benchmarks remains an active research debate.
- **Sampling and verifiers as the primary walls.** In modern reasoning RL, the policy-gradient optimization math is rarely the limiting factor. Performance is bounded instead by the quality and diversity of sampled rollouts and by the fidelity of the verifier scoring them.
- **Entropy collapse.** GRPO relies on reward variance across a group of $G$ rollouts to compute non-zero relative advantages:

$$
A_i = \frac{r_i - \bar{r}}{\sigma_r + \epsilon}, \qquad \bar{r} = \frac{1}{G} \sum_{j=1}^{G} r_j
$$

  If policy updates are too aggressive, the policy becomes overconfident and its token-level entropy drops sharply. When all $G$ rollouts converge to the same response (or the same reward), every deviation $r_i - \bar{r}$ equals zero, so $A_i = 0$ for every trajectory and learning stalls on that prompt. Probability-ratio clipping and KL penalties against the reference policy serve not only to stabilize updates, but also as entropy management mechanisms that preserve exploration diversity.
- **Sparse, delayed credit assignment.** In reasoning tasks, a single scalar outcome reward covers an entire multi-thousand-token chain of thought (for instance, a 10,000-token response). Because GRPO broadcasts the sequence-level advantage $A_i$ uniformly to every token position in the trajectory, the optimizer cannot distinguish the decisive reasoning step from dead-end detours or boilerplate tokens. This makes gradient estimates noisy and slows learning.
- **Rollout compute cost.** Generating $G$ long completions per prompt (for example, $G = 64$ multi-thousand-token trajectories) requires far more autoregressive forward-pass compute and KV-cache memory bandwidth than computing the policy gradients during the backward pass. Sample efficiency, measured as capability gain per generated rollout, is therefore the primary compute constraint, motivating fast rollout engines, asynchronous sampling, and denser-feedback single-rollout objectives.
- **Rule-based verifiable rewards.** Reasoning pipelines such as DeepSeek-R1 replace neural reward models with deterministic programmatic checks: verifying structural formatting (such as `<think>...</think>` reasoning tags), checking exact or symbolic equivalence of final mathematical answers against ground truth, and compiling generated code against unit test suites. Deterministic verifiers eliminate the subjectivity and reward hacking vulnerability of learned neural judges, encouraging longer chains of thought, verification, and backtracking, though they still require careful engineering for reward weighting, symbolic equivalence parsing, and test coverage.

### Common Pitfalls

- **Equating higher pass@1 with new capability.** Rising pass@1 alone can result from probability sharpening over solutions the base model already sampled; check pass@k at larger $k$ to evaluate frontier expansion.
- **Treating clipping and KL penalties purely as numerical stabilizers.** Both terms also slow entropy decay so that sampled groups retain the diversity GRPO requires to form non-zero advantages.
- **Expecting a better optimizer to fix sparse credit.** Sequence-level credit noise is inherent to using one terminal scalar reward per trajectory; resolving it requires denser step-level or token-level supervision (such as process reward models or on-policy distillation).
- **Conflating rollout cost with critic memory.** Removing the critic saves GPU memory compared to PPO, whereas rollout cost is a generation-time compute bottleneck driven by autoregressive decoding over $G$ long responses per prompt.

### ELI5

If a student tries the same math problem 64 times and writes the exact same answer every time, comparing the 64 attempts gives zero hint about what to improve. And if a teacher hands back a single pass/fail grade on a 10-page solution without marking individual steps, the student cannot tell which step earned the score and which step was wasted effort.

## Worked Examples

### Example 1: Reading pass@1 and pass@16 together

Consider a model evaluated before and after GRPO under two hypothetical post-training outcomes:

| Model | pass@1 | pass@16 | Interpretation |
| :--- | :---: | :---: | :--- |
| Before RL | 0.40 | 0.80 | Baseline distribution |
| After RL (Case A) | 0.65 | 0.80 | Distribution sharpening (re-ranking) |
| After RL (Case B) | 0.65 | 0.90 | Sharpening plus frontier expansion |

In Case A, pass@1 increases by $0.25$ while pass@16 stays fixed at $0.80$. The model became much better at placing a solvable path first, without solving prompts that were previously unreachable in 16 draws. In Case B, pass@16 also increases by $0.10$, indicating that the policy now reaches correct solutions on prompts it previously missed even across 16 samples.

### Example 2: Zero advantage under entropy collapse

Suppose a prompt is sampled with group size $G = 64$, and aggressive updates have collapsed policy entropy so that all 64 rollouts emit the same response and receive identical reward $r_i = 1$:

1. Group mean: $\bar{r} = \frac{1}{64} \sum_{i=1}^{64} 1 = 1$.
2. Group standard deviation: $\sigma_r = \sqrt{\frac{1}{64} \sum_{i=1}^{64} (1 - 1)^2} = 0$.
3. Advantage for every rollout $i \in \{1, \dots, 64\}$:

$$
A_i = \frac{1 - 1}{0 + \epsilon} = 0
$$

Because every $A_i = 0$, the policy gradient contribution for this prompt is identically zero even though 64 long trajectories were generated and scored.

### Example 3: Uniform credit broadcast on a 10,000-token trajectory

Suppose a 10,000-token reasoning trajectory receives a positive group-normalized advantage $A_i = +1.2$. Under GRPO's sequence-level broadcast, every token $t \in \{1, \dots, 10{,}000\}$ receives the exact same weight $A_i = +1.2$. Even if tokens $4{,}000$ to $4{,}200$ contained the key algebraic insight while tokens $1{,}000$ to $3{,}500$ were an unproductive detour, the gradient increases the log-probability of both regions equally.

## Practice Questions

**Q1.** Define pass@1 and pass@k, and explain what it indicates when pass@1 increases substantially while pass@k remains flat.

> **Answer:** Pass@1 is the probability that a single sampled attempt is correct, whereas pass@k is the probability that at least one correct answer appears within $k$ independent attempts. When pass@1 rises while pass@k remains flat, RL is acting mainly as a distribution sharpener or re-ranker that boosts the probability of correct paths the base model could already generate, rather than expanding the set of problems the model can solve.

**Q2.** Why does GRPO depend on output diversity within each group, and how do clipping and KL regularization help prevent training from stalling?

> **Answer:** GRPO constructs its baseline from the mean reward across $G$ sampled responses for the same prompt. If entropy collapses and all rollouts produce identical rewards, every deviation $r_i - \bar{r}$ becomes zero, yielding $A_i = 0$ and zero gradient signal. Clipping limits abrupt probability-ratio jumps and the KL penalty anchors the policy toward the reference distribution, slowing entropy collapse so rollouts remain diverse.

**Q3.** Explain the sparse, delayed credit assignment problem in GRPO for long reasoning traces.

> **Answer:** GRPO evaluates a single terminal scalar reward for an entire trajectory (which may span thousands of tokens) and broadcasts the resulting advantage $A_i$ equally to every token position. Because the update cannot separate crucial reasoning steps from irrelevant or flawed intermediate steps, gradient variance is high and sample efficiency suffers.

**Q4.** Why does rollout generation dominate the compute budget of GRPO training, and what engineering strategies target this bottleneck?

> **Answer:** Generating $G$ long completions per prompt (such as 64 multi-thousand-token traces) requires sequential autoregressive forward passes that are memory-bandwidth bound and consume far more compute and wall-clock time than the parallelized backward gradient pass. Engineers address this sample-efficiency bottleneck using high-throughput rollout engines, asynchronous sampling pipelines, or denser-feedback methods that require fewer rollouts per prompt.

**Q5.** List three deterministic rule-based rewards used in reasoning RL pipelines such as DeepSeek-R1, and name two practical limitations of rule-based verifiers.

> **Answer:** Three common rule-based checks are format compliance (emitting required reasoning tags such as `<think>...</think>`), exact or symbolic equivalence of the final mathematical answer against ground truth, and code compilation plus passing unit tests. Two practical limitations are restricted domain applicability (many open-ended tasks lack deterministic verifiers) and checker edge cases, such as balancing multi-rule reward weights, handling algebraically equivalent expressions, or weak unit tests that pass flawed code.

---

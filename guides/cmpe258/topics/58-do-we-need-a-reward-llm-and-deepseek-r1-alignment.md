# Do We Need a Reward LLM? Rule-Based Rewards in the DeepSeek-R1 Approach

> **Final exam weight:** Module 4, Post-Training Alignment: RLHF (PPO), GRPO and DPO: **20% of the exam** (post-midterm), the instructor's figure. Topic: GRPO, DeepSeek-R1, and RLVR, about **6.7% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M4 | phase=post | topic="GRPO, DeepSeek-R1, and RLVR" | weight=20.0% -->

## Overview

Standard PPO-RLHF requires four full LLMs in memory: Actor, Reference, Reward, and Value. Core GRPO eliminates the Value LLM via group normalization, leaving three models. DeepSeek-R1 (DeepSeek-AI, 2025) takes the next step for reasoning tasks: when a problem's solution can be verified programmatically, deterministic rule-based verifiers replace the learned Reward LLM as well. This note covers how rule-based rewards work inside GRPO, which domains support them, and what engineering failure modes verifiers introduce.

## Key Concepts

- **Three-step architectural simplification.**
  - Standard PPO-RLHF: 4 LLMs (Actor, Reference, Reward, Value).
  - Reward-model GRPO: 3 LLMs (Actor, Reference, Reward), replacing Value with group statistics.
  - Rule-based GRPO (DeepSeek-R1): 2 LLMs (Actor and Reference), replacing the Reward LLM with deterministic verification code.
- **Rule-based verifiable rewards.** Instead of training a neural reward model on human pairwise preferences, a deterministic script scores each generated rollout. This bypasses the reward modeling stage of the InstructGPT RLHF pipeline and avoids neural reward hacking during extended RL training.
- **Accuracy and format criteria.** DeepSeek-R1 combines two rule-based signals:
  - **Accuracy reward:** verifies whether the extracted final answer matches ground truth (for example, checking algebraic equivalence with a symbolic math checker, or compiling and running code against unit tests).
  - **Format reward:** verifies whether the output adheres to required structural delimiters (such as placing chain-of-thought reasoning inside reasoning tags and the final solution inside answer tags) so the parser can reliably extract the answer.
- **Domain scope.** Rule-based rewards apply strictly to **verifiable domains** with objective ground-truth checkers, such as mathematics, competitive programming, formal proofs, and structured logic puzzles. Open-ended tasks (creative writing, style matching, open dialogue, nuanced summarization) lack deterministic answer keys and still require learned reward models or preference-based alignment methods.
- **Unchanged GRPO core.** Removing the Reward LLM changes only how scalar rewards $r_i$ are computed. Group sampling, group-relative advantage normalization $A_i = (r_i - \mu) / \sigma$, clipped surrogate policy updates, and the KL penalty against the Reference LLM remain intact.
- **Final-answer grading and self-correction.** Verifiers grade the extracted final answer rather than intermediate reasoning steps. If a model initially writes an incorrect guess during its chain of thought and then catches and corrects its mistake before outputting the right final answer, it receives full accuracy reward, encouraging self-verification behaviors.

### Common Pitfalls

- **Assuming rule-based rewards require zero design effort.** Designing reliable verifiers requires careful answer extraction, canonicalization (handling equivalent expressions like $1/2$, $0.5$, and $\frac{1}{2}$), and well-calibrated weights between format and accuracy rewards.
- **Penalizing an intermediate guess instead of grading the final answer.** In chain-of-thought reasoning (such as solving $x(x-1) = 0$ after an early wrong guess of $x = 4$), grading intermediate guesses would punish self-correction. At the same time, because GRPO broadcasts sequence-level $A_i$ across every token in the rollout, tokens from the wrong early guess inherit the same positive advantage as the correction unless token-level credit assignment is added.
- **Applying rule-based verifiers to unverifiable tasks.** Attempting to score open-ended essays or helpfulness purely with regex or heuristic rules leads to brittle proxies and poor alignment quality.
- **Overlooking verifier gaming and false negatives.** If format rewards are weighted too heavily, a model can earn reward by emitting valid tags around wrong answers. Conversely, overly rigid string-matching verifiers reject valid solutions written in equivalent notation, injecting false-negative noise into the group baseline.

### ELI5

If a calculator or test suite can check whether an answer is right, you do not need to train an AI judge to grade it. The model gets points when its final answer passes the checker in the requested format, saving memory and preventing the model from tricking a neural judge.

## Worked Examples

### Example 1: Rule-based verification and group advantage for x(x - 1) = 0

Consider the algebra prompt: "Solve $x(x - 1) = 0$." Setting each factor to zero yields the root set $\{0, 1\}$. Checking candidates:

- $x = 0$: $0(0 - 1) = 0$ (valid root).
- $x = 1$: $1(1 - 1) = 0$ (valid root).
- $x = 4$: $4(4 - 1) = 12 \neq 0$ (not a root).

Define a deterministic binary rule: assign $r_i = 1$ if the extracted final answer equals $\{0, 1\}$ and the required format tags are present; otherwise assign $r_i = 0$. Suppose a group of $G = 4$ rollouts produces:

| Response | Intermediate guess | Extracted final answer | Format tag | Reward $r_i$ |
| :--- | :--- | :--- | :--- | :--- |
| $o_1$ | $x = 0$ and $x = 4$ (self-corrected) | $x = 0$ or $1$ | Present | $1$ |
| $o_2$ | $x = 0$ and $x = 4$ | $x = 0$ and $x = 4$ | Present | $0$ |
| $o_3$ | $x = 0$ or $1$ | $x = 0$ or $1$ | Missing | $0$ |
| $o_4$ | $x = 0$ or $1$ | $x = 0$ or $1$ | Present | $1$ |

Compute the group advantages for $r = (1, 0, 0, 1)$:

1. **Group mean:** $\mu = (1 + 0 + 0 + 1) / 4 = 0.5$.
2. **Deviations:** $+0.5,\; -0.5,\; -0.5,\; +0.5$.
3. **Population standard deviation ($\div 4 $):** $\sigma = \sqrt{(4 \times 0.25) / 4} = 0.5$.
4. **Advantages (population):** $A = (+1,\; -1,\; -1,\; +1)$.
5. **Sample standard deviation ($\div 3 $):** $s = \sqrt{1 / 3} \approx 0.5774$, giving $A \approx (+0.8660, -0.8660, -0.8660, +0.8660)$.

Notice that $o_1$ earns $r_1 = 1$ despite its flawed opening guess because the verifier checks the final answer, whereas $o_2$ earns $0$ for retaining $x = 4$ and $o_3$ earns $0$ for omitting the required format tag.

### Example 2: Additive format and accuracy rewards

Suppose a verifier instead separates format ($+0.2 $) and accuracy ($+1.0 $), giving rewards $r = (1.2, 0.2, 1.0, 1.2)$ for the same four rollouts above ($o_1$ and $o_4$ get both, $o_2$ gets format only, $o_3$ gets accuracy only):

1. **Group mean:** $\mu = (1.2 + 0.2 + 1.0 + 1.2) / 4 = 3.6 / 4 = 0.9$.
2. **Deviations:** $+0.3,\; -0.7,\; +0.1,\; +0.3$.
3. **Population variance:** $(0.09 + 0.49 + 0.01 + 0.09) / 4 = 0.68 / 4 = 0.17$, so $\sigma = \sqrt{0.17} \approx 0.4123$.
4. **Advantages:** $A \approx (+0.7276,\; -1.6977,\; +0.2425,\; +0.7276)$.

Separating accuracy and format gives $o_3$ (correct answer, missing tag) a small positive advantage ($+0.2425 $) while strongly penalizing $o_2$ (wrong answer, valid tag, $-1.6977$), preventing format compliance from outweighing mathematical correctness.

## Practice Questions

**Q1.** Compare reward-model GRPO and rule-based GRPO (as used in DeepSeek-R1). What is replaced, and which components stay the same?

> **Answer:** Rule-based GRPO replaces the trained Reward LLM with deterministic verification rules (checking answer accuracy and output formatting), cutting the active model stack from three LLMs to two (Actor and Reference). Everything else in the GRPO loop stays the same: sampling $G$ responses per prompt, computing group-relative advantages $A_i$, applying the clipped PPO surrogate, and regularizing against the frozen Reference LLM via the KL penalty.

**Q2.** For the equation $x(x - 1) = 0$, explain how a deterministic verifier scores the final answers "$x = 0$ or $1$" and "$x = 0$ and $x = 4$".

> **Answer:** The verifier parses the extracted final answer and compares it against the true root set $\{0, 1\}$, verified by substitution ($0(0 - 1) = 0$ and $1(1 - 1) = 0$). The answer "$x = 0$ or $1$" matches $\{0, 1\}$ and receives the accuracy reward (provided format checks also pass). The answer "$x = 0$ and $x = 4$" includes $4$, for which $4(4 - 1) = 12 \neq 0$, so it fails verification and receives $0$ accuracy reward.

**Q3.** Why should a reasoning verifier grade the extracted final answer rather than an early intermediate guess, and what credit-assignment nuance does this create under GRPO?

> **Answer:** Grading the final answer allows the model to explore, check its work, and self-correct errors during chain-of-thought reasoning without being penalized for false starts. However, because GRPO broadcasts a single sequence-level advantage $A_i$ to every token in the response, tokens belonging to the incorrect early guess receive the same positive advantage as the valid self-correction tokens.

**Q4.** Explain why rule-based rewards cannot replace learned reward models for every LLM alignment task, giving one suitable task and one unsuitable task.

> **Answer:** Rule-based rewards require an objective, programmatic ground-truth verifier. Suitable tasks include algebra problems (checked by symbolic equivalence) or Python coding prompts (checked by unit-test suites). Unsuitable tasks include open-ended creative writing, conversational helpfulness, or nuanced safety judgments, where no deterministic rule can capture human preference; those tasks still rely on learned reward models trained on human preference rankings or direct preference optimization.

**Q5.** Describe two failure modes of rule-based verifiers and how an engineer can test for each.

> **Answer:** First, **rule gaming (false positives)** occurs when a policy exploits formatting rewards or weak regex checks to score points without solving the problem; engineers audit this by sampling high-reward rollouts and verifying them with an independent solver or human review. Second, **brittle parsing (false negatives)** occurs when a valid answer written in an equivalent form (such as `0, 1` instead of `{0, 1}`) is rejected; engineers test this by inspecting zero-reward rollouts to measure how many rejected answers are actually mathematically correct.

---

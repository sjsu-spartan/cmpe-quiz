# Autoregressive Reasoning Flaws, Sampling for Math/Code, and Test-Time Compute

> **Final exam weight:** Module 3, Encoder-Decoder vs. Decoder-Only LLMs, Evaluation, Scaling Laws and Decoding: **15% of the exam** (post-midterm), the instructor's figure. Topic: Decoding strategies, about **3.8% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M3 | phase=post | topic="Decoding strategies" | weight=15.0% -->

## Overview

In Lecture 21 (Week 11), immediately after reviewing decoding knobs (temperature, top-k, top-p, and beam search), the slides examine why standard autoregressive generation struggles on multi-step reasoning tasks like math and code, why nonzero sampling temperature is still useful despite error accumulation, and how test-time compute models (such as o1 and DeepSeek-R1) shift computation from training to inference.

## Key Concepts

- **The autoregressive flaw in reasoning (error accumulation / exposure bias).**
  - LLMs generate text token-by-token sequentially, conditioning each new token on previously generated tokens.
  - If the model samples a suboptimal token early (such as emitting `-` instead of `+`), it cannot easily go back and rewrite that token.
  - Because future steps condition on that flawed prefix, the model is forced to hallucinate or build flawed logic on top of a false premise, causing cascading failures in math and coding.
  - **Simple baseline fix:** greedy decoding ($\tau = 0$) always selects the highest-probability token at every step, eliminating sampling-induced randomness.
- **Why we still sample ($\tau > 0$) for math and code.**
  - **Escaping local optimums:** the locally highest-probability token at step $t$ can lead into a dead-end reasoning path later. Sampling ($\tau > 0$) lets the model explore alternative, ultimately valid solution paths.
  - **Self-consistency and majority voting:** instead of generating one greedy trajectory, sample $K$ diverse reasoning paths (for example $K = 20$ at $\tau = 0.5$). Even if $8$ paths fail due to error accumulation, the remaining $12$ diverse paths can converge on the same correct final answer; taking the majority vote substantially improves accuracy.
  - **In-context self-correction:** models trained on correction data can recognize mistakes mid-generation when sampling diversity surfaces alternative continuations, emitting explicit recovery phrases (for example, realizing a loop condition is wrong and recalculating).
- **Test-time compute (System 2 thinking, o1 paradigm shift).**
  - **Core shift:** moves substantial computation from the training phase to the inference phase ("System 2" deliberative thinking).
  - **Hidden Chain-of-Thought (CoT):** the model reasons privately before emitting the final user-visible answer.
  - **Tree search (MCTS) and backtracking:** the model explores multiple reasoning branches simultaneously as a search tree, scores intermediate steps with an internal verification mechanism, and prunes low-scoring dead ends, stepping back to the last valid node and sampling a new branch. This breaks the "cannot go back" limitation of plain autoregressive decoding.
  - **Intrinsic vs. extrinsic test-time compute:**
    - **Intrinsic test-time compute** (for example, DeepSeek-R1, QwQ): achieved through large-scale Reinforcement Learning (RL) so self-correction is embedded natively in the model weights. The model still generates linearly (autoregressively) but produces visible hypothesize-verify-apologize-retry cycles without an external search wrapper.
    - **Extrinsic test-time compute:** achieved by wrapping an external search algorithm (such as Monte Carlo Tree Search, MCTS) around a capable base model (such as Qwen), using a separate verification or search module to guide the generation path.

### ELI5

Standard autoregressive decoding is like writing an exam answer in pen without an eraser: one wrong sign in line 2 ruins the rest of the proof. Sampling 20 drafts in parallel and picking the answer most drafts agree on (majority voting) catches random slips. Test-time compute goes further by letting the model either pause to try, check, and fix its own steps in a scratchpad (intrinsic) or use a tree-search guide to back up and try a different branch whenever a step looks wrong (extrinsic).

## Worked Examples

**Self-consistency majority voting ($K = 20$ samples at $\tau = 0.5$).**

Suppose a math problem has true answer $42$.

- A single greedy decode ($\tau = 0$) commits to an early sign error and produces $38$ (accuracy $0\%$).
- Sampling $K = 20$ paths at $\tau = 0.5$ yields: $12$ paths ending in $42$, $4$ paths ending in $38$, $2$ paths ending in $40$, and $2$ paths ending in $44$.
- Majority vote selects $\arg\max_a \text{count}(a) = 42$ ($12 / 20 = 60\%$ agreement), recovering the exact answer despite $8 / 20$ ($40\%$) individual paths failing.

**Intrinsic vs. extrinsic test-time compute comparison.**

| Dimension | Intrinsic Test-Time Compute | Extrinsic Test-Time Compute |
| :--- | :--- | :--- |
| **Mechanism** | RL-trained self-correction inside model weights | External search algorithm (MCTS) around a base model |
| **Examples (deck)** | DeepSeek-R1, QwQ | MCTS wrapped around Qwen |
| **Decoding structure** | Linear autoregressive token stream with hypothesize/verify/retry | Explicit tree of candidate branches with pruning and backtracking |
| **Extra external module** | None required at inference | Separate verifier/search controller guides generation |

## Practice Questions

**Q1.** Explain why error accumulation (exposure bias) is especially damaging in multi-step math and coding compared with casual chat.

> **Answer:** In casual chat, a slightly suboptimal word choice rarely invalidates the entire response. In math or code, tokens are generated sequentially and cannot be rewritten once emitted; a single early mistake (such as `-` instead of `+` or an off-by-one loop bound) corrupts the prefix that every subsequent token conditions on, causing the model to build flawed logic or hallucinate on top of a false premise.

**Q2.** If greedy decoding ($\tau = 0$) eliminates sampling-induced errors, why do reasoning pipelines still sample with $\tau > 0$?

> **Answer:** First, the locally highest-probability token at a single step can lead down a dead-end reasoning path (local optimum), whereas sampling explores alternative valid approaches. Second, sampling enables self-consistency (generating many diverse trajectories and taking a majority vote over final answers). Third, sampling diversity lets models trained on correction data trigger in-context self-correction mid-generation.

**Q3.** How does majority voting (self-consistency) improve accuracy without changing model weights?

> **Answer:** Instead of relying on one fragile trajectory, the system samples $K$ independent reasoning paths (such as $20$ paths at $\tau = 0.5$). Different paths fail in different ways, while correct reasoning paths tend to converge on the same final answer, so taking the modal (most frequent) answer filters out isolated accumulation errors.

**Q4.** Contrast intrinsic and extrinsic test-time compute as presented in Lecture 21.

> **Answer:** Intrinsic test-time compute (e.g., DeepSeek-R1, QwQ) embeds search-like behaviors (hypothesize, verify, apologize, retry) directly into the model weights via large-scale RL, so the model executes them in a linear autoregressive stream without external search. Extrinsic test-time compute wraps an external search algorithm like MCTS and a verifier around a base model (e.g., Qwen) to branch, score, prune, and backtrack explicitly.

**Q5.** How does MCTS with backtracking break the "cannot go back" limitation of standard autoregressive decoding?

> **Answer:** Standard autoregressive decoding commits to each token permanently in a single left-to-right pass. MCTS maintains a tree of partial reasoning branches, scores intermediate steps with a verifier, and when a branch hits a low-scoring dead end, prunes it and steps back to an earlier valid node to sample a fresh continuation.

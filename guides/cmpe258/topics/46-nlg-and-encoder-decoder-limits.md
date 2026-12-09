# Natural Language Generation and the Limits of Encoder-Decoder Models

> **Final exam weight:** Module 3, Encoder-Decoder vs. Decoder-Only LLMs, Evaluation, Scaling Laws and Decoding: **15% of the exam** (post-midterm), the instructor's figure. Topic: Encoder-decoder vs decoder-only models, about **3.8% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M3 | phase=post | topic="Encoder-decoder vs decoder-only models" | weight=15.0% -->

## Overview

Natural language processing (NLP) divides into two complementary problems: natural language understanding (NLU) and natural language generation (NLG). Within NLG, tasks fall along a spectrum from strongly constrained (non-open-ended) generation, where the input mostly determines the output, to open-ended generation, where many valid continuations exist. That distinction explains why encoder-decoder Transformers became the standard design for machine translation, and why their structural assumptions break down on multi-turn dialogue and general-purpose open-ended generation, motivating decoder-only architectures.

## Key Concepts

- **NLU vs. NLG.** NLP encompasses both understanding and generation ($\text{NLP} = \text{NLU} + \text{NLG} $). NLU maps text to discrete labels, embeddings, or extracted spans (such as sentiment classification, named entity recognition, or extractive question answering). NLG produces fluent, coherent, and useful text sequences for human consumption (such as conversational assistants like ChatGPT, summarization, translation, and story writing).
- **Autoregressive generation objective.** Most neural NLG systems factor the conditional probability of a target sequence $y = (y_1, \dots, y_T)$ given input context $x$ left-to-right:

$$P(y \mid x) = \prod_{t=1}^{T} P(y_t \mid y_{<t}, x)$$

- **Non-open-ended (constrained) generation.** The source input $x$ tightly constrains the valid output distribution, resulting in low conditional entropy $H(Y \mid X)$. Machine translation and document-grounded summarization are canonical examples. Because the source must be understood globally before emitting the target, an **encoder-decoder** architecture is typical: a bidirectional encoder reads the full input $x$, and an autoregressive decoder generates $y$ while attending to the encoded input via cross-attention.
- **Open-ended generation.** The conditional output distribution $P(y \mid x)$ retains high entropy and high freedom, with many plausible continuations for the same prompt. Story generation and open-domain brainstorming are canonical examples. Because there is no fixed source representation to align token-by-token, an **autoregressive decoder-only** model is typically the sole component needed.
- **Common NLP task groupings.** Standard ML toolkits (such as Hugging Face pipelines) separate discriminative understanding tasks (`feature-extraction`, `text-classification`, `token-classification`, `fill-mask`, extractive `question-answering`) from sequence-to-sequence and generative tasks (`translation`, `summarization`, `text2text-generation`, `text-generation`, and conversational generation).
- **Three failure modes of encoder-decoder models on intertwined tasks.** Encoder-decoder designs degrade when tasks violate the clean source-to-target assumption:
  - **Lack of clear input-output boundaries.** The architecture expects a sharp division between input $x$ and output $y$. In multi-turn dialogue or iterative editing, prior model outputs become future context, blurring what belongs in the encoder versus the decoder.
  - **Contextual ambiguity.** When a long or loosely structured context provides no explicit cues about which segments govern the next response, cross-attention over a static encoder representation can dilute relevant details and yield vague or misaligned outputs.
  - **Sequential dependencies across turns.** An encoder-decoder assumes the entire input $x$ can be encoded in one bidirectional pass before output generation starts. When context and response depend on each other turn by turn, the input is never static, forcing repeated re-encoding of growing histories.
- **Decoder-only alternative and its limits.** A decoder-only Transformer concatenates prompt, history, and output into one unified sequence processed with causal self-attention, eliminating the rigid split between encoding and decoding. However, decoder-only models still face important constraints:
  - **Finite maximum context length ($L_{\max} $).** Both prompt and generated tokens share the same context window, so very long conversations or documents eventually exceed $L_{\max}$ and require truncation or memory management.
  - **Training data coverage.** Unified generation still underperforms on interleaved dialogue or instruction following unless training data covers those context-response patterns.
- **Architecture selection rule.** Use encoder-decoder models when context and response are strongly separated and bidirectional source encoding adds value (for example, translation or bounded summarization). Prefer decoder-only models when context and response blend across turns or when output freedom is high.

### Common Pitfalls

- **Equating NLG with decoder-only models.** Machine translation and abstractive summarization are NLG tasks, yet encoder-decoder architectures (such as T5 or BART) are classic solutions for them.
- **Assuming encoder-decoder models cannot perform dialogue at all.** The three failure modes describe structural friction and efficiency penalties, not hard impossibility; encoder-decoder models can still be trained on dialogue by concatenating past turns into the encoder input, at the cost of re-encoding overhead and boundary ambiguity.
- **Assuming decoder-only models have unlimited memory.** Unifying input and output into one sequence removes the encoder-decoder split, but the model remains bounded by its maximum context length $L_{\max}$ and attention memory budget.

### ELI5

An encoder-decoder model is like a translator who reads an entire letter from start to finish before writing a reply in another language. That works well when the letter and the reply are separate documents. In a live back-and-forth conversation, each sentence changes what comes next, so pausing to re-read the whole transcript from scratch before every reply is clumsy. A decoder-only model is like writing both sides of the conversation in one continuous notebook, always extending the page from what was written above.

## Worked Examples

### Example 1: Matching Generation Tasks to Architectures

Apply two diagnostic criteria to each task: (1) output freedom (conditional entropy $H(Y \mid X)$) and (2) separation between input context and target output.

| Task | Output Freedom | Context-Response Separation | Best-Fit Architecture | Rationale |
| :--- | :--- | :--- | :--- | :--- |
| Machine translation | Low (non-open-ended) | Strong (source language vs. target language) | Encoder-decoder | Bidirectional source encoding captures full sentence grammar before autoregressive decoding. |
| Story continuation | High (open-ended) | Weak (prompt seamlessly continues into story) | Decoder-only | Single causal sequence models continuation directly without a separate source representation. |
| Multi-turn chat assistant | Medium to high | Weak (past replies become next-turn context) | Decoder-only | Avoids artificial source-target splits and supports persistent KV caching across turns. |
| Short extractive-style document QA | Low (grounded in passage) | Strong (passage + question vs. concise answer) | Encoder-decoder (or encoder-only for span extraction) | Clear boundary between input document/question and short target output. |

### Example 2: Multi-Turn Re-Encoding Cost (Encoder-Decoder vs. Decoder-Only)

Consider a $K$-turn conversation where every turn adds $50$ user tokens and $50$ assistant tokens ($100$ tokens per turn).

- **Stateless encoder-decoder cost:** At turn $k \in \{1, \dots, K\}$, the encoder must re-encode the full prior history of $100(k - 1)$ tokens plus the $50$ new user tokens, giving $s_k = 100k - 50$ source tokens encoded on turn $k$. Across $K$ turns, total encoded source tokens equal:

$$S_{\text{enc-dec}}(K) = \sum_{k=1}^{K} (100k - 50) = 100 \cdot \frac{K(K + 1)}{2} - 50K = 50K^2$$

  For $K = 5$ turns: $s_1 = 50$, $s_2 = 150$, $s_3 = 250$, $s_4 = 350$, $s_5 = 450$, summing to $50 \times 5^2 = 1{,}250$ token encodings.
  For $K = 20$ turns: $50 \times 20^2 = 20{,}000$ token encodings.

- **Decoder-only with persistent KV cache:** Because causal self-attention ensures earlier token keys and values never change when new tokens arrive, each token is processed once. Total processed tokens across $K$ turns equal:

$$S_{\text{dec-only}}(K) = 100K$$

  For $K = 5$ turns: $500$ tokens ($2.5\times$ fewer token passes).
  For $K = 20$ turns: $2{,}000$ tokens ($10\times$ fewer token passes).

- **Context-window constraint:** If the decoder-only model has $L_{\max} = 4{,}096$ tokens, the conversation fits $\lfloor 4{,}096 / 100 \rfloor = 40$ full turns ($4{,}000$ tokens), leaving $96$ tokens before older turns must be truncated or summarized.

## Practice Questions

**Q1.** Contrast non-open-ended generation with open-ended generation in terms of conditional output freedom, and explain why machine translation and story generation map to different default architectures.

> **Answer:** Non-open-ended generation has low output freedom because the input strongly constrains the valid output (for example, machine translation), so a bidirectional encoder is valuable for capturing full source semantics before an autoregressive decoder emits the target via cross-attention. Open-ended generation has high output freedom with many valid continuations (for example, story generation), so a single autoregressive decoder-only model is sufficient without needing a separate source encoder.

**Q2.** Explain how sequential dependencies across turns create friction for an encoder-decoder model in multi-turn dialogue.

> **Answer:** An encoder-decoder model assumes the entire input can be encoded once in a bidirectional pass before output generation starts. In multi-turn dialogue, each assistant response shapes the user's next message and immediately becomes part of the next turn's context, so the input is never static. A stateless encoder-decoder must concatenate and re-encode the entire conversation history on every turn, scaling quadratically in the number of turns ($O(K^2)$ token encodings).

**Q3.** Decoder-only models process input and output as one unified sequence, yet still face a maximum context length $L_{\max}$. Why is this limit particularly consequential for multi-turn assistants?

> **Answer:** Because system instructions, past user turns, past assistant turns, and the current reply all share the same sequence buffer, total length grows monotonically with conversation duration. Once the cumulative token count exceeds $L_{\max}$, earlier turns drop out of the attention window (or must be compressed), causing the model to forget earlier facts, preferences, or constraints.

**Q4.** Distinguish an NLU task from an NLG task using concrete Hugging Face pipeline task names, and explain what separates their output spaces.

> **Answer:** `text-classification` (or `token-classification`) is primarily NLU because the output is a discrete label or tag chosen from a fixed set rather than newly composed language. `text-generation` (or `summarization`) is primarily NLG because the model produces a variable-length sequence of tokens forming fluent, coherent text for human consumption.

**Q5.** An engineering team argues that because encoder-decoder models excel at neural machine translation, they should standardize on encoder-decoder architectures for every text-generation product, including open-ended chat. Identify the strongest architectural counterargument and the empirical test needed to settle the choice.

> **Answer:** Translation is non-open-ended with a sharp source-target boundary, whereas open-ended chat has high output freedom and tightly interleaved context-response turns where encoder-decoder models suffer from boundary ambiguity, re-encoding overhead, and extra cross-attention cost. To decide rigorously, the team should train or evaluate matched parameter-count encoder-decoder and decoder-only models on the target chat workload under identical data and compute budgets, comparing response quality, multi-turn coherence, and serving latency per token.

---

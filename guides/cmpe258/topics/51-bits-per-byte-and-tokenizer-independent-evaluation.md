# Bits per Byte: Tokenizer-Independent Evaluation of Language Models

> **Final exam weight:** Module 3, Encoder-Decoder vs. Decoder-Only LLMs, Evaluation, Scaling Laws and Decoding: **15% of the exam** (post-midterm), the instructor's figure. Topic: Evaluation metrics, about **3.8% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M3 | phase=post | topic="Evaluation metrics" | weight=15.0% -->

## Overview

Per-token perplexity depends on how a tokenizer segments text, making it invalid for comparing language models with different vocabularies or tokenization schemes. Bits per byte (BPB) solves this problem by normalizing a model's total negative log-likelihood (in bits) over the raw UTF-8 byte length of the held-out text. Because every tokenizer encodes the exact same underlying bytes, BPB provides a fixed denominator and an information-theoretic compression measure that allows fair cross-model comparison.

## Key Concepts

- **Why per-token metrics fail across tokenizers.** Longer tokens mean fewer predictions over the same text, and each prediction is harder on average, which inflates per-token perplexity even when total text probability is identical or better. Byte normalization removes this distortion.

- **Definition of bits per byte.** Let a held-out passage have $N_{\text{bytes}}$ raw bytes and $N_{\text{tokens}}$ tokens under a model's tokenizer. BPB sums the base-2 negative log-probabilities over tokens and divides by total bytes:

$$
\text{BPB} = -\frac{1}{N_{\text{bytes}}} \sum_{i=1}^{N_{\text{tokens}}} \log_2 P(w_i \mid w_{<i})
$$

- **Information-theoretic intuition.** By Shannon's source coding theorem, BPB is the theoretical minimum average number of bits required to losslessly encode each byte of text using an optimal entropy coder (such as arithmetic coding) driven by the model's next-token probabilities. A perfect predictor assigns probability $1$ to every token and achieves $0\text{ BPB}$.

- **Conversion from natural-log cross-entropy.** Training frameworks typically report mean cross-entropy $\text{CE}_{\text{nats}}$ in nats per token. Converting to BPB requires two adjustments: dividing by $\ln 2$ to change the logarithm base from $e$ (nats) to $2$ (bits), and multiplying by $N_{\text{tokens}} / N_{\text{bytes}}$ to change the denominator from tokens to bytes:

$$
\text{BPB} = \frac{\text{CE}_{\text{nats}}}{\ln 2} \cdot \frac{N_{\text{tokens}}}{N_{\text{bytes}}}
$$

- **Compression-rate interpretation.** Because a raw uncompressed byte uses $8$ bits, any BPB below $8$ measures lossless compression. As a rough reference point on English text, standard `gzip` typically achieves around $3.2\text{ bits/byte}$, whereas strong modern LLMs achieve well below $1.5\text{ bits/byte}$ on held-out English prose.

- **Evaluation best practices.** Always measure BPB on held-out text (never training text), use large evaluation corpora spanning millions of bytes rather than single sentences, and audit for train-test contamination.

### Common Pitfalls

- **Dividing by token count instead of byte count.** Computing $\text{CE}_{\text{nats}} / \ln 2$ gives bits per token, which still depends on the tokenizer and cannot compare models with different vocabularies.
- **Omitting the $\ln 2$ base conversion.** Multiplying $\text{CE}_{\text{nats}}$ by $N_{\text{tokens}} / N_{\text{bytes}}$ yields nats per byte rather than bits per byte (understating BPB by a factor of $\ln 2 \approx 0.693$).
- **Drawing general conclusions from a single passage.** Small text snippets have high variance and may reflect topic bias or memorization; reliable BPB benchmarks require multi-megabyte held-out sets.
- **Comparing across mismatched byte encodings or text normalization.** Both models must evaluate the exact same raw byte stream (for example, identical UTF-8 text without extra whitespace stripping on one side).

### ELI5

Per-token perplexity measures how surprised a model is per puzzle piece, where every model cuts the same picture into different piece sizes. Bits per byte instead measures how many bits of storage the model needs per raw character-sized byte of the original file, putting every model on the exact same ruler.

## Worked Examples

### Example 1: Illustrative Single-Passage Comparison

Consider two models evaluated on the same $166$-byte English sentence, illustrating how per-token metrics and byte-normalized metrics relate:

| Model | Tokens ($N_{\text{tokens}} $) | Bytes ($N_{\text{bytes}} $) | $\text{CE}$ (nats/tok) | Bits/tok | Per-token PPL | BPB |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| GPT-2 (124M) | 36 | 166 | 4.634 | 6.685 | 102.9 | 1.45 |
| Qwen2.5-1.5B | 35 | 166 | 3.466 | 5.000 | 32.0 | 1.05 |

Recomputing GPT-2 (124M) from bits per token:

1. Total bits: $6.685 \times 36 \approx 240.66\text{ bits}$ (using rounded $6.69$ gives $240.84\text{ bits}$).
2. Bits per byte: $240.66 / 166 \approx 1.450 \approx 1.45\text{ BPB}$.

Recomputing Qwen2.5-1.5B from bits per token:

1. Total bits: $5.000 \times 35 = 175.0\text{ bits}$.
2. Bits per byte: $175.0 / 166 \approx 1.054 \approx 1.05\text{ BPB}$.

### Example 2: Converting Directly From Nats per Token to BPB

Using the Qwen2.5-1.5B row ($\text{CE}_{\text{nats}} = 3.466\text{ nats/token}$, $N_{\text{tokens}} = 35$, $N_{\text{bytes}} = 166$):

1. Total negative log-likelihood in nats: $3.466 \times 35 = 121.31\text{ nats}$.
2. Convert nats to bits by dividing by $\ln 2 \approx 0.69315$: $121.31 / 0.69315 \approx 175.01\text{ bits}$.
3. Divide by raw byte count: $175.01 / 166 \approx 1.054 \approx 1.05\text{ BPB}$.

### Example 3: Why Perplexity Gaps Look Larger Than BPB Gaps

In Example 1, per-token perplexity drops from $102.9$ to $32.0$, a ratio of $102.9 / 32.0 \approx 3.22$, whereas BPB drops from $1.45$ to $1.05$, a ratio of $1.45 / 1.05 \approx 1.38$. Because perplexity exponentiates per-token cross-entropy, a $1.168\text{-nat}$ reduction ($4.634 - 3.466 $) becomes a multiplicative factor of $e^{1.168} \approx 3.22$. BPB remains on a linear log-likelihood scale (bits) normalized by bytes, so improvements appear linear rather than exponential.

### Example 4: General Conversion Exercise

Suppose a model achieves $\text{CE}_{\text{nats}} = 2.0\text{ nats/token}$ over $N_{\text{tokens}} = 50$ tokens encoding $N_{\text{bytes}} = 200$ bytes.

1. Total nats: $2.0 \times 50 = 100.0\text{ nats}$.
2. Total bits: $100.0 / \ln(2) \approx 144.27\text{ bits}$.
3. Bits per byte: $144.27 / 200 \approx 0.721\text{ BPB}$.

## Practice Questions

**Q1.** Explain why bits per byte allows fair comparison across models with different tokenizers whereas per-token perplexity does not.

> **Answer:** Every tokenizer encodes the exact same raw byte stream for a given test corpus, so $N_{\text{bytes}}$ is fixed across all models. Dividing total code length in bits by $N_{\text{bytes}}$ compares every model against the same denominator. By contrast, per-token perplexity divides by $N_{\text{tokens}}$, which varies with the tokenizer and distorts cross-model comparisons.

**Q2.** Name the two conversion steps that turn a framework's mean cross-entropy in nats per token into bits per byte, and say what goes wrong if you skip each one.

> **Answer:** First, divide by $\ln 2$ to change the logarithm base from $e$ to $2$. Skipping it leaves nats per byte, which understates BPB by a factor of $\ln 2$. Second, multiply by $N_{\text{tokens}} / N_{\text{bytes}}$ to change the denominator from tokens to bytes. Skipping it leaves bits per token, which still depends on the tokenizer and cannot compare models with different vocabularies.

**Q3.** Why is a $166$-byte single-sentence comparison (such as $1.45$ vs $1.05\text{ BPB}$) insufficient to establish that one model is generally superior, and what evaluation protocol is required instead?

> **Answer:** A single sentence has extreme sampling variance, may favor one model's training domain, and could be contaminated by training data memorization. General claims require evaluating both models on the same large, uncontaminated held-out corpus spanning millions of bytes using consistent byte accounting.

**Q4.** A perfect predictor achieves $0\text{ BPB}$. What does $\text{BPB} = 1.0$ mean, and what does $\text{BPB} > 8.0$ indicate?

> **Answer:** $\text{BPB} = 1.0$ means an optimal entropy coder driven by the model still requires $1$ bit per byte on average (an $8\times$ lossless compression ratio, far from perfect certainty). Since an uncompressed raw byte occupies $8$ bits, $\text{BPB} > 8.0$ means the model assigns lower probability to the text than a uniform distribution over all $256$ byte values, causing expansion rather than compression.

**Q5.** Compare per-token perplexity and bits per byte as reporting metrics, and describe one scenario where reporting both is useful.

> **Answer:** Per-token perplexity is intuitive for tracking training curves and comparing checkpoints that share an identical tokenizer. Bits per byte is required whenever comparing models that use different tokenizers or measuring compression efficiency. When introducing a model with a new tokenizer against an established baseline, a team should report BPB as the primary fair comparison metric and include per-token perplexity as a secondary, clearly labeled tokenizer-specific diagnostic.

---

# Perplexity and Cross-Entropy for Evaluating Language Models

> **Final exam weight:** Module 3, Encoder-Decoder vs. Decoder-Only LLMs, Evaluation, Scaling Laws and Decoding: **15% of the exam** (post-midterm), the instructor's figure. Topic: Evaluation metrics, about **3.8% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M3 | phase=post | topic="Evaluation metrics" | weight=15.0% -->

## Overview

Language models are optimized by minimizing cross-entropy loss, yet intrinsic evaluation results are commonly reported as perplexity (PPL). Perplexity admits three equivalent interpretations: the inverse probability of a held-out test set normalized by length, the exponential of mean per-token cross-entropy, and an effective branching factor at each prediction step. Despite its popularity, per-token perplexity has a fundamental limitation: because different tokenizers segment identical text into different numbers of tokens, per-token perplexity cannot be compared across models that use different tokenizers.

## Key Concepts

- **Held-out likelihood criterion.** Between two language models evaluated on the same tokenization, the better model assigns a higher joint probability (and thus lower negative log-likelihood) to an unseen held-out test corpus.

- **Length-normalized inverse probability.** For a test sequence $W = (w_1, w_2, \dots, w_N)$ of $N$ tokens, perplexity is the $N$-th root of the inverse sequence probability:

$$
\text{PPL}(W) = P(w_1, w_2, \dots, w_N)^{-1/N} = \left( \prod_{i=1}^{N} \frac{1}{P(w_i \mid w_{<i})} \right)^{1/N}
$$

- **Sentence boundary markers.** Real evaluation corpora span many sentences and documents. Boundary markers such as `<s>` (begin-of-sequence) and `</s>` (end-of-sequence) must be handled consistently and included in the probability calculation so the model defines a valid probability distribution over variable-length sequences.

- **Effective branching factor.** Perplexity represents the weighted geometric mean number of equally likely choices the model faces at each step. $\text{PPL} = 1$ indicates zero uncertainty (probability $1$ on every true token), whereas $\text{PPL} = 100$ indicates the same average uncertainty as choosing uniformly among $100$ equally probable options.

- **Exponentiated cross-entropy.** Taking the natural logarithm of the definition shows that perplexity is the exponential of the average per-token cross-entropy $\text{CE}$ measured in nats:

$$
\text{CE} = -\frac{1}{N} \sum_{i=1}^{N} \ln P(w_i \mid w_{<i}), \qquad \text{PPL} = e^{\text{CE}} = \exp\!\left( -\frac{1}{N} \sum_{i=1}^{N} \ln P(w_i \mid w_{<i}) \right)
$$

- **Tokenizer dependence (the fatal flaw).** Per-token perplexity divides total negative log-likelihood by the number of tokens $N$. A model with a fine-grained tokenizer splits text into more, shorter, easier-to-predict pieces, which can produce a lower per-token perplexity even if it assigns a lower total probability to the underlying text. Comparing models with different tokenizers requires a tokenizer-independent metric such as bits per byte (BPB).

### Common Pitfalls

- **Comparing per-token PPL across tokenizers.** Per-token perplexity is only valid for comparisons when both models share the exact same vocabulary and tokenization.
- **Evaluating on tiny samples.** Computing perplexity on a single sentence yields high variance; reliable estimates require large held-out corpora (millions of bytes).
- **Confusing perplexity with probability or accuracy.** A perplexity of $4$ corresponds to an effective branching factor of $4$ (equivalent to $25\%$ uniform confidence per step), not a $4\%$ error rate or probability.
- **Mixing logarithm bases.** Natural-log cross-entropy (nats, as returned by PyTorch `nn.CrossEntropyLoss`) maps to perplexity via $e^{\text{CE}}$, whereas base-2 cross-entropy (bits) maps to perplexity via $2^{\text{CE}_{\text{bits}}}$. Mixing bases (such as computing $e^{\text{CE}_{\text{bits}}}$) produces invalid values.

### ELI5

Perplexity measures how many equally likely guesses a language model is juggling at each step. If the model is as uncertain as rolling a fair six-sided die, its perplexity is $6$. Lower perplexity is better because fewer plausible guesses mean the model predicts the next token more accurately.

## Worked Examples

### Example 1: Uniform Distribution Over 10 Digits

Suppose a model assigns uniform probability $P = 0.1$ to each of the $10$ decimal digits at every step.

1. Per-digit cross-entropy in nats: $\text{CE} = -\ln(0.1) = \ln(10) \approx 2.303\text{ nats}$.
2. Perplexity: $\text{PPL} = \exp(2.303) = 10$.

This matches the branching factor of $10$ equally likely digits. In general, a uniform model over a vocabulary of size $V$ has $\text{PPL} = V$.

### Example 2: Perplexity of a Four-Token Sequence

Suppose a model assigns conditional probabilities $P(w_1) = 0.2$, $P(w_2 \mid w_1) = 0.5$, $P(w_3 \mid w_{<3}) = 0.1$, and $P(w_4 \mid w_{<4}) = 0.4$ to a four-token sequence.

1. Natural log-probabilities:
   - $\ln(0.2) \approx -1.6094$
   - $\ln(0.5) \approx -0.6931$
   - $\ln(0.1) \approx -2.3026$
   - $\ln(0.4) \approx -0.9163$
2. Sum of log-probabilities: $-1.6094 - 0.6931 - 2.3026 - 0.9163 = -5.5215\text{ nats}$.
3. Mean cross-entropy: $\text{CE} = -(-5.5215) / 4 \approx 1.3804\text{ nats/token}$.
4. Perplexity: $\text{PPL} = e^{1.3804} \approx 3.976 \approx 3.98$.

Verification: the joint probability is $0.2 \times 0.5 \times 0.1 \times 0.4 = 0.004$, and $0.004^{-1/4} = 250^{1/4} \approx 3.976 \approx 3.98$.

### Example 3: Effect of Adding One Nat of Cross-Entropy

A mean cross-entropy of $1.386\text{ nats}$ gives $\text{PPL} = e^{1.386} = 4.0$. Increasing the mean cross-entropy by $1.0\text{ nat}$ to $2.386\text{ nats}$ yields $\text{PPL} = e^{2.386} = 4.0 \times e \approx 10.87$. Every additional nat of cross-entropy multiplies perplexity by $e \approx 2.718$.

## Practice Questions

**Q1.** State the relationship between mean per-token cross-entropy (in nats) and perplexity, and say what happens to perplexity when the cross-entropy rises by one nat.

> **Answer:** Perplexity is the exponential of the mean per-token cross-entropy in nats: $\text{PPL} = e^{\text{CE}}$. Because of the exponential, every additional nat of cross-entropy multiplies perplexity by $e \approx 2.718$, so equal steps in cross-entropy become multiplicative steps in perplexity.

**Q2.** A model assigns the same probability to every token in the vocabulary, so it is no better than uniform guessing. What is its perplexity in terms of the vocabulary size $V$, and how do you interpret that as a branching factor?

> **Answer:** A uniform model assigns probability $1/V$ to each token, so its cross-entropy is $\ln V$ nats and $\text{PPL} = e^{\ln V} = V$. The effective branching factor equals the full vocabulary: at every step the model behaves as if all $V$ tokens were equally likely, so it has learned nothing about the text.

**Q3.** Explain how Model A can achieve a lower per-token perplexity than Model B on the exact same passage even though Model B assigns a higher total probability to the text.

> **Answer:** Per-token perplexity divides the total negative log-likelihood by the number of tokens $N$, and $N$ depends on the tokenizer. If Model A uses a finer tokenizer, it splits the passage into more, shorter and easier-to-predict tokens, so the same total surprise is spread over a larger denominator and the per-token value drops. Model B can still give the whole passage a higher joint probability. This is why per-token perplexity cannot be compared across tokenizers and bits per byte is used instead.

**Q4.** Why must perplexity be measured on held-out text rather than the training corpus, and what fails if training data leaks into the test set?

> **Answer:** Evaluating on training data rewards memorization rather than generalization: an overfitted model can assign near-1 probability to memorized sequences and obtain artificially low perplexity while performing poorly on unseen text. Train-test contamination produces the same upward bias in likelihood and invalidates model comparisons.

**Q5.** A report states that a new model achieved $\text{PPL} = 8.0$ on a $50$-sentence evaluation set. Identify three methodological details that must be verified before interpreting or comparing this number.

> **Answer:** First, specify the exact tokenizer, since per-token perplexity cannot be compared across different tokenizers. Second, document how sentence boundary markers (`<s>`, `</s>`) and context window chunking are handled, since both alter token counts and conditional probabilities. Third, confirm that the evaluation text is uncontaminated held-out data and note that $50$ sentences is a small sample with high variance compared to standard multi-megabyte benchmarks.

---

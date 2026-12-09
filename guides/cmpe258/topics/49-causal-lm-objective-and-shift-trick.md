# Causal Language Modeling: Objective, Per-Token Loss, and the Shift Trick

> **Final exam weight:** Module 3, Encoder-Decoder vs. Decoder-Only LLMs, Evaluation, Scaling Laws and Decoding: **15% of the exam** (post-midterm), the instructor's figure. Topic: Evaluation metrics, about **3.8% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M3 | phase=post | topic="Evaluation metrics" | weight=15.0% -->

## Overview

Autoregressive decoder-only language models (such as GPT) are pretrained with the causal language modeling (CLM) objective: given a prefix of tokens, predict the next token in the sequence. This note covers the autoregressive probability factorization, the per-token cross-entropy loss computed in a single forward pass, and the label-shifting alignment required to prevent trivial input copying. Because every token position contributes a supervision signal, causal language modeling yields dense gradients and connects directly to cross-entropy and perplexity evaluation.

## Key Concepts

- **Autoregressive factorization.** A sequence of tokens $x = (x_1, x_2, \dots, x_N)$ is factored using the chain rule of probability into a product of conditional next-token probabilities:

$$
P(x) = \prod_{i=1}^{N} P(x_i \mid x_1, \dots, x_{i-1}) = \prod_{i=1}^{N} P(x_i \mid x_{<i})
$$

- **Maximum likelihood objective.** Training maximizes the log-likelihood of the corpus, which is equivalent to minimizing the negative log-likelihood (CLM loss):

$$
\mathcal{L}_{\text{CLM}}(x) = -\sum_{i=1}^{N} \log P(x_i \mid x_{<i})
$$

- **Self-supervised learning.** Raw text supplies its own labels without external human annotation. At every position, the ground-truth target is the immediately following token in the sequence (for example, given `"The cat sat on"`, the target token is `"the"`).

- **Per-token dense supervision.** A common misconception is that a decoder reads an entire sentence and receives a loss only at the final token. In practice, every position predicts its own next token. Given input `[A, B, C]` and target `[B, C, D]`, position 1 sees `[A]` and predicts `B`, position 2 sees `[A, B]` and predicts `C`, and position 3 sees `[A, B, C]` and predicts `D`.

- **Single forward pass via causal masking.** A lower-triangular causal attention mask blocks each position $t$ from attending to positions greater than $t$. Because this mask is applied inside one parallel attention operation, all $T$ next-token predictions and losses are computed in a single forward pass.

- **Mean per-token cross-entropy loss.** In mini-batch training over a context window of length $T$ and vocabulary size $V$, let $z_t \in \mathbb{R}^V$ be the output logit vector at step $t$ and $y_t$ be the true next token. The mean per-token cross-entropy (in nats) is:

$$
\mathcal{L}_{\text{CE}} = -\frac{1}{T} \sum_{t=1}^{T} \log \mathrm{softmax}(z_t)_{y_t}
$$

- **The shift trick.** Given a token sequence $(x_0, x_1, \dots, x_{N-1})$ of length $N$, the model predicts $x_{t+1}$ from the representation at position $t$. In code, drop the last logit position (`logits[:, :-1, :]`) and the first label position (`labels[:, 1:]`) so that logit index $t$ aligns with target $x_{t+1}$, leaving $N - 1$ prediction pairs per sequence.

### Why the Shift Matters

Without shifting, the label paired with position $t$ is $x_t$, which is already present in the input at position $t$. Because causal attention allows position $t$ to attend to itself, the network can drive the loss near zero simply by learning the identity (copy) function rather than predicting unseen future tokens. Shifting labels one step ahead eliminates this shortcut by forcing every prediction to rely strictly on earlier tokens.

### Common Pitfalls

- **Unshifted targets.** Pairing logits at position $t$ with $x_t$ instead of $x_{t+1}$ turns training into a trivial copy task where loss drops rapidly while generation collapses.
- **Off-by-one sequence length.** After shifting, each sequence of length $T$ contributes $T - 1$ loss terms, so a batch of size $B$ has $B \times (T - 1)$ valid prediction targets (before any padding mask).
- **Inconsistent reduction with padding.** Computing a mean per sequence and then averaging across the batch weights shorter sequences more heavily per token than longer sequences. Standard token-level cross-entropy averages uniformly over all non-padding tokens (typically masking pads with `ignore_index=-100`).

### ELI5

Imagine reading a book through a sliding window that reveals one word at a time. After each word you see, you write down your guess for the next word before uncovering it, and a teacher grades every single guess instead of waiting for the end of the page. The shift trick makes sure the guess you wrote after seeing `"The"` is graded against `"cat"`, not against `"The"` itself.

## Worked Examples

### Example 1: Per-Position Cross-Entropy Loss

Suppose the model assigns probability $p = 0.25$ to the true next token at position $t$. The cross-entropy loss at that position in nats is:

$$
\ell_t = -\ln(0.25) = \ln(4) \approx 1.386\text{ nats}
$$

### Example 2: Mean Loss and Perplexity Over Three Positions

Suppose a model assigns true-token probabilities of $0.5$, $0.25$, and $0.125$ across three consecutive positions.

1. Compute per-position losses in nats:
   - $-\ln(0.5) = \ln(2) \approx 0.693\text{ nats}$
   - $-\ln(0.25) = \ln(4) \approx 1.386\text{ nats}$
   - $-\ln(0.125) = \ln(8) \approx 2.079\text{ nats}$
2. Compute the mean cross-entropy:

$$
\mathcal{L}_{\text{CE}} = \frac{0.693 + 1.386 + 2.079}{3} = \frac{4.159}{3} \approx 1.386\text{ nats}
$$

3. Convert mean loss to perplexity:

$$
\text{PPL} = \exp(1.386) = 4.0
$$

Verification: the joint probability is $0.5 \times 0.25 \times 0.125 = 1/64$, whose geometric mean is $(1/64)^{1/3} = 1/4$, giving an inverse geometric mean (perplexity) of $4.0$.

### Example 3: Tensor Shapes in the Shift Trick

Consider a batch of $B = 2$ sequences, context length $T = 5$, and vocabulary size $V = 10$.

1. Raw model logits have shape `(2, 5, 10)`. Raw token IDs (`labels`) have shape `(2, 5)`, storing $(x_0, x_1, x_2, x_3, x_4)$ per row.
2. Drop the last logit step: `shift_logits = logits[:, :-1, :]` has shape `(2, 4, 10)`.
3. Drop the first label step: `shift_labels = labels[:, 1:]` has shape `(2, 4)`.
4. Flatten batch and time dimensions for `nn.CrossEntropyLoss`, which expects input `(N, C)` and targets `(N,)`:
   - `shift_logits.reshape(-1, V)` has shape `(8, 10)`.
   - `shift_labels.reshape(-1)` has shape `(8,)`.
5. The loss averages over $B \times (T - 1) = 2 \times 4 = 8$ token predictions.

## Practice Questions

**Q1.** Write the CLM loss for a sequence of $N$ tokens and explain why it is classified as self-supervised learning.

> **Answer:** The sequence CLM loss is $\mathcal{L}_{\text{CLM}} = -\sum_{i=1}^{N} \log P(x_i \mid x_{<i})$. It is self-supervised because the training text supplies its own labels: at every index, the target is simply the next token in the sequence, requiring no manual annotation.

**Q2.** Given input sequence `[A, B, C]` and target sequence `[B, C, D]`, state what context the model sees and what token it predicts at each position, and explain why one forward pass evaluates all positions.

> **Answer:** At position 1, the model sees `[A]` and predicts `B`. At position 2, it sees `[A, B]` and predicts `C`. At position 3, it sees `[A, B, C]` and predicts `D`. A lower-triangular causal attention mask prevents each position from attending to future tokens within the same attention matrix multiplication, so all $T$ prefix-conditioned predictions are computed in parallel during a single forward pass.

**Q3.** An engineer forgets to shift the labels and computes cross-entropy between `logits[:, t, :]` and `labels[:, t]`. Explain why the training signal is invalid and what behavior the network will learn.

> **Answer:** Because position $t$ already receives token $x_t$ as its input and causal attention allows self-attention to position $t$, pairing `logits[:, t, :]` with `labels[:, t]` asks the model to output a token it already observes. The network learns a trivial identity (copy) mapping that drives training loss near zero without learning next-token prediction.

**Q4.** Why does the mean per-token cross-entropy connect directly to perplexity, and what does a lower mean loss say about the probabilities the model gives to the true tokens?

> **Answer:** Perplexity is the exponential of the mean per-token cross-entropy, equivalently the inverse geometric mean of the true-token probabilities. A lower mean loss means the model assigns higher probability to the true next tokens on average, so perplexity falls as well. Both quantities are computed from the same per-position terms $-\ln P(x_{t+1} \mid x_{\le t})$.

**Q5.** Consider a batch of $B = 8$ sequences of length $T = 4096$ with vocabulary size $V = 50{,}000$. How many token loss terms enter the average after applying the shift trick, and when does per-sequence averaging differ from flattened token-level averaging?

> **Answer:** After shifting, each sequence contributes $T - 1 = 4095$ loss terms, giving $8 \times 4095 = 32{,}760$ terms across the batch. Flattened token-level averaging weights every valid token equally, whereas averaging per sequence first weights every sequence equally. Both give identical results when all sequences have the same number of valid tokens, but they diverge when sequences contain different amounts of padding.

---

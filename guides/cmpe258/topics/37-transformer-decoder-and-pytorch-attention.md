# Transformer Decoder, Causal Masking, and PyTorch Attention

> **Final exam weight:** Module 1, Pre-Midterm Deep Learning Foundations: **25% of the exam** (pre-midterm), the instructor's figure. Topic: Sequence models and the Transformer, about **8.3% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M1 | phase=pre | topic="Sequence models and the Transformer" | weight=25.0% -->

## Overview

The **Transformer Decoder** extends the encoder-decoder Transformer architecture through **causal look-ahead masking**, **parallel teacher-forced training** versus **sequential autoregressive inference**, the quadratic **$O(n^2)$ sequence-length bottleneck**, and three levels of PyTorch attention implementation (manual `scaled_dot_product_attention`, `nn.MultiheadAttention`, and `nn.Transformer`).

---

## Key Concepts

### 1. Transformer Decoder Sub-Layers (3 Sub-Layers per Layer)

While the Transformer Encoder contains 2 sub-layers per block (Multi-Head Self-Attention and Feed-Forward Network), each of the $N = 6$ **Transformer Decoder** blocks contains **3 sub-layers**, each wrapped with a residual connection and `LayerNorm`:

1. **Masked Multi-Head Self-Attention:** Attends over the previous decoder outputs (shifted right), using a causal upper-triangular mask so position $i$ can only attend to positions $\le i$.
2. **Encoder-Decoder Cross-Attention:** Takes **Queries ($Q $)** from the previous decoder sub-layer and **Keys ($K $)** and **Values ($V $)** from the **Encoder output** (`enc_output`). This allows every decoder position to attend over all positions in the input sequence.
3. **Position-wise Feed-Forward Network (FFN):** Applies a two-layer MLP ($d_{\text{model}} \to d_{\text{ff}} \to d_{\text{model}}$, typically $512 \to 2048 \to 512$) independently to each position, followed by a residual connection and `LayerNorm`.

Finally, a linear projection (`fc_out: nn.Linear(d_model, tgt_vocab_size)`) and `Softmax` map the decoder output to next-token probabilities over the target vocabulary.

### 2. Shifted-Right Target Input and Causal Masking

- **Shifted Right (`<bos>` prefix):** Target sequences are shifted right by one position (`<bos>` / `<sos>` token prepended at index 0) so that the decoder embeddings at position $i$ only depend on known outputs at positions $< i$.
- **Causal Mask Construction (`generate_mask`):**

```python
nopeak_mask = (1 - torch.triu(torch.ones(1, seq_length, seq_length), diagonal=1)).bool()
```

  In raw attention score space ($\text{scores} = Q K^T / \sqrt{d_k} $), masked future positions ($j > i $) are filled with $-\infty$ (`scores.masked_fill(mask == 0, -1e9)` or `-inf`) **before** applying `softmax`. After `softmax`, $\exp(-\infty) = 0$, guaranteeing zero information leakage from future tokens.

### 3. Training vs. Inference in the Transformer Decoder

- **Training (Parallel via Teacher Forcing):** Because the ground-truth target sequence is known during training, all target tokens (`<bos>`, $y_1, \dots, y_{T-1}$) are fed into the decoder **simultaneously**. Causal masking prevents token $t$ from seeing tokens $> t$, allowing the loss over all $T$ positions to be computed in **one parallel forward pass**.
- **Inference / Testing (Sequential and Autoregressive):** Ground-truth targets are unavailable at test time. Generation proceeds **one token at a time** in a loop:
  1. Start with `<bos>` (or `<sos>`).
  2. Run the decoder to predict token 1 (`I`).
  3. Append token 1 to the input (`<bos> I`) and run the decoder again to predict token 2 (`love`).
  4. Repeat until the `<eos>` token is generated.

### 4. Transformer vs. RNN: Complexity and Long-Sequence Handling

| Property | RNN / LSTM | Transformer |
| :--- | :--- | :--- |
| **Long-range dependencies** | Poor (gradients vanish/explode over long paths) | Strong (direct $O(1)$ path length between any two tokens) |
| **Gradient flow** | Unstable across many time steps | Stable via residual connections and LayerNorm |
| **Training parallelism** | Sequential ($O(n)$ sequential steps) | Parallel across all tokens during training |
| **Computational complexity** | $O(n \cdot d^2)$ | **$O(n^2 \cdot d)$** (self-attention computes an $n \times n$ matrix) |

Because self-attention scales **quadratically** ($O(n^2) $) with sequence length $n$, models enforce a maximum context length (for example, `max_seq_len = 512` in standard BERT):

- **Short sequences ($n < 512 $):** Padded with `[PAD]` tokens (`pad_mask` masks out attention to `[PAD]` positions).
- **Long sequences ($n > 512 $):** Handled via **truncation** (discarding tokens beyond 512), **chunking / sliding window** (splitting into overlapping 512-token windows), or specialized long-context architectures (Longformer, BigBird).

### 5. Three Levels of PyTorch Attention Implementation

1. **Manual Scaled Dot-Product Attention:**

```python
d_k = query.size(-1)
scores = torch.matmul(query, key.transpose(-2, -1)) / math.sqrt(d_k)
if mask is not None:
    scores = scores.masked_fill(mask == 0, -1e9)
p_attn = F.softmax(scores, dim=-1)
output = torch.matmul(p_attn, value)
```

2. **PyTorch `nn.MultiheadAttention(embed_dim, num_heads)`:**
   - Default tensor shape convention is `(Seq_Len, Batch, Embed_Dim)` unless `batch_first=True` is set.
   - Returns `(attn_output, attn_output_weights)`.
3. **Full `nn.Transformer` and HuggingFace `AutoModel`:**
   - High-level PyTorch `nn.Transformer(d_model=512, nhead=8, num_encoder_layers=6, num_decoder_layers=6)` wraps the full encoder-decoder stack.
   - HuggingFace `transformers` (`AutoTokenizer`, `AutoModel`) provides pretrained checkpoints (`bert-base-uncased`, `gpt2`, `t5-base`) on top of PyTorch modules.

### ELI5

During training, giving the whole answer sentence to the decoder at once would let it cheat by looking one word ahead. The **causal mask** puts a one-way blindfold on every word position so word 3 can only see words 1, 2, and 3, never word 4. That lets the GPU grade all word predictions at the same time during training, even though at test time the model still has to write its answer one word at a time.

---

## Worked Examples

### Example 1: Tracing Causal Masking on a 4-Token Target Sequence

Suppose a target sequence has length `seq_len = 4`: `["<bos>", "I", "love", "DL"]`.

1. **Upper-triangular matrix:** `torch.triu(torch.ones(1, 4, 4), diagonal=1)` has `1`s strictly above the main diagonal ($j > i $).
2. **Boolean causal mask (`nopeak_mask`):**

$$\text{mask} = \begin{bmatrix}
1 & 0 & 0 & 0 \\
1 & 1 & 0 & 0 \\
1 & 1 & 1 & 0 \\
1 & 1 & 1 & 1
\end{bmatrix}$$

3. **Pre-softmax masking:** Suppose row 1 (for token `"I"`, index 1) has raw scaled dot-product scores $[2.0, 1.0, 3.5, -0.5]$. Applying `masked_fill(mask == 0, -inf)` converts row 1 to:

$$[2.0, 1.0, -\infty, -\infty]$$

4. **Post-softmax attention weights:**

$$\text{softmax}([2.0, 1.0, -\infty, -\infty]) = \left[\frac{e^{2.0}}{e^{2.0} + e^{1.0}}, \frac{e^{1.0}}{e^{2.0} + e^{1.0}}, 0, 0\right] \approx [0.731, 0.269, 0.0, 0.0]$$

Token 1 attends only to `"<bos>"` and `"I"`, with zero weight on `"love"` and `"DL"`.

---

### Example 2: Multi-Head Tensor Reshape and Transpose Trace

Given `batch_size = 2`, `seq_len = 10`, `d_model = 512`, and `num_heads = 8`:

1. Per-head dimension: $d_k = d_{\text{model}} / h = 512 / 8 = 64$.
2. Linear projection `W_q(Q)` produces shape `(2, 10, 512)`.
3. `split_heads` reshapes to `(2, 10, 8, 64)` and transposes dimensions 1 and 2 to `(2, 8, 10, 64)` (`(batch_size, num_heads, seq_len, d_k)`).
4. `Q @ K.transpose(-2, -1)` multiplies `(2, 8, 10, 64)` by `(2, 8, 64, 10)` to produce attention scores of shape `(2, 8, 10, 10)`.
5. Multiplying by `V` `(2, 8, 10, 64)` yields `(2, 8, 10, 64)`, which `combine_heads` transposes back to `(2, 10, 8, 64)` and flattens via `.contiguous().view(2, 10, 512)`.

---

## Practice Questions

**Q1.** Why does a Transformer Decoder layer have three sub-layers whereas a Transformer Encoder layer has only two?

> **Answer:**
> In addition to (1) Multi-Head Self-Attention (which is causally masked in the decoder) and (3) the Position-wise Feed-Forward Network, the Decoder inserts a middle sub-layer: (2) **Encoder-Decoder Cross-Attention**. In this sub-layer, Queries ($Q $) come from the decoder's masked self-attention output while Keys ($K $) and Values ($V $) come from the Encoder's final hidden states, enabling the decoder to condition its generation on the encoded source sequence.

**Q2.** Explain why Transformer training can process all target time steps in parallel, whereas Transformer inference must still run sequentially step by step.

> **Answer:**
> During training, the full ground-truth target sequence is known in advance (teacher forcing). By feeding the shifted-right ground-truth sequence into the decoder and applying a causal upper-triangular mask to block future positions, the model computes next-token predictions for every position simultaneously in a single forward pass. During inference, ground-truth future tokens do not exist; token $t + 1$ depends on the token generated at step $t$, forcing the model to generate one token per forward pass in an autoregressive loop until `<eos>`.

**Q3.** In a standard PyTorch Transformer implementation of `PositionWiseFeedForward` and `MultiHeadAttention`, what are the input, hidden, and output dimensions when `d_model = 512`, `num_heads = 8`, and `d_ff = 2048`?

> **Answer:**
> In `MultiHeadAttention`, `d_model = 512` is split evenly across `num_heads = 8` so each head operates on $d_k = 512 / 8 = 64$, then concatenates the 8 heads back to `512` before `W_o` ($512 \to 512 $). In `PositionWiseFeedForward`, `fc1` expands each token vector from `d_model = 512` to `d_ff = 2048`, applies ReLU, and `fc2` projects it back from `2048` to `512`.

**Q4.** Why is the causal mask applied by setting future positions to $-\infty$ (or `-1e9`) *before* the Softmax operation rather than multiplying by `0` *after* Softmax?

> **Answer:**
> If you multiply attention weights by `0` *after* Softmax, the remaining unmasked weights in that row no longer sum to $1.0$ (their probability mass was leaked to the future tokens during normalization), and the magnitude of future logits would still affect the denominator $\sum_j e^{s_{ij}}$. Setting masked positions to $-\infty$ *before* Softmax ensures $e^{-\infty} = 0$, so Softmax normalizes strictly over the valid past and current positions ($j \le i $) and the resulting weights sum to $1.0$.

**Q5.** What is the computational complexity of self-attention with respect to sequence length $n$, and what are three standard techniques for handling sequences when a model has a fixed limit like `max_seq_len = 512`?

> **Answer:**
> Self-attention has **$O(n^2)$** time and memory complexity with respect to sequence length $n$ because every token attends to every other token in an $n \times n$ attention matrix. To work with a fixed `max_seq_len = 512`, standard approaches are: (1) **Padding** short sequences ($n < 512 $) with `[PAD]` tokens and masking them out via a padding mask; (2) **Truncation** of long sequences ($n > 512 $) by cutting off tokens beyond 512; and (3) **Chunking / Sliding Window** (or sparse attention architectures like Longformer/BigBird) to split long sequences into manageable segments.

---

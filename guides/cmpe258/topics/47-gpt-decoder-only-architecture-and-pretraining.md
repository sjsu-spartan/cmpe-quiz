# GPT: Decoder-Only Architecture and Two-Stage Pretraining

> **Final exam weight:** Module 3, Encoder-Decoder vs. Decoder-Only LLMs, Evaluation, Scaling Laws and Decoding: **15% of the exam** (post-midterm), the instructor's figure. Topic: Encoder-decoder vs decoder-only models, about **3.8% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M3 | phase=post | topic="Encoder-decoder vs decoder-only models" | weight=15.0% -->

## Overview

The GPT family replaced the encoder-decoder Transformer with a uniform stack of decoder blocks containing only masked self-attention and a position-wise feed-forward network. Building on early evidence that decoder-only Transformers handle long sequences effectively (Liu et al., 2018), GPT-1 (2018), GPT-2 (2019), and GPT-3 (2020) demonstrated that framing every task as a single autoregressive sequence removes the need for a separate encoder and cross-attention layer. GPT-1 established the two-stage paradigm of unsupervised next-token pretraining followed by lightweight supervised finetuning, while GPT-2 and GPT-3 showed that scaling parameters and web text enables zero-shot transfer and in-context learning without gradient updates.

## Key Concepts

- **Decoder-only Transformer lineage.** Early work modifying the Transformer to drop the encoder (Liu et al., 2018) showed stronger performance on long input sequences than recurrent and encoder-decoder baselines. Architecturally, GPT models stack Transformer **decoder** blocks with causal self-attention, whereas BERT stacks Transformer **encoder** blocks with bidirectional self-attention.
- **Autoregressive generation loop.** At each decoding step $t$, the model computes a distribution over the next token conditioned on all prior tokens $u_1, \dots, u_{t-1}$, selects token $u_t$, appends $u_t$ to the input sequence, and feeds the extended sequence into step $t + 1$.
- **Original Transformer decoder block vs. GPT decoder block.**
  - The Vaswani et al. (2017) decoder block contains **three** sublayers: (1) masked multi-head self-attention, (2) multi-head cross-attention over encoder outputs, and (3) a position-wise feed-forward network (MLP). Its output depends heavily on encoder context injected through cross-attention.
  - The GPT block drops the encoder and **cross-attention** entirely, retaining only masked multi-head self-attention and the position-wise MLP inside residual connections with LayerNorm.
  - GPT-2 popularized the **pre-LayerNorm** residual formulation, which stabilizes gradient flow in deep stacks:

$$h' = h + \mathrm{MaskedMHA}(\mathrm{LN}(h))$$

$$h_{\text{out}} = h' + \mathrm{MLP}(\mathrm{LN}(h'))$$

  (GPT-1 used post-LayerNorm as in the original Transformer; GPT-2 moved LayerNorm before each sublayer and added a final LayerNorm after the last block.)
- **GPT-1 two-stage training recipe.** Because task-specific labeled datasets are scarce while unlabeled text corpora are abundant, GPT-1 splits training into two stages:
  - **Stage 1 (Unsupervised Pretraining):** Maximize the autoregressive language-modeling log-likelihood over an unlabeled corpus $\mathcal{U} = \{u_1, \dots, u_n\}$ with context window $k$:

$$L_1(\mathcal{U}) = \sum_{i} \log P(u_i \mid u_{i-k}, \dots, u_{i-1}; \Theta)$$

  - **Stage 2 (Supervised Finetuning):** Adapt the pretrained parameters $\Theta$ to a labeled dataset $\mathcal{C}$ of token sequences $x^1, \dots, x^m$ and labels $y$ by feeding the final token's hidden state $h_l^m$ into a linear classification head $W_y$:

$$P(y \mid x^1, \dots, x^m) = \mathrm{softmax}(h_l^m W_y)$$

$$L_2(\mathcal{C}) = \sum_{(x, y)} \log P(y \mid x^1, \dots, x^m)$$

  In practice, GPT-1 combines $L_3(\mathcal{C}) = L_2(\mathcal{C}) + \lambda L_1(\mathcal{C})$ as an auxiliary language-modeling regularizer. Crucially, all pretrained backbone weights $\Theta$ are updated during Stage 2; $W_y$ is the only newly added parameter matrix.
- **Why the classifier reads the last token's hidden state.** Under causal masking, position $m$ is the only position that has attended to every earlier token $x^1, \dots, x^m$. Its hidden state $h_l^m$ therefore aggregates information from the entire input sequence.
- **Pretrained decoders as generators.** When the downstream target is itself a token sequence over the pretraining vocabulary (such as dialogue conditioned on conversation history or summarization conditioned on a document), the pretrained decoder generates directly through its language-modeling head without needing a task-specific matrix $W_y$.
- **Scaling progression across GPT generations.**

| Model | Parameters | Training Data | Architectural / Behavioral Milestone |
| :--- | :--- | :--- | :--- |
| GPT-1 (2018) | 117M (12 layers, $d = 768$) | BooksCorpus (>7,000 books, ~4.6 GB) | Two-stage unsupervised pretraining + supervised finetuning |
| GPT-2 (2019) | 1.5B (largest variant) | WebText (40 GB curated web text) | Emergent zero-shot task transfer (no examples, no gradient updates) |
| GPT-3 (2020) | 175B | >600 GB filtered web/books/Wikipedia | Emergent few-shot in-context learning from prompt demonstrations |
| T5-11B (reference) | 11B (encoder-decoder) | C4 (Colossal Clean Crawled Corpus) | Largest contemporary encoder-decoder reference point |

### Common Pitfalls

- **Confusing Stage 1 and Stage 2 objectives.** Stage 1 computes a next-token cross-entropy loss at every position in the window; Stage 2 computes a task loss from a classification head $W_y$ on the last token's hidden state (optionally combined with an auxiliary language-modeling loss).
- **Assuming $W_y$ is the only parameter updated during Stage 2.** $W_y$ is the only newly *added* parameter matrix; the pretrained Transformer decoder weights $\Theta$ are also updated during full supervised finetuning.
- **Describing GPT as bidirectional.** GPT uses causal (lower-triangular) self-attention masks so position $i$ can attend only to positions $j \le i$. Bidirectional self-attention belongs to encoder architectures like BERT.
- **Interpreting GPT-2 zero-shot learning as "zero compute."** Zero-shot means zero labeled demonstrations in the prompt and zero gradient updates to the weights; the model still executes full autoregressive forward passes at inference.

### ELI5

GPT reads text the way a person reads a book aloud one word at a time, able to glance back only at words already spoken. During pretraining, it reads millions of pages and practices guessing the very next word. During finetuning for a specific job like sentiment sorting, it reads the entire review, summarizes what it just read in the final word's notes, and passes those notes to a tiny new decision layer that picks positive or negative.

## Worked Examples

### Example 1: Tensor Shapes in One Masked Multi-Head Self-Attention Layer

Use the GPT-1 configuration: hidden dimension $d_{\text{model}} = 768$ split across $H = 12$ attention heads, giving head dimension $d_k = 768 / 12 = 64$. Take an illustrative batch of $B = 2$ sequences of length $T = 4$, so input $X$ has shape $(2, 4, 768)$.

1. **QKV projections:** Multiply $X$ by $W_Q, W_K, W_V \in \mathbb{R}^{768 \times 768}$ to produce $Q, K, V$, each of shape $(2, 4, 768)$.
2. **Split into heads:** Reshape each tensor to $(2, 4, 12, 64)$ and transpose sequence and head axes to $(2, 12, 4, 64)$.
3. **Scaled dot-product scores:** Compute $S = \frac{Q K^\top}{\sqrt{d_k}} = \frac{Q K^\top}{\sqrt{64}} = \frac{Q K^\top}{8}$, giving shape $(2, 12, 4, 4)$. Each head holds a $4 \times 4$ score matrix.
4. **Causal mask:** Add mask $M$ with $M_{ij} = 0$ for $j \le i$ and $M_{ij} = -\infty$ for $j > i$ before the row-wise softmax. After softmax, row 1 places weight only on token 1; row 4 distributes weight across all 4 tokens.
5. **Weighted value aggregation and output merge:** Multiply attention weights $(2, 12, 4, 4)$ by $V$ $(2, 12, 4, 64)$ to obtain $(2, 12, 4, 64)$, transpose back to $(2, 4, 12, 64)$, reshape to $(2, 4, 768)$, and apply $W_O \in \mathbb{R}^{768 \times 768}$ to yield $(2, 4, 768)$.

Because input and output shapes match at $(2, 4, 768)$, the block stacks cleanly across all 12 layers.

### Example 2: Scaling Ratios Across GPT Generations

Compute relative parameter and corpus growth from the GPT-1, GPT-2, and GPT-3 specifications:

- **GPT-2 to GPT-1 parameters:**

$$\frac{1.5 \times 10^9}{117 \times 10^6} = \frac{1{,}500}{117} \approx 12.8\times$$

- **GPT-3 to GPT-2 parameters:**

$$\frac{175 \times 10^9}{1.5 \times 10^9} = \frac{175{,}000}{1{,}500} \approx 116.7\times$$

- **GPT-3 to GPT-1 parameters:**

$$\frac{175 \times 10^9}{117 \times 10^6} \approx 1{,}496\times$$

- **WebText to BooksCorpus size:**

$$\frac{40\text{ GB}}{4.6\text{ GB}} \approx 8.7\times$$

- **GPT-3 corpus to WebText size:**

$$\frac{>600\text{ GB}}{40\text{ GB}} > 15\times$$

Between GPT-1 and GPT-2, parameter count grew faster ($12.8\times $) than raw text volume ($8.7\times $), alongside a shift from curated books to broad web text.

### Example 3: Parameter Overhead of the Stage 2 Classification Head

For GPT-1 ($d_{\text{model}} = 768$, $117 \times 10^6$ parameters) finetuned on a $C = 3$ class sentiment task:

- **Head weight count:** $W_y \in \mathbb{R}^{768 \times 3}$ contains $768 \times 3 = 2{,}304$ weights (or $2{,}307$ including a 3-element bias vector).
- **Fraction of total parameters:**

$$\frac{2{,}304}{117{,}000{,}000} \approx 1.97 \times 10^{-5} \approx 0.002\%$$

Virtually all model capacity remains in the shared pretrained Transformer backbone, allowing minimal task-specific architectural change.

## Practice Questions

**Q1.** Explain why formulating every NLP task as a single autoregressive sequence allows GPT to remove both the Transformer encoder and the cross-attention sublayer.

> **Answer:** Cross-attention exists so decoder tokens can query a separate encoder representation of the source. When input context and target output are concatenated into one token sequence under a unified next-token objective, masked self-attention directly attends to all earlier prompt tokens inside the same stream, making a separate encoder stack and cross-attention sublayer unnecessary.

**Q2.** Describe Stage 1 and Stage 2 of the GPT-1 training procedure, clarifying which parameters are initialized, added, and updated in each stage.

> **Answer:** Stage 1 performs unsupervised next-token pretraining over unlabeled text, learning the full Transformer decoder parameters $\Theta$ by maximizing $L_1(\mathcal{U})$. Stage 2 performs supervised finetuning on labeled examples by attaching one linear output matrix $W_y$ to the final token's hidden state; $W_y$ is the only newly added parameter matrix, while both $W_y$ and the pretrained decoder weights $\Theta$ are updated via backpropagation.

**Q3.** Why does GPT-1 attach its Stage 2 classification head to the last token's hidden state rather than the first token's hidden state (as in BERT's `[CLS]` token)?

> **Answer:** Because GPT uses causal self-attention, the first token can attend only to itself and has no access to the rest of the sequence. The last token is the only position whose attention receptive field covers every preceding token $x^1, \dots, x^m$, so its final hidden state $h_l^m$ summarizes the entire input sequence.

**Q4.** How does GPT-3's few-shot in-context learning differ from GPT-1's Stage 2 supervised finetuning in the way the model adapts to a task?

> **Answer:** GPT-1 Stage 2 adapts by gradient descent: a labeled dataset updates both the new matrix $W_y$ and the pretrained decoder weights $\Theta$. GPT-3 few-shot learning places instructions and demonstrations inside the prompt and conditions generation on them in the forward pass, with all weights frozen and no gradient updates.

**Q5.** Explain what "no examples and no gradient updates" excludes in GPT-2 zero-shot evaluation, and why that distinction matters when comparing GPT-2 against a finetuned GPT-1 classifier.

> **Answer:** "No examples" excludes few-shot in-context demonstrations inside the prompt, and "no gradient updates" excludes supervised weight finetuning on task labels. A finetuned GPT-1 classifier benefits from both labeled training examples and gradient updates to all weights, so comparing raw scores without stating the supervision regime (zero-shot vs. few-shot vs. finetuned) is an apples-to-oranges comparison.

---

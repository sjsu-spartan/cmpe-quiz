# The Transformer Architecture (Scaled Dot-Product Attention, Positional Encoding, Multi-Head, Encoder/Decoder)

> **Final exam weight:** Module 1, Pre-Midterm Deep Learning Foundations: **25% of the exam** (pre-midterm), the instructor's figure. Topic: Sequence models and the Transformer, about **8.3% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M1 | phase=pre | topic="Sequence models and the Transformer" | weight=25.0% -->

## Overview

In *"Attention Is All You Need"* (Vaswani et al., 2017), researchers asked a foundational architectural question: **"Do we even need the RNN?"** Their answer was the **Transformer**, a sequence transduction architecture that abandons recurrence and convolution, relying entirely on **self-attention** and position-wise feed-forward networks.

By replacing step-by-step recurrent dependencies with matrix-based self-attention across all token positions simultaneously, the Transformer achieves **full parallelization across sequence positions during training** and establishes a direct $O(1)$-hop path between any two tokens in a sequence regardless of distance. Today, the Transformer serves as the foundational backbone for modern Large Language Models (GPT, LLaMA, BERT, T5), Vision Transformers (ViT, DETR), and multimodal architectures.

---

## Key Concepts

### 1. Scaled Dot-Product Attention and the Scaling Factor Derivation

Given a matrix of queries $Q \in \mathbb{R}^{n \times d_k}$, keys $K \in \mathbb{R}^{n \times d_k}$, and values $V \in \mathbb{R}^{n \times d_v}$ (where $n$ is sequence length and $d_k$ is key/query dimension), the Transformer computes **Scaled Dot-Product Attention**:

$$\text{Attention}(Q, K, V) = \text{softmax}\!\left(\frac{Q K^T}{\sqrt{d_k}}\right) V$$

- **Note:** Softmax is applied **row-wise** (independently for each query across all $n$ keys), producing an $n \times n$ attention weight matrix whose rows each sum to $1$.
- **Why divide by $\sqrt{d_k}$? (Mathematical Variance Derivation):**
  Suppose the components of query vector $q \in \mathbb{R}^{d_k}$ and key vector $k \in \mathbb{R}^{d_k}$ are independent random variables with mean $0$ and variance $1$. Then each term $q_i k_i$ has mean $0$ and variance $1$, and their dot product $q \cdot k = \sum_{i=1}^{d_k} q_i k_i$ has:

$$\mathbb{E}[q \cdot k] = 0, \quad \text{Var}(q \cdot k) = d_k, \quad \text{StdDev}(q \cdot k) = \sqrt{d_k}$$

  When $d_k$ is large (for example, $d_k = 64$ or $512$), unscaled dot products grow large in magnitude, pushing the softmax function into saturated regions where one entry approaches $1.0$, all other entries approach $0.0$, and **softmax gradients become extremely small (vanish)**. Dividing by $\sqrt{d_k}$ restores **unit variance** ($\text{Var}\!\left(\frac{q \cdot k}{\sqrt{d_k}}\right) = \frac{d_k}{(\sqrt{d_k})^2} = 1 $), keeping softmax in a well-behaved gradient regime.
  - **Common Trap:** Do **not** divide by $d_k$ (which would over-shrink variance to $1/d_k$ and flatten softmax to near-uniform weights); always divide by $\sqrt{d_k}$.

### 2. Positional Encoding (Sinusoidal Frequencies)

Because dot-product self-attention is **permutation invariant** (it has no built-in notion of token order, so *"Man bites Dog"* and *"Dog bites Man"* look identical to $Q K^T$ without position info), the Transformer adds an explicit **Positional Encoding ($PE $)** vector of dimension $d_{\text{model}}$ to each input token embedding:

$$X_{\text{input}} = \text{TokenEmbedding}(X) + PE$$

Vaswani et al. define $PE$ using sine and cosine functions of **different frequencies** across the embedding dimensions $i = 0, 1, \dots, \frac{d_{\text{model}}}{2} - 1$:

$$\begin{aligned}
PE_{(\text{pos},\, 2i)} &= \sin\!\left(\frac{\text{pos}}{10000^{2i / d_{\text{model}}}}\right) \\
PE_{(\text{pos},\, 2i+1)} &= \cos\!\left(\frac{\text{pos}}{10000^{2i / d_{\text{model}}}}\right)
\end{aligned}$$

- **Why vary frequency with dimension index $i$?** Low dimension indices $i$ oscillate at high frequencies (short wavelengths), while high dimension indices $i$ oscillate at low frequencies (long wavelengths up to $10000 \cdot 2\pi$). Reading across all dimensions gives every position $\text{pos}$ a **unique multi-scale positional fingerprint**, and for any fixed offset $k$, $PE_{\text{pos}+k}$ can be written as a linear function of $PE_{\text{pos}}$, helping the model attend by relative position.

### 3. Multi-Head Attention (MHA)

Instead of performing a single attention function at full dimensionality $d_{\text{model}}$, **Multi-Head Attention** linearly projects the queries, keys, and values $h$ times into lower-dimensional subspaces of size $d_k = d_v = d_{\text{model}} / h$:

$$\begin{aligned}
\text{head}_i &= \text{Attention}\!\left(Q W_i^Q,\, K W_i^K,\, V W_i^V\right), \quad i = 1, \dots, h \\
\text{MultiHead}(Q, K, V) &= \text{Concat}\!\left(\text{head}_1, \text{head}_2, \dots, \text{head}_h\right) W^O
\end{aligned}$$

Where $W_i^Q, W_i^K \in \mathbb{R}^{d_{\text{model}} \times d_k}$, $W_i^V \in \mathbb{R}^{d_{\text{model}} \times d_v}$, and $W^O \in \mathbb{R}^{(h \cdot d_v) \times d_{\text{model}}}$:

- **Modeling Motivation:** A single attention head averages all attended values together, which can prevent the model from simultaneously tracking distinct types of relationships. With multiple heads, **different heads specialize in different representation subspaces** in parallel (for example, Head 1 tracks syntactic subject-verb grammar, Head 2 resolves pronoun coreference, Head 3 captures lexical similarity).
- **Computational Cost:** Because each of the $h$ heads operates on a reduced dimension $d_k = d_{\text{model}} / h$, the **total computational cost across all $h$ heads combined is comparable to that of a single attention head operating at the full dimension $d_{\text{model}}$**.

### 4. Transformer Encoder Block (`Add & Norm`, FFN, and Parallelism)

Each Transformer Encoder layer consists of two sub-layers:

1. **Multi-Head Self-Attention Sub-Layer**
2. **Position-Wise Feed-Forward Network (FFN):** Applied independently and identically to each token position:

$$\text{FFN}(x) = \max(0, x W_1 + b_1) W_2 + b_2$$

*(In modern LLMs like LLaMA, this ReLU FFN is often replaced by SwiGLU.)*

**Residual Connections and Layer Normalization (`Add & Norm`):**

Every sub-layer is wrapped with a residual skip connection followed by **Layer Normalization**:

$$\text{Output} = \text{LayerNorm}\!\left(x + \text{Sublayer}(x)\right)$$

**Why the Transformer Encoder Is Fully Parallelizable:**

Unlike an RNN (which must wait for step $t - 1$ before computing step $t$), self-attention computes scores for all token positions simultaneously via matrix multiplications ($Q K^T $), and both the FFN and LayerNorm operate independently across token positions. Thus, the entire input sequence is processed in parallel during training. (Computational complexity per layer is $O(n^2 \cdot d_{\text{model}})$ with respect to sequence length $n$.)

### 5. Transformer Decoder Block (Masked Self-Attention + Cross-Attention)

While each Encoder block has **2** sub-layers, each Transformer **Decoder** block has **3** sub-layers (each wrapped with `LayerNorm(x + Sublayer(x))`):

1. **Masked Multi-Head Self-Attention:**
   - During training, the entire target sequence is available in the batch, but when predicting the token at position $t$, the decoder must **not cheat by looking at future tokens** ($> t $).
   - **Causal Masking:** Before applying softmax, alignment scores $e_{t,j}$ for all future positions $j > t$ are set to $-\infty$ (so $\exp(-\infty) = 0$ after softmax). This ensures the decoder's self-attention **only interacts with past and present positions ($\le t $)**, preserving autoregressive causality while still allowing parallel training across all target positions.
2. **Encoder-Decoder Multi-Head Attention (Cross-Attention, NOT Self-Attention):**
   - Queries $Q$ come from the **decoder's** previous sub-layer vectors $x$.
   - Keys $K$ and Values $V$ come from the **encoder's** output context vectors $c$.
   - This allows every position in the decoder to attend over all positions of the encoded input sequence.
3. **Position-Wise Feed-Forward Network (FFN)**, followed by a final Linear projection and Softmax over the vocabulary at the top of the decoder stack.

### ELI5

- **Scaled Dot-Product ($\sqrt{d_k} $):** Imagine grading an exam with $512$ questions where each question adds $+1$ or $-1$ to the raw score. Without dividing by $\sqrt{512} \approx 22.6$, the top student's score looks like $+400$ and the second-place student looks like $+380$, and when you plug those huge numbers into `softmax`, the top student gets $99.9999999\%$ of the prize and everyone else gets $0\%$. Dividing by $\sqrt{d_k}$ keeps the scores on a normal scale so softmax shares attention smoothly across all relevant words.
- **Multi-Head Attention:** Instead of hiring one generalist detective to read a sentence with a single 512-watt flashlight, you hire $8$ specialist detectives (**8 heads**), each with a 64-watt flashlight ($8 \times 64 = 512$ total watts, same electricity bill). Detective 1 looks for grammar, Detective 2 looks for who *"it"* refers to, Detective 3 looks for tone, and at the end they staple their notes together (`Concat`) and write a joint report ($W^O $).
- **Masked Decoder Attention:** When a student takes a practice test where the answer key is printed on the same page, **causal masking** puts a piece of cardboard over answers $t + 1, t + 2, \dots$ so when answering question $t$, the student can only see questions $1$ through $t$.

---

## Worked Examples

### Example 1: Full Numerical Trace of Scaled Dot-Product Attention

**Given:**

Sequence length $n = 2$, key/query dimension $d_k = 2$, value dimension $d_v = 2$:

$$Q = \begin{bmatrix}
1 & 0 \\
0 & 1
\end{bmatrix}, \quad K = \begin{bmatrix}
1 & 0 \\
0 & 1
\end{bmatrix}, \quad V = \begin{bmatrix}
2 & 0 \\
0 & 3
\end{bmatrix}$$

**Step 1: Compute raw dot-product scores $Q K^T$**

$$Q K^T = \begin{bmatrix}
1 & 0 \\
0 & 1
\end{bmatrix} \begin{bmatrix}
1 & 0 \\
0 & 1
\end{bmatrix}^T = \begin{bmatrix}
1 & 0 \\
0 & 1
\end{bmatrix}$$

**Step 2: Scale by $\sqrt{d_k} = \sqrt{2} \approx 1.4142$**

$$\frac{Q K^T}{\sqrt{2}} \approx \begin{bmatrix}
0.7071 & 0 \\
0 & 0.7071
\end{bmatrix}$$

**Step 3: Apply Softmax Row-Wise**

For Row 1 ($[0.7071, 0] $), $e^{0.7071} \approx 2.0281$ and $e^0 = 1.0000$, sum $= 3.0281$:

$$\text{softmax}([0.7071, 0]) = \left[\frac{2.0281}{3.0281},\, \frac{1.0000}{3.0281}\right] \approx [0.6698,\, 0.3302]$$

By symmetry, Row 2 ($\text{softmax}([0, 0.7071]) $) is $[0.3302,\, 0.6698]$:

$$A = \begin{bmatrix}
0.6698 & 0.3302 \\
0.3302 & 0.6698
\end{bmatrix}$$

**Step 4: Multiply Attention Weights $A$ by Values $V$**

$$\text{Output} = A V = \begin{bmatrix}
0.6698 & 0.3302 \\
0.3302 & 0.6698
\end{bmatrix} \begin{bmatrix}
2 & 0 \\
0 & 3
\end{bmatrix} = \begin{bmatrix}
1.3396 & 0.9906 \\
0.6604 & 2.0094
\end{bmatrix}$$

---

### Example 2: Multi-Head Attention Dimension and Concatenation Trace

**Given:**

A Transformer uses $d_{\text{model}} = 512$ and $h = 8$ attention heads on an input sequence of length $n = 10$ ($X \in \mathbb{R}^{10 \times 512} $). Trace the matrix dimensions through Multi-Head Attention:

1. **Per-Head Dimension:** $d_k = d_v = \frac{d_{\text{model}}}{h} = \frac{512}{8} = 64$.
2. **Per-Head Projections ($i = 1, \dots, 8 $):**
   - $Q_i = X W_i^Q \in \mathbb{R}^{10 \times 64}$ (since $W_i^Q \in \mathbb{R}^{512 \times 64}$)
   - $K_i = X W_i^K \in \mathbb{R}^{10 \times 64}$, $V_i = X W_i^V \in \mathbb{R}^{10 \times 64}$
3. **Per-Head Attention Output:**
   - Score matrix $\frac{Q_i K_i^T}{\sqrt{64}} \in \mathbb{R}^{10 \times 10}$ (scaled by $\sqrt{64} = 8$)
   - $\text{head}_i = \text{softmax}\!\left(\frac{Q_i K_i^T}{8}\right) V_i \in \mathbb{R}^{10 \times 64}$
4. **Concatenation and Output Projection:**
   - $\text{Concat}(\text{head}_1, \dots, \text{head}_8) \in \mathbb{R}^{10 \times (8 \times 64)} = \mathbb{R}^{10 \times 512}$
   - Final output: $\text{Concat}(\dots) W^O \in \mathbb{R}^{10 \times 512}$ (where $W^O \in \mathbb{R}^{512 \times 512}$).

---

## Practice Questions

**Q1.** Write the equation for Scaled Dot-Product Attention and explain mathematically why the dot products $Q K^T$ are divided by $\sqrt{d_k}$ before applying softmax.

> **Answer:**
>
> $$\text{Attention}(Q, K, V) = \text{softmax}\!\left(\frac{Q K^T}{\sqrt{d_k}}\right) V$$
>
> If the entries of $q$ and $k$ are independent random variables with mean $0$ and variance $1$, their dot product $q \cdot k = \sum_{i=1}^{d_k} q_i k_i$ has mean $0$ and variance $d_k$ (standard deviation $\sqrt{d_k}$). For large $d_k$, the dot products grow large in magnitude, pushing the softmax function into saturated regions where gradients are extremely small (near zero). Dividing by $\sqrt{d_k}$ restores unit variance ($\text{Var} = 1 $) and keeps softmax gradients healthy.

**Q2.** Why does the Transformer require explicit **Positional Encoding** added to the input embeddings, and why do the sinusoidal positional encoding functions vary their frequency across the embedding dimension index $i$?

> **Answer:**
> Unlike RNNs, self-attention has no recurrent step-by-step order and is **permutation invariant**: without positional information, *"Man bites Dog"* and *"Dog bites Man"* produce identical dot-product relationships. Adding a position-dependent vector $PE$ to each token embedding injects word order. Using sine and cosine waves of different frequencies across dimension index $i$ ensures that each position receives a unique, distinguishable encoding vector across dimensions and allows the model to represent both fine-grained local offsets and long-range positional relationships.

**Q3.** What are the two main reasons for using **Multi-Head Attention** ($h$ heads with $d_k = d_{\text{model}} / h$) instead of a single full-dimensional attention head?

> **Answer:**
>
> 1. **Modeling Benefit (Multiple Representation Subspaces):** A single attention head averages features together, limiting its ability to capture multiple distinct relationships at once. Multiple parallel heads allow each head to attend to different representation subspaces simultaneously (for example, one head focusing on subject-verb grammar, another on pronoun coreference, and another on vocabulary context).
> 2. **Computational Efficiency:** Because each head operates on a reduced dimension $d_k = d_{\text{model}} / h$, the total computational cost across all $h$ heads combined is similar to that of a single attention head with full dimensionality $d_{\text{model}}$.

**Q4.** Describe the internal sub-layers, residual connections, and normalization of a **Transformer Encoder** block, and explain why the Encoder is fully parallelizable during training.

> **Answer:**
> A Transformer Encoder block contains two sub-layers: (1) a **Multi-Head Self-Attention** layer and (2) a **Position-Wise Feed-Forward Network (FFN)**. Around each of the two sub-layers, a residual connection is added followed by Layer Normalization: $\text{LayerNorm}(x + \text{Sublayer}(x))$. The Encoder is **fully parallelizable** across sequence positions during training because self-attention computes pairwise scores for all token positions simultaneously via matrix multiplication (no sequential dependency on $t - 1$), and the FFN is applied independently and identically to each token position.

**Q5.** What are the three sub-layers inside a **Transformer Decoder** block, why is **masking** required in the first sub-layer, and how does the second attention sub-layer differ from the first?

> **Answer:**
> A Transformer Decoder block contains:
>
> 1. **Masked Multi-Head Self-Attention:** Applies a causal mask (setting future alignment scores $j > t$ to $-\infty$ before softmax) so that position $t$ can **only interact with past and present outputs ($\le t $)**, preventing the decoder from cheating by looking at future tokens it is supposed to predict.
> 2. **Encoder-Decoder Multi-Head Attention (Cross-Attention):** Unlike the first block, this is **NOT self-attention**; it takes queries $Q$ from the decoder's hidden vectors $x$ and attends over keys $K$ and values $V$ from the **encoder's output context vectors $c$**, allowing the decoder to read from the encoded source sequence.
> 3. **Position-Wise Feed-Forward Network (FFN)** (with `LayerNorm(x + Sublayer(x))` around all three sub-layers).

---

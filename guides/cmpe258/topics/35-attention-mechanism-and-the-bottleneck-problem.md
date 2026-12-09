# Attention Mechanism and the Bottleneck Problem

> **Final exam weight:** Module 1, Pre-Midterm Deep Learning Foundations: **25% of the exam** (pre-midterm), the instructor's figure. Topic: Sequence models and the Transformer, about **8.3% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M1 | phase=pre | topic="Sequence models and the Transformer" | weight=25.0% -->

## Overview

In the classical sequence-to-sequence (seq2seq) encoder-decoder architecture (Sutskever et al., 2014), the encoder RNN reads an entire source sequence $x_1, \dots, x_T$ and compresses all of its meaning into a **single fixed-size context vector** $c = h_T$, which the decoder RNN then uses to generate the target sequence. When the input sequence is long (for example, a 100-word sentence or a full paragraph), cramming the entire sequence into one fixed-dimension vector creates a severe **information bottleneck**: early tokens get overwritten or forgotten, and translation or generation quality degrades sharply with sequence length.

In addition, recurrent models process tokens **sequentially** ($h_t$ cannot be computed until $h_{t-1}$ finishes), which prevents parallelization across time steps during training.

**Attention** (Bahdanau et al., 2015) resolves the seq2seq bottleneck by allowing the decoder to compute a **dynamic, per-timestep context vector $c_t$** as a weighted combination of *all* encoder hidden states $h_1, \dots, h_T$. Generalizing this mechanism into **Query-Key-Value ($Q, K, V $) attention** and **Self-Attention** laid the foundation for the Transformer architecture.

---

## Key Concepts

### 1. Two Fundamental Limitations of Recurrent Seq2Seq Models

1. **The Seq2Seq Information Bottleneck:**
   - In fixed-context encoder-decoder RNNs, $c = h_T \in \mathbb{R}^{d_h}$ must summarize the entire input sequence regardless of whether it has $5$ words or $500$ words.
   - Because even gated RNNs lose fine-grained details over long spans, the fixed vector "forgets the beginning" of long inputs.
2. **Lack of Parallelization (Sequential Computation):**
   - RNNs factor computation sequentially along input and output positions ($t = 1 \to 2 \to \dots \to T $).
   - This sequential dependency prevents parallelizing across time steps within a training example on GPUs, which becomes a critical bottleneck at longer sequence lengths where memory constraints also limit batching across examples.

### 2. Bahdanau Attention (Seq2Seq with Attention)

Instead of passing only the final encoder state $h_T$ as a static context vector $c$, **Bahdanau et al. (2015)** keep all encoder hidden states $h_1, h_2, \dots, h_T$ and compute a **different context vector $c_t$ at every decoder time step $t$**.

**Step-by-step at decoder step $t$ (with previous decoder state $s_{t-1}$):**

1. **Alignment Scores ($e_{t,i} $):** Measure how relevant encoder hidden state $h_i$ (at source position $i$) is to the current decoder state $s_{t-1}$ using an alignment function $f_{\text{att}}$ (such as a small MLP / additive network in Bahdanau attention, or a dot product in Luong attention):

$$e_{t,i} = f_{\text{att}}(s_{t-1}, h_i) \quad \text{for } i = 1, \dots, T$$

2. **Attention Weights ($a_{t,i} $):** Normalize the raw alignment scores across all source positions $i = 1, \dots, T$ using **softmax** so that the weights are strictly positive ($a_{t,i} > 0 $) and sum to $1$ ($\sum_{i=1}^T a_{t,i} = 1 $):

$$a_{t,i} = \frac{\exp(e_{t,i})}{\sum_{j=1}^T \exp(e_{t,j})}$$

3. **Context Vector ($c_t $):** Compute the weighted sum of all encoder hidden states using the attention weights:

$$c_t = \sum_{i=1}^T a_{t,i} \, h_i$$

4. **Decoder Update:** Concatenate or combine $c_t$ with the decoder input $y_{t-1}$ and previous state $s_{t-1}$ to produce the new decoder state $s_t$ and output prediction $\hat{y}_t$.

**Why this breaks the bottleneck:** The input sequence is no longer compressed into a single vector. At each decoding step $t$, $c_t$ dynamically attends to the specific source words most relevant to generating token $y_t$, creating a direct $O(1)$-hop gradient path from $c_t$ back to every encoder state $h_i$.

### 3. Permutation Invariance of the General Attention Operation

Notice that in $c_t = \sum_{i=1}^T a_{t,i} h_i$, if you permute (shuffle) the order of the input vectors $\{h_1, \dots, h_T\}$, their alignment scores $\{e_{t,1}, \dots, e_{t,T}\}$ and attention weights $\{a_{t,1}, \dots, a_{t,T}\}$ permute in the exact same way, leaving the weighted sum $c_t$ **unchanged**:

- **Key Property:** The general attention operation is **permutation invariant** (it treats the inputs as an unordered **set** of feature vectors rather than an ordered sequence).
- **Implication:** When sequence order matters (as in natural language) and recurrence is removed, **positional information must be injected explicitly** (via positional encodings) into the input features.

### 4. General Query-Key-Value (Q, K, V) Attention Layer

Abstracting attention away from RNNs yields the general **Query-Key-Value ($Q, K, V $)** formulation (often explained via a database/information-retrieval analogy):

- **Query ($Q $):** *"What I am looking for"* (for example, a vector representing the current step or question, projected via $Q = X_q W_Q$).
- **Key ($K $):** *"What defines / indexes the content"* of each available input item (projected via $K = X_{\text{in}} W_K$). Used to compute compatibility/alignment scores with the Query.
- **Value ($V $):** *"The actual content to retrieve"* from each input item once selected (projected via $V = X_{\text{in}} W_V$). Weighted and summed using the attention weights to produce the output.

Given queries $Q \in \mathbb{R}^{N_q \times d_k}$, keys $K \in \mathbb{R}^{N_k \times d_k}$, and values $V \in \mathbb{R}^{N_k \times d_v}$:

1. **Similarity / Alignment Matrix:** $E = \frac{Q K^T}{\sqrt{d_k}} \in \mathbb{R}^{N_q \times N_k}$
2. **Attention Weights (row-wise softmax over keys):** $A = \text{softmax}(E) \in \mathbb{R}^{N_q \times N_k}$
3. **Output Vectors:** $Y = A V \in \mathbb{R}^{N_q \times d_v}$

### 5. Cross-Attention vs. Self-Attention

- **General (Cross) Attention:** The query vectors $Q$ come from one sequence or source (for example, the decoder states $X_q$), while the keys $K$ and values $V$ are computed from a separate set of input vectors $X_{\text{in}}$ (for example, the encoder outputs or image regions in image captioning).
- **Self-Attention:** A special case of the general attention layer where **the queries $Q$, keys $K$, and values $V$ are all computed from the exact same set of input vectors $X$**:

$$Q = X W_Q, \quad K = X W_K, \quad V = X W_V$$

  Self-attention allows every token in a single sequence $X$ to attend to and contextualize itself using all other tokens in the same sequence.

### ELI5

- **The Bottleneck Problem:** Imagine reading a 100-word paragraph in French, closing the book, writing only **one single sticky note** ($c = h_T $), and handing that sticky note to a translator (the decoder) to write the entire 100-word English paragraph. By the time you finish reading word 100, your sticky note has forgotten words 1 through 50.
- **Attention:** Instead of throwing away the French book and passing one sticky note, you let the translator keep the entire French sentence open on the desk ($h_1, \dots, h_T $). Before translating each English word $t$, the translator shines a spotlight (**attention weights $a_{t,i}$**) on the 1 or 2 French words that match what they are writing right now, creating a custom summary ($c_t $) for that exact word.
- **Query, Key, Value:** Think of searching YouTube. Your search bar text is the **Query ($Q $)** (*"what I want"*). Each video's title and tags are the **Key ($K $)** (*"how we score a match"*). The actual video stream you watch is the **Value ($V $)** (*"the content returned based on the match score"*).

---

## Worked Examples

### Example 1: Computing Alignment Scores, Attention Weights, and Context Vector

**Given:**

An encoder produces $T = 3$ hidden states of dimension $d_h = 2$:

$$h_1 = \begin{bmatrix}
1.0 \\
0.0
\end{bmatrix}, \quad h_2 = \begin{bmatrix}
0.0 \\
2.0
\end{bmatrix}, \quad h_3 = \begin{bmatrix}
3.0 \\
1.0
\end{bmatrix}$$

At decoder step $t = 1$, suppose the alignment scoring function $e_{1,i} = f_{\text{att}}(s_0, h_i)$ produces raw alignment scores:

$$e_{1,1} = 1.0, \quad e_{1,2} = 2.0, \quad e_{1,3} = 0.0$$

**Step 1: Normalize alignment scores via Softmax to get attention weights $a_{1,i}$**

$$\exp(e_{1,1}) = e^1 \approx 2.718, \quad \exp(e_{1,2}) = e^2 \approx 7.389, \quad \exp(e_{1,3}) = e^0 = 1.000$$

$$\sum_{j=1}^3 \exp(e_{1,j}) \approx 2.718 + 7.389 + 1.000 = 11.107$$

$$a_{1,1} = \frac{2.718}{11.107} \approx 0.245, \quad a_{1,2} = \frac{7.389}{11.107} \approx 0.665, \quad a_{1,3} = \frac{1.000}{11.107} \approx 0.090$$

*(Check: $0.245 + 0.665 + 0.090 = 1.000$.)*

**Step 2: Compute weighted context vector $c_1 = \sum_{i=1}^3 a_{1,i} h_i$**

$$\begin{aligned}
c_1 &= 0.245 \begin{bmatrix}
1.0 \\
0.0
\end{bmatrix} + 0.665 \begin{bmatrix}
0.0 \\
2.0
\end{bmatrix} + 0.090 \begin{bmatrix}
3.0 \\
1.0
\end{bmatrix} \\
&= \begin{bmatrix}
0.245 \\
0.000
\end{bmatrix} + \begin{bmatrix}
0.000 \\
1.330
\end{bmatrix} + \begin{bmatrix}
0.270 \\
0.090
\end{bmatrix} = \begin{bmatrix}
0.515 \\
1.420
\end{bmatrix}
\end{aligned}$$

---

### Example 2: Verifying Permutation Invariance of Attention

**Task:** Swap encoder states $h_1$ and $h_2$ in Example 1 so the input sequence order is $(h'_1, h'_2, h'_3) = (h_2, h_1, h_3)$, and recompute $c'_1$.

- Because the scoring function $f_{\text{att}}(s_0, h'_i)$ depends only on the vector $h'_i$ (and not its index $i$), the new scores are $(e'_{1,1}, e'_{1,2}, e'_{1,3}) = (2.0, 1.0, 0.0)$.
- The new softmax weights are $(a'_{1,1}, a'_{1,2}, a'_{1,3}) = (0.665, 0.245, 0.090)$.
- The new context vector is:

$$c'_1 = 0.665 h_2 + 0.245 h_1 + 0.090 h_3 = \begin{bmatrix}
0.515 \\
1.420
\end{bmatrix} = c_1$$

Because $c'_1 = c_1$, the attention operation is **permutation invariant** (insensitive to input ordering unless positional information is added).

---

## Practice Questions

**Q1.** What is the "bottleneck problem" in a standard sequence-to-sequence (encoder-decoder) RNN without attention, and what additional computational limitation of RNNs motivates attention-based architectures?

> **Answer:**
> The **bottleneck problem** is that a standard encoder-decoder RNN must compress the entire variable-length input sequence into a **single fixed-size context vector $c = h_T$**, causing severe information loss on long sequences where early tokens are forgotten. Additionally, RNNs factor computation **sequentially** across time steps ($h_t$ depends on $h_{t-1}$), which **prevents parallelization** across sequence positions during training and limits batching on long sequences due to memory constraints.

**Q2.** How does Bahdanau et al.'s attention mechanism modify the standard seq2seq decoder to eliminate the fixed-vector bottleneck?

> **Answer:**
> Instead of passing a single static context vector $c = h_T$ to every decoder step, Bahdanau attention computes a **different, dynamic context vector $c_t$ at each decoder time step $t$** as a weighted sum of *all* encoder hidden states ($c_t = \sum_{i=1}^T a_{t,i} h_i $). At each step $t$, the decoder can directly attend to whichever parts of the input sequence are most relevant to predicting token $y_t$.

**Q3.** Explain the mathematical pipeline connecting **alignment scores ($e_{t,i} $)**, **attention weights ($a_{t,i} $)**, and the **context vector ($c_t $)**.

> **Answer:**
>
> 1. **Alignment scores ($e_{t,i} = f_{\text{att}}(s_{t-1}, h_i) $):** Unnormalized scalar compatibility scores measuring how well encoder state $h_i$ matches decoder state $s_{t-1}$.
> 2. **Attention weights ($a_{t,i} = \text{softmax}_i(e_{t,i}) $):** Obtained by applying softmax over $i = 1, \dots, T$ so that all weights lie in $(0, 1)$ and sum to $1$, forming a valid probability distribution over source positions.
> 3. **Context vector ($c_t = \sum_{i=1}^T a_{t,i} h_i $):** The weighted combination of the encoder hidden states weighted by $a_{t,i}$.

**Q4.** What does it mean that the attention operation is **permutation invariant**, and what architectural consequence does this have when recurrence is removed?

> **Answer:**
> Permutation invariance means that the attention operation does not inherently care about the sequential ordering of its input feature vectors: shuffling the order of the inputs merely shuffles their alignment scores and weights in the same way, producing the exact same weighted sum (or an identically permuted set of outputs). Consequently, when recurrence is removed (as in a Transformer), **explicit positional encodings** must be added to the input embeddings so the model can distinguish token order.

**Q5.** State the conceptual roles of **Query ($Q $)**, **Key ($K $)**, and **Value ($V $)** in the general attention layer, and explain how **self-attention** is defined as a special case.

> **Answer:**
>
> - **Query ($Q $):** Represents *"what I am looking for"* (the active request vector).
> - **Key ($K $):** Represents *"what defines/labels the content"* of each input element, compared against the Query (via dot product) to compute alignment scores.
> - **Value ($V $):** Represents *"the actual content"* of each input element that gets weighted by the attention probabilities and summed to form the output.
>
> **Self-attention** is the special case where the query vectors $Q$, key vectors $K$, and value vectors $V$ are all projected from the **exact same set of input vectors $X$** ($Q = X W_Q, K = X W_K, V = X W_V $), allowing a single sequence to attend over itself.

---

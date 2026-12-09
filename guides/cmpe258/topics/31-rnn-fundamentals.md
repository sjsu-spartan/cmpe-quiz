# RNN Fundamentals (Motivation, Hidden State, Unrolling, Computational Graphs)

> **Final exam weight:** Module 1, Pre-Midterm Deep Learning Foundations: **25% of the exam** (pre-midterm), the instructor's figure. Topic: Sequence models and the Transformer, about **8.3% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M1 | phase=pre | topic="Sequence models and the Transformer" | weight=25.0% -->

## Overview

Standard feedforward neural networks (MLPs) and convolutional neural networks (CNNs) assume that inputs are **independent** and of **fixed spatial or feature size**. That assumption breaks down for sequential domains such as natural language, speech/audio, financial time series, and video, where input length varies and the meaning of an element at step $t$ depends on earlier elements in the sequence.

**Recurrent Neural Networks (RNNs)** introduce an internal **hidden state** $h_t$ that acts as a recurrent memory across time steps. By applying the exact same transition function $f_W$ with **shared parameters** at every time step $t = 1, \dots, T$, an RNN can process variable-length sequences and map between flexible input-output sequence topologies (one-to-many, many-to-one, synchronized many-to-many, and encoder-decoder sequence-to-sequence).

---

## Key Concepts

### 1. Why Sequence Models Are Needed

- **Limitations of MLPs and CNNs:**
  1. Fixed input/output dimensions decided at architecture design time.
  2. No built-in state or temporal memory across separate inputs.
  3. No parameter sharing across arbitrary temporal positions in a variable-length stream.
- **Core Idea of an RNN:** Maintain an internal state vector $h_t \in \mathbb{R}^{d_h}$ that summarizes the sequence history up to time step $t$ and gets updated at each step using both the previous hidden state $h_{t-1}$ and the current input $x_t \in \mathbb{R}^{d_x}$.

### 2. The Vanilla RNN Recurrence Relation

At each time step $t$, a basic (Elman) RNN computes:

$$\begin{aligned}
h_t &= f_W(h_{t-1}, x_t) = \tanh\!\left(W_{hh} h_{t-1} + W_{xh} x_t + b_h\right) \\
\hat{y}_t &= W_{hy} h_t + b_y
\end{aligned}$$

In classification or language modeling tasks, $\hat{y}_t$ represents raw output logits at step $t$, followed by $p_t = \text{softmax}(\hat{y}_t)$.

- **Parameter Sharing Across Time:** The exact same weight matrices ($W_{hh} \in \mathbb{R}^{d_h \times d_h}$, $W_{xh} \in \mathbb{R}^{d_h \times d_x}$, $W_{hy} \in \mathbb{R}^{d_y \times d_h}$) and biases ($b_h, b_y $) are reused at **every time step**. This keeps the total parameter count independent of sequence length $T$ and allows the network to generalize temporal patterns across positions.

### 3. Why tanh Is Preferred Over Sigmoid or ReLU in Vanilla RNNs

The choice of activation function inside the recurrent loop $h_t = \phi(W_{hh} h_{t-1} + W_{xh} x_t + b_h)$ is critical because $\phi$ is applied repeatedly over $T$ time steps:

| Activation | Output Range | Zero-Centered? | Max Derivative | Behavior in Recurrent Loop |
| :--- | :--- | :--- | :--- | :--- |
| **$\tanh(z)$** | $(-1, 1)$ | **Yes** | $1.0$ (at $z = 0$) | **Preferred for vanilla RNNs:** Bounded output prevents hidden-state explosion, and zero-centered range avoids systematic positive drift. (Still saturates at extremes, contributing to vanishing gradients over long horizons.) |
| **Sigmoid $\sigma(z)$** | $(0, 1)$ | No (strictly positive) | $0.25$ (at $z = 0$) | **Poor choice:** Always-positive outputs cause $h_t$ to drift positively, and its maximum derivative of $0.25$ causes gradients to vanish $4\times$ faster per step than $\tanh$ near zero. |
| **ReLU $\max(0, z)$** | $[0, \infty)$ | No | $1.0$ (for $z > 0$) | **Risky in recurrent loop:** Unbounded positive output range means repeated multiplication by $W_{hh}$ can cause $h_t$ activations and gradients to **explode** over many time steps. |

### 4. Unrolling an RNN into a Directed Acyclic Graph (DAG)

A recurrent loop $h_t \leftarrow f_W(h_{t-1}, x_t)$ looks cyclic when drawn compactly. **Unrolling** the RNN across time steps $t = 1, 2, \dots, T$ expands the loop into a **Directed Acyclic Graph (DAG)**:

- Because the unrolled graph has no cycles, standard **backpropagation** can be applied across time steps (Backpropagation Through Time, BPTT).
- **Tradeoff:** While parameter count stays fixed regardless of $T$, the size of the unrolled computational graph (and the memory needed to store intermediate activations $h_1, \dots, h_T$ for the backward pass) grows linearly with sequence length $T$.

### 5. RNN Computational Graph Topologies

| Pattern | Diagram / Structure | Representative Applications |
| :--- | :--- | :--- |
| **One-to-One** | Fixed input $x \to$ fixed output $y$ (no recurrence) | Standard image classification (MLP / CNN) |
| **One-to-Many** | Single input vector $x \to$ sequence of outputs $(y_1, \dots, y_T)$ | **Image captioning** (image feature vector $\to$ sequence of words) |
| **Many-to-One** | Sequence of inputs $(x_1, \dots, x_T) \to$ single output $y$ at final step | **Sequence classification**, sentiment analysis, document categorization |
| **Many-to-Many (Synchronized)** | Input $(x_1, \dots, x_T) \to$ aligned output $(y_1, \dots, y_T)$ at every step | **Character/word-level language modeling**, Part-of-Speech (POS) tagging, Named Entity Recognition (NER), video frame labeling |
| **Many-to-Many (Encoder-Decoder / Delayed)** | Input sequence $(x_1, \dots, x_T)$ encoded into context $\to$ variable-length output $(y_1, \dots, y_{T'})$ | **Machine translation** (Sutskever et al., 2014 seq2seq), text summarization |

### 6. Embedding Layers vs. One-Hot Input Vectors

In language models (such as predicting the next character in `"hello"` from vocabulary `['h', 'e', 'l', 'o']`), each token can be represented as a one-hot vector $x_t \in \{0, 1\}^V$:

- Multiplying a weight matrix $W_{xh}$ by a one-hot vector simply **extracts a single column** of $W_{xh}$.
- For large vocabularies ($V = 50,000 $), practitioners insert a separate learnable **Embedding Layer** ($E \in \mathbb{R}^{d_e \times V}$ with $d_e \ll V$) between the one-hot input and the recurrent hidden layer to map sparse discrete tokens into a lower-dimensional, dense, continuous semantic space.

### 7. Sequence-to-Sequence (Sutskever et al., 2014) Encoder-Decoder

For tasks where input length $T$ and output length $T'$ differ (for example, translating English to French):

1. **Encoder RNN:** Processes the input sequence $x_1, \dots, x_T$. Its final hidden state $h_T$ summarizes the entire input sequence and is used to initialize the decoder's initial state $s_0$ and/or provide a context vector $c$ (often $c = h_T$).
2. **Decoder RNN:** Generates the output sequence $y_1, y_2, \dots, y_{T'}$ one token at a time, conditioned on its previous state $s_{t-1}$, the previously generated token $y_{t-1}$, and the context vector $c$.

### ELI5

Imagine reading a mystery novel one word at a time:

- A **feedforward network (MLP)** has amnesia: every time you show it a word, it forgets every word that came before.
- An **RNN** carries a small scratchpad called the **hidden state ($h_t $)**. At each word ($x_t $), it looks at both the new word and its scratchpad from a moment ago ($h_{t-1} $), updates the scratchpad using the exact same rulebook ($W_{hh}, W_{xh} $), and optionally makes a prediction ($y_t $).
- **Unrolling** means laying out snapshots of that scratchpad from page 1 to page 100 in a straight line so you can trace back where a clue came from.

---

## Worked Examples

### Example 1: One-Step Character-Level RNN Forward Trace (`"hello"`)

**Given:**

- Vocabulary: `['h', 'e', 'l', 'o']` ($V = 4$, one-hot encoded: `'h'` $= [1, 0, 0, 0]^T$)
- Hidden dimension $d_h = 2$, initialized at $h_0 = [0, 0]^T$
- Input at $t = 1$: $x_1 = [1, 0, 0, 0]^T$ (`'h'`), target next character: `'e'` ($[0, 1, 0, 0]^T $)
- Zero biases ($b_h = 0, b_y = 0 $) and weight matrices:

$$W_{xh} = \begin{bmatrix}
0.5 & -0.2 & 0.1 & 0.3 \\
-0.4 & 0.6 & 0.2 & -0.1
\end{bmatrix}, \quad W_{hh} = \begin{bmatrix}
0.1 & 0.2 \\
-0.3 & 0.4
\end{bmatrix}, \quad W_{hy} = \begin{bmatrix}
0.2 & -0.1 \\
1.0 & -0.5 \\
0.4 & 0.3 \\
-0.2 & 0.8
\end{bmatrix}$$

**Step 1: Compute $W_{xh} x_1$ (extracts first column of $W_{xh}$)**

$$W_{xh} x_1 = \begin{bmatrix}
0.5 \\
-0.4
\end{bmatrix}$$

**Step 2: Compute hidden state $h_1 = \tanh(W_{hh} h_0 + W_{xh} x_1 + b_h)$**

Since $h_0 = [0, 0]^T$, $W_{hh} h_0 = [0, 0]^T$:

$$h_1 = \tanh\!\left(\begin{bmatrix}
0.5 \\
-0.4
\end{bmatrix}\right) \approx \begin{bmatrix}
0.4621 \\
-0.3799
\end{bmatrix}$$

**Step 3: Compute output logits $\hat{y}_1 = W_{hy} h_1$**

$$\hat{y}_1 = \begin{bmatrix}
0.2(0.4621) - 0.1(-0.3799) \\
1.0(0.4621) - 0.5(-0.3799) \\
0.4(0.4621) + 0.3(-0.3799) \\
-0.2(0.4621) + 0.8(-0.3799)
\end{bmatrix} = \begin{bmatrix}
0.1304 \\
0.6521 \\
0.0709 \\
-0.3963
\end{bmatrix}$$

Here, the highest logit is index 1 (`0.6521`), corresponding to the target character `'e'`. Applying softmax converts $\hat{y}_1$ into next-character probabilities.

---

### Example 2: Counting Parameters in a Vanilla RNN vs. Sequence Length

**Given:**

- Input feature size $d_x = 100$, hidden state size $d_h = 256$, output size $d_y = 10$.
- Compare the total number of trainable parameters when processing a sequence of length $T = 10$ versus $T = 500$.

**Calculation:**

- $W_{xh} \in \mathbb{R}^{256 \times 100} \implies 25,600$ parameters
- $W_{hh} \in \mathbb{R}^{256 \times 256} \implies 65,536$ parameters
- $b_h \in \mathbb{R}^{256} \implies 256$ parameters
- $W_{hy} \in \mathbb{R}^{10 \times 256} \implies 2,560$ parameters
- $b_y \in \mathbb{R}^{10} \implies 10$ parameters
- **Total parameters:** $25,600 + 65,536 + 256 + 2,560 + 10 = 93,962$.

Because parameters are **shared across all time steps**, the model has the **exact same $93,962$ parameters** whether $T = 10$ or $T = 500$.

---

## Practice Questions

**Q1.** What core assumption of standard feedforward networks (MLPs) and CNNs motivates the design of Recurrent Neural Networks (RNNs)?

> **Answer:**
> Standard feedforward networks and CNNs assume that inputs and outputs are **independent** of one another and have a **fixed size**. This assumption fails for sequential data such as natural language, audio, and time series, where sequences have variable lengths and temporal dependencies across steps.

**Q2.** Write the mathematical equations for a vanilla RNN's hidden-state update and output projection, and explain how parameter sharing works across time steps.

> **Answer:**
> At time step $t$:
>
> $$h_t = \tanh(W_{hh} h_{t-1} + W_{xh} x_t + b_h), \quad \hat{y}_t = W_{hy} h_t + b_y$$
>
> Parameter sharing means the exact same transition function $f_W$ and the exact same weight matrices ($W_{hh}, W_{xh}, W_{hy} $) and biases ($b_h, b_y $) are reused at every time step $t = 1, \dots, T$. This allows the RNN to process sequences of arbitrary length without adding new parameters per step.

**Q3.** Why is $\tanh$ traditionally preferred over Sigmoid and ReLU as the activation function inside a vanilla RNN's hidden-state update?

> **Answer:**
>
> - **$\tanh$** is **zero-centered** and **bounded in $(-1, 1)$**, preventing hidden states from drifting systematically in one sign or growing without bound across time steps.
> - **Sigmoid** outputs values strictly in $(0, 1)$ (not zero-centered, causing positive drift in $h_t$) and has a maximum derivative of only $0.25$, causing gradients to vanish rapidly.
> - **ReLU** is unbounded for positive inputs ($[0, \infty $), so repeated multiplication by $W_{hh}$ across many time steps can cause the hidden state values and gradients to **explode**.

**Q4.** What does "unrolling" an RNN produce, and how do the five computational graph patterns (one-to-one, one-to-many, many-to-one, synchronized many-to-many, and encoder-decoder many-to-many) map to real applications?

> **Answer:**
> Unrolling an RNN across time steps expands the recurrent loop into a **Directed Acyclic Graph (DAG)** whose size depends on the input sequence length $T$, allowing standard backpropagation to compute gradients across time.
>
> - **One-to-One:** Standard non-recurrent classification (for example, image classification).
> - **One-to-Many:** Single input vector $\to$ output sequence (for example, **image captioning**).
> - **Many-to-One:** Input sequence $\to$ single output vector (for example, **sentiment analysis / sequence classification**).
> - **Many-to-Many (Synchronized):** Output generated at every input step (for example, **language modeling, POS tagging, video frame classification**).
> - **Many-to-Many (Encoder-Decoder):** Input sequence encoded first, then decoded into a different-length output sequence (for example, **machine translation**).

**Q5.** Why do practitioners insert a learnable embedding layer between one-hot inputs and the RNN hidden state, and how does the Sutskever et al. sequence-to-sequence architecture pass information from the encoder to the decoder?

> **Answer:**
> Multiplying a weight matrix by a one-hot vector simply extracts a single column from that matrix; inserting a separate **embedding layer** projects high-dimensional sparse one-hot tokens into a lower-dimensional, dense, continuous representation before the recurrent layer. In the Sutskever et al. sequence-to-sequence (encoder-decoder) architecture, the encoder processes the entire input sequence and uses its **final hidden state $h_T$** to initialize the decoder's initial hidden state $s_0$ and/or provide a context vector $c$ (often $c = h_T$), from which the decoder generates the target sequence one token at a time.

---

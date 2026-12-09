# LSTM (Gates, Cell State, Gradient Flow)

> **Final exam weight:** Module 1, Pre-Midterm Deep Learning Foundations: **25% of the exam** (pre-midterm), the instructor's figure. Topic: Sequence models and the Transformer, about **8.3% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M1 | phase=pre | topic="Sequence models and the Transformer" | weight=25.0% -->

## Overview

While vanilla Recurrent Neural Networks can theoretically represent arbitrary sequential dependencies, in practice they fail to learn long-range dependencies because of the **vanishing gradient problem** during Backpropagation Through Time (BPTT). Every time step forces the hidden state through a multiplicative weight matrix $W_{hh}$ and a squashing $\tanh$ activation, causing gradients to decay exponentially over long horizons.

**Long Short-Term Memory (LSTM)** networks (Hochreiter & Schmidhuber, 1997) solve this bottleneck by introducing a separate internal memory vector called the **cell state** ($C_t $), which acts as an **additive superhighway for information**. Instead of overwriting the state via matrix multiplication at every step, an LSTM regulates reading, writing, and erasing along the cell state highway using three learnable sigmoid gates (**forget gate**, **input gate**, and **output gate**) plus a $\tanh$ **candidate cell**.

---

## Key Concepts

### 1. The Core Innovation: Cell State vs. Hidden State

An LSTM maintains **two** state vectors at every time step $t$ (both of shape $[d_h]$):

1. **Cell State $C_t$ (Long-Term Memory):** Runs straight down the entire chain of time steps with only minor element-wise linear interactions (scaling by the forget gate and element-wise addition of new input-gated content). This allows information and gradients to flow across dozens or hundreds of steps largely unchanged.
2. **Hidden State $h_t$ (Working / Exposed Memory):** A filtered, $\tanh$-squashed view of the cell state exposed to the output layer at step $t$ and passed into the gate computations at step $t + 1$.

### 2. The Six LSTM Equations

At time step $t$, given previous hidden state $h_{t-1} \in \mathbb{R}^{d_h}$, previous cell state $C_{t-1} \in \mathbb{R}^{d_h}$, and current input $x_t \in \mathbb{R}^{d_x}$, we first concatenate $[h_{t-1}, x_t] \in \mathbb{R}^{d_h + d_x}$. All four linear projections operate on this exact same concatenation:

$$\begin{aligned}
f_t &= \sigma\!\left(W_f \cdot [h_{t-1}, x_t] + b_f\right) && \text{1. Forget Gate (range } [0, 1]\text{): what to keep vs. erase from } C_{t-1} \\
i_t &= \sigma\!\left(W_i \cdot [h_{t-1}, x_t] + b_i\right) && \text{2. Input Gate (range } [0, 1]\text{): which entries of } C_t \text{ to update} \\
\tilde{C}_t &= \tanh\!\left(W_C \cdot [h_{t-1}, x_t] + b_C\right) && \text{3. Candidate Cell (range } [-1, 1]\text{): new content proposed to write} \\
C_t &= f_t \odot C_{t-1} + i_t \odot \tilde{C}_t && \text{4. Cell State Update (ADDITIVE: not-forgotten + inserted)} \\
o_t &= \sigma\!\left(W_o \cdot [h_{t-1}, x_t] + b_o\right) && \text{5. Output Gate (range } [0, 1]\text{): what part of cell state to reveal} \\
h_t &= o_t \odot \tanh(C_t) && \text{6. Hidden State Output (range } [-1, 1]\text{)}
\end{aligned}$$

Where:

- $\sigma(z) = \frac{1}{1 + e^{-z}} \in (0, 1)$ is the element-wise sigmoid activation (used for all three **gates** $f_t, i_t, o_t$ because gates act as soft switches between $0 =$ closed and $1 =$ open).
- $\tanh(z) \in (-1, 1)$ is the element-wise hyperbolic tangent (used for **content** $\tilde{C}_t$ and squashing $C_t$ when producing $h_t$).
- $\odot$ denotes element-wise (Hadamard) multiplication.
- Each weight matrix $W_f, W_i, W_C, W_o$ has shape $[d_h, d_h + d_x]$ and each bias $b_f, b_i, b_C, b_o$ has shape $[d_h]$. Thus, an LSTM layer has **$4\times$ as many parameters** as a vanilla RNN of the same hidden size.

### 3. Gradient Flow on the Cell State Highway (Analogy to ResNet)

Why does the cell state update $C_t = f_t \odot C_{t-1} + i_t \odot \tilde{C}_t$ mitigate vanishing gradients?

- **Additive Interaction (ResNet Analogy):** Just as ResNet's residual skip connection $y = F(x) + x$ allows gradients to flow backward through an addition operator without decaying through multiplicative weight layers, the LSTM cell state updates **additively** ($f_t \odot C_{t-1} + i_t \odot \tilde{C}_t $).
- **Cell-State Backward Gradient:** Along the uninterrupted cell-state highway, the partial derivative of $C_t$ with respect to $C_{t-1}$ is governed by the element-wise forget gate $f_t$:

$$\frac{\partial C_t}{\partial C_{t-1}} = f_t \quad (\text{plus indirect paths through } h_{t-1})$$

Neither $W_{hh}$ matrix multiplication nor $\tanh'(\cdot)$ squashing interrupts the direct $C_{t-1} \to C_t$ path. When the network sets $f_t \approx 1$ for an important feature (often encouraged at initialization by setting the forget-gate bias $b_f = +1$), gradients flow backward across many time steps without vanishing.

### 4. Important Subtleties and Failure Modes

1. **Does LSTM mathematically guarantee zero vanishing or exploding gradients?**
   - **No.** An LSTM does not guarantee the absence of vanishing or exploding gradients; rather, it provides an easier path for learning long-distance dependencies. If $f_t < 1$ consistently over many steps, $f_t^T$ still decays toward $0$; and gradients flowing through the recurrent $h_{t-1}$ gate connections can still explode (so gradient clipping is still used with LSTMs).
2. **What happens if the forget gate is permanently fixed to $f_t = 1$?**
   - **Benefit:** Gradient flow along $C_t$ becomes unbroken ($\prod f_t = 1 $), so gradients along the cell highway never vanish.
   - **New Problem:** Because nothing is ever erased from $C_t = C_{t-1} + i_t \odot \tilde{C}_t$, the cell state **grows unbounded** over long sequences, causing exploding cell states, saturation of $\tanh(C_t)$ in $h_t = o_t \odot \tanh(C_t)$, unstable dynamics, and "memory clutter" where outdated history prevents the model from adapting to new input patterns.

### 5. Bi-Directional LSTM (Bi-LSTM) and Sequence Application Patterns

- **Bi-Directional LSTM (Bi-LSTM):** Runs two separate LSTMs over the input sequence: a **forward LSTM** reading $x_1 \to x_T$ to produce $\overrightarrow{h}_t$, and a **backward LSTM** reading $x_T \to x_1$ to produce $\overleftarrow{h}_t$. At each time step $t$, their hidden states are **concatenated**:

$$h_t = \left[\overrightarrow{h}_t \,;\, \overleftarrow{h}_t\right] \in \mathbb{R}^{2 d_h}$$

  This gives the output representation at step $t$ access to both **past and future context** (ideal for offline tasks like NER, POS tagging, or encoding a full source sentence, though unsuitable for causal real-time generation where future tokens are unknown).
- **Sequence Labeling vs. Sequence Classification:**
  - **Sequence Labeling:** Maps each hidden state $h_t$ at every time step $t = 1, \dots, n$ to a corresponding output $O_t$ (for example, POS tagging, NER).
  - **Sequence Classification:** Maps **only the final hidden state $h_n$** (after reading all $n$ tokens) to a single output $O$ (for example, text sentiment classification).

### ELI5

A vanilla RNN is like trying to remember a shopping list by repeating the entire list out loud every second and rewriting every word from scratch: after 50 seconds, your voice gets tired and the early items get garbled (**vanishing gradient**).

An **LSTM** adds a conveyor belt running straight through the room called the **Cell State ($C_t $)**:

- At each station $t$, an **Eraser Gate (Forget Gate $f_t$)** looks at the belt and decides which old items to wipe off ($0 $) and which to leave untouched ($1 $).
- A **Writer Gate (Input Gate $i_t$)** and a **Draft Pad (Candidate $\tilde{C}_t$)** decide what new items to place onto the belt (**addition**, not rewriting the whole belt).
- Finally, a **Camera Filter (Output Gate $o_t$)** takes a snapshot of only the items on the belt needed right now to hand to the next station as the **Hidden State ($h_t $)**. Because items sitting untouched on the conveyor belt ($f_t \approx 1 $) glide straight across the room, clues from step 1 arrive at step 100 intact.

---

## Worked Examples

### Example 1: One-Step Numerical LSTM Forward Trace

**Given:**

- Previous hidden state $h_0 = [0.2]$, previous cell state $C_0 = [0.1]$ ($d_h = 1 $)
- Current input $x_1 = [0.8]$ ($d_x = 1 $)
- Weight matrices (all shape $[1, 2]$): $W_f = W_i = W_C = W_o = [0.4, 0.3]$
- Biases: $b_f = b_i = b_C = b_o = 0$

**Step 1: Concatenate $[h_0, x_1]$**

$$[h_0, x_1] = \begin{bmatrix}
0.2 \\
0.8
\end{bmatrix} \quad (\text{shape } [2, 1])$$

**Step 2: Compute linear pre-activation $z = W \cdot [h_0, x_1] + b$**

Since all four weight matrices and biases are identical in this example:

$$z = 0.4(0.2) + 0.3(0.8) + 0 = 0.08 + 0.24 = 0.32$$

**Step 3: Evaluate Gates and Candidate ($\sigma(0.32) \approx 0.5794$, $\tanh(0.32) \approx 0.3095$)**

- **Forget gate:** $f_1 = \sigma(0.32) \approx 0.5794$
- **Input gate:** $i_1 = \sigma(0.32) \approx 0.5794$
- **Candidate cell:** $\tilde{C}_1 = \tanh(0.32) \approx 0.3095$
- **Output gate:** $o_1 = \sigma(0.32) \approx 0.5794$

**Step 4: Compute Additive Cell State Update $C_1$**

$$\begin{aligned}
C_1 &= f_1 \odot C_0 + i_1 \odot \tilde{C}_1 \\
&= (0.5794)(0.1) + (0.5794)(0.3095) \\
&= 0.05794 + 0.17932 = 0.2373
\end{aligned}$$

**Step 5: Compute Hidden State Output $h_1$**

$$\begin{aligned}
h_1 &= o_1 \odot \tanh(C_1) \\
&= 0.5794 \times \tanh(0.2373) \\
&\approx 0.5794 \times 0.2330 \approx 0.1350
\end{aligned}$$

---

### Example 2: Parameter Count of an LSTM Layer vs. Vanilla RNN Layer

**Given:**

Input dimension $d_x = 64$, hidden dimension $d_h = 128$. Compare the total number of trainable parameters in the recurrent layer for a vanilla RNN versus an LSTM.

**Step 1: Vanilla RNN**

Single projection $[h_{t-1}, x_t] \in \mathbb{R}^{128 + 64} = \mathbb{R}^{192} \to \mathbb{R}^{128}$:

$$\text{Params}_{\text{RNN}} = 128 \times (128 + 64) + 128 = 128 \times 192 + 128 = 24,576 + 128 = 24,704$$

**Step 2: LSTM**

Four parallel projections ($W_f, W_i, W_C, W_o$ and $b_f, b_i, b_C, b_o$), each mapping $\mathbb{R}^{192} \to \mathbb{R}^{128}$:

$$\text{Params}_{\text{LSTM}} = 4 \times \left[128 \times (128 + 64) + 128\right] = 4 \times 24,704 = 98,816$$

---

### Example 3: Two-Dimensional LSTM Forward Pass and Two-Step Unrolled Trace

**Part A: 2D Hidden State ($d_h = 2, d_x = 1 $)**

Given $h_{\text{prev}} = [0.1, -0.2]^T$, $C_{\text{prev}} = [0.3, -0.1]^T$, $x = [0.5]$, all $b = [0, 0]^T$, and shared weight matrix:

$$W = \begin{bmatrix}
0.2 & 0.1 & 0.3 \\
-0.1 & 0.2 & 0.1
\end{bmatrix}$$

- Concatenated input: $[h_{\text{prev}}, x] = [0.1, -0.2, 0.5]^T$ (shape $[3, 1]$).
- Pre-activation for all gates:

$$z = \begin{bmatrix}
0.2(0.1) + 0.1(-0.2) + 0.3(0.5) \\
-0.1(0.1) + 0.2(-0.2) + 0.1(0.5)
\end{bmatrix} = \begin{bmatrix}
0.15 \\
0.0
\end{bmatrix}$$

- Gates and Candidate:

$$f = i = o = \sigma([0.15, 0.0]^T) \approx [0.54, 0.50]^T, \qquad \tilde{C} = \tanh([0.15, 0.0]^T) \approx [0.15, 0.0]^T$$

- Additive Cell State Update:

$$C_{\text{new}} = [0.54, 0.50]^T \odot [0.3, -0.1]^T + [0.54, 0.50]^T \odot [0.15, 0.0]^T = [0.162, -0.05]^T + [0.081, 0.0]^T = [0.243, -0.05]^T$$

- Hidden State Output:

$$h_{\text{new}} = o \odot \tanh(C_{\text{new}}) \approx [0.54, 0.50]^T \odot [0.238, -0.05]^T \approx [0.129, -0.025]^T$$

**Part B: Two-Step Unrolled Trace ($t = 1 \to t = 2 $)**

Starting from $h_0 = [0], C_0 = [0]$ with $x_1 = [1.0], x_2 = [0.5]$ and $W_f = W_i = W_C = W_o = [0.5, 0.5], b = 0$:

- **Step 1 ($t = 1 $):** $[h_0, x_1] = [0, 1.0]^T \implies z_1 = 0.5 \implies f_1 = i_1 = o_1 = \sigma(0.5) \approx 0.62, \; \tilde{C}_1 = \tanh(0.5) \approx 0.46$.
  Then $C_1 = 0.62(0) + 0.62(0.46) \approx 0.285$, and $h_1 = 0.62 \tanh(0.285) \approx 0.62(0.28) \approx 0.174$.
- **Step 2 ($t = 2 $):** Feed $h_1 = 0.174$ and $C_1 = 0.285$ into step 2: $[h_1, x_2] = [0.174, 0.5]^T \implies z_2 = 0.5(0.174) + 0.5(0.5) \approx 0.337 \implies f_2 = i_2 = o_2 = \sigma(0.337) \approx 0.583, \; \tilde{C}_2 = \tanh(0.337) \approx 0.325$.
  Then $C_2 = 0.583(0.285) + 0.583(0.325) \approx 0.166 + 0.189 = 0.355$, and $h_2 = 0.583 \tanh(0.355) \approx 0.199$.

---

## Practice Questions

**Q1.** Write all 6 mathematical equations of an LSTM cell and state the activation function and output range used for each equation.

> **Answer:**
> Given concatenated input $[h_{t-1}, x_t]$:
>
> 1. **Forget gate:** $f_t = \sigma(W_f [h_{t-1}, x_t] + b_f)$, sigmoid $\sigma$, range $(0, 1)$.
> 2. **Input gate:** $i_t = \sigma(W_i [h_{t-1}, x_t] + b_i)$, sigmoid $\sigma$, range $(0, 1)$.
> 3. **Candidate cell:** $\tilde{C}_t = \tanh(W_C [h_{t-1}, x_t] + b_C)$, $\tanh$, range $(-1, 1)$.
> 4. **Cell state update:** $C_t = f_t \odot C_{t-1} + i_t \odot \tilde{C}_t$, element-wise linear combination, unbounded in principle (bounded per step by gates).
> 5. **Output gate:** $o_t = \sigma(W_o [h_{t-1}, x_t] + b_o)$, sigmoid $\sigma$, range $(0, 1)$.
> 6. **Hidden state output:** $h_t = o_t \odot \tanh(C_t)$, $\tanh$ scaled by sigmoid gate, range $(-1, 1)$.

**Q2.** Explain the distinct conceptual roles of the forget gate, the input gate + candidate cell, and the output gate in an LSTM.

> **Answer:**
>
> - **Forget gate ($f_t $):** Decides what fraction of each component of the previous cell state $C_{t-1}$ to retain ($f_t \approx 1 $) versus erase ($f_t \approx 0 $).
> - **Input gate ($i_t $) and Candidate cell ($\tilde{C}_t $):** Jointly control writing into the cell state: the candidate $\tilde{C}_t$ proposes what new feature values could be stored, and the input gate $i_t$ scales which entries actually get written via $i_t \odot \tilde{C}_t$.
> - **Output gate ($o_t $):** Controls which parts of the internal $\tanh$-squashed cell state $\tanh(C_t)$ are revealed/exposed as the external working hidden state $h_t$.

**Q3.** Why is LSTM's cell-state gradient flow often compared to a ResNet skip connection, and does LSTM mathematically guarantee that vanishing or exploding gradients can never occur?

> **Answer:**
> Both LSTM's cell-state update ($C_t = f_t \odot C_{t-1} + i_t \odot \tilde{C}_t $) and ResNet's residual block ($y = x + F(x) $) rely on **additive interactions** rather than pure multiplicative composition. During backpropagation, addition distributes gradients directly down the highway without forcing them through repeated matrix multiplications by $W$ and $\tanh'$ squashing. However, **LSTM does NOT mathematically guarantee** the total absence of vanishing or exploding gradients (since $f_t$ can still be $< 1$ and indirect paths through $h_{t-1}$ remain); it simply makes learning long-distance dependencies much easier than in a vanilla RNN.

**Q4.** What is the benefit and what is the new failure mode if an LSTM's forget gate is permanently fixed to $f_t = 1$ at all time steps?

> **Answer:**
>
> - **Benefit:** Gradient flow along the cell state becomes unbroken ($\frac{\partial C_t}{\partial C_{t-1}} = 1 $), preventing gradients along the cell path from vanishing over arbitrarily long horizons.
> - **Failure Mode:** Because old information is never erased ($C_t = C_{t-1} + i_t \odot \tilde{C}_t $), the cell state accumulates values without bound (**exploding cell state**), saturating $\tanh(C_t)$ and creating "memory clutter" where old irrelevant history dominates and prevents the model from adapting to new input patterns.

**Q5.** How does a Bi-directional LSTM (Bi-LSTM) process a sequence, and what distinguishes "sequence labeling" from "sequence classification" in LSTM applications?

> **Answer:**
> A **Bi-LSTM** uses two independent LSTMs: one processes the sequence forward ($t = 1 \to n $) and the other processes it backward ($t = n \to 1 $). At each time step $t$, their hidden states are concatenated ($h_t = [\overrightarrow{h}_t; \overleftarrow{h}_t] $) so the representation incorporates both past and future context. In **sequence labeling** (for example, POS tagging, NER), every time step's hidden state $h_t$ is mapped to an output $O_t$; in **sequence classification** (for example, sentiment classification), only the final hidden state $h_n$ is mapped to a single output $O$.

---

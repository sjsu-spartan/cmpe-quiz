# GRU (Gated Recurrent Unit)

> **Final exam weight:** Module 1, Pre-Midterm Deep Learning Foundations: **25% of the exam** (pre-midterm), the instructor's figure. Topic: Sequence models and the Transformer, about **8.3% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M1 | phase=pre | topic="Sequence models and the Transformer" | weight=25.0% -->

## Overview

Introduced by Cho et al. (2014), the **Gated Recurrent Unit (GRU)** is a streamlined gated recurrent architecture designed to capture long-range sequential dependencies like an LSTM while reducing architectural complexity, parameter count, and training time.

Whereas an LSTM maintains two separate state vectors (the cell state $C_t$ and the hidden state $h_t$) governed by three sigmoid gates (forget, input, and output), a GRU **eliminates the separate cell state vector entirely** and **combines the forget and input gates into a single update gate ($z_t $)** paired with a **reset gate ($r_t $)**. Because it uses only two gates and three weight matrix projections instead of four, a GRU has $25\%$ fewer parameters than an LSTM of the same hidden dimension, trains faster, and is especially effective when compute or training data is limited.

---

## Key Concepts

### 1. Core Structural Simplifications Relative to LSTM

1. **Single State Vector ($h_t$ only):** GRU eliminates the separate cell state $C_t$. The hidden state $h_t$ serves as both the persistent long-term memory and the exposed step output.
2. **Coupled Update Gate ($z_t $):** Replaces the separate LSTM forget gate ($f_t $) and input gate ($i_t $) with a single sigmoid **update gate** $z_t \in (0, 1)$ that interpolates directly between keeping the old hidden state $h_{t-1}$ and writing the new candidate state $\tilde{h}_t$ using weights $(1 - z_t)$ and $z_t$ (or $z_t$ and $1 - z_t$, depending on sign convention). Because the two coefficients sum to $1$, the state cannot grow unboundedly as it would in an LSTM with $f_t = 1, i_t = 1$.
3. **No Output Gate:** GRU exposes its full hidden state $h_t$ directly at each step without a separate sigmoid output gate $o_t$ or an extra $\tanh(C_t)$ wrapper.

### 2. The 4 GRU Equations

Given previous hidden state $h_{t-1} \in \mathbb{R}^{d_h}$ and current input $x_t \in \mathbb{R}^{d_x}$:

$$\begin{aligned}
r_t &= \sigma\!\left(W_r \cdot [h_{t-1}, x_t] + b_r\right) && \text{1. Reset Gate (range } [0, 1]\text{): how much past state } h_{t-1} \text{ to use in candidate} \\
z_t &= \sigma\!\left(W_z \cdot [h_{t-1}, x_t] + b_z\right) && \text{2. Update Gate (range } [0, 1]\text{): coupled forget + input interpolation weight} \\
\tilde{h}_t &= \tanh\!\left(W_h \cdot [r_t \odot h_{t-1}, x_t] + b_h\right) && \text{3. Candidate Hidden State (range } [-1, 1]\text{)} \\
h_t &= (1 - z_t) \odot h_{t-1} + z_t \odot \tilde{h}_t && \text{4. Final Hidden State Update (additive convex combination)}
\end{aligned}$$

*(Note on convention: Some references write $h_t = (1 - z_t) \odot h_{t-1} + z_t \odot \tilde{h}_t$ while others write $h_t = z_t \odot h_{t-1} + (1 - z_t) \odot \tilde{h}_t$; in both cases, $z_t$ and $1 - z_t$ form a coupled convex combination of $h_{t-1}$ and $\tilde{h}_t$.)*

### 3. Role of Each Gate and How Gradient Flow Is Preserved

- **Reset Gate ($r_t $):** Controls how much of the previous hidden state $h_{t-1}$ is consulted when proposing the new candidate state $\tilde{h}_t$. When $r_t \approx 0$, the candidate $\tilde{h}_t \approx \tanh(W_{hx} x_t + b_h)$ ignores past history and resets to represent only the current input $x_t$ (useful at sentence or topic boundaries).
- **Update Gate ($z_t $):** Controls the balance between preserving long-term memory $h_{t-1}$ and overwriting it with new candidate content $\tilde{h}_t$.
- **Additive Gradient Highway:** Just like LSTM's cell state update, the GRU state update $h_t = (1 - z_t) \odot h_{t-1} + z_t \odot \tilde{h}_t$ is **additive**. When $1 - z_t \approx 1$ (that is, $z_t \approx 0$ in the $(1 - z_t)$ retention convention), $h_t \approx h_{t-1}$, creating an identity shortcut through which gradients flow backward across many time steps without vanishing.

### 4. Comparison: Vanilla RNN vs. LSTM vs. GRU

| Feature | Vanilla RNN | LSTM | GRU |
| :--- | :--- | :--- | :--- |
| **Number of Gates** | $0$ | $3$ (forget $f_t$, input $i_t$, output $o_t$) | $2$ (reset $r_t$, update $z_t$) |
| **State Vectors** | $1$ ($h_t $) | $2$ (cell state $C_t$, hidden state $h_t$) | $1$ ($h_t$ only) |
| **Weight Projections per Step** | $1$ ($W $) | $4$ ($W_f, W_i, W_C, W_o $) | $3$ ($W_r, W_z, W_h $) |
| **Relative Parameter Count** | $1\times$ | $4\times$ | $3\times$ ($25\%$ fewer than LSTM) |
| **Additive State Highway?** | No (purely multiplicative $\tanh$) | Yes ($C_t = f_t \odot C_{t-1} + i_t \odot \tilde{C}_t $) | Yes ($h_t = (1 - z_t) \odot h_{t-1} + z_t \odot \tilde{h}_t $) |
| **Empirical Performance** | Poor on long sequences (unstable, vanishing gradients) | Strong; **default choice** for general sequence problems | Similar to LSTM on many tasks (mixed results overall); faster training |
| **Practical Use Case** | **Almost never** (unstable) | **Default choice** for sequence problems | **When low on compute or data** (lighter-weight alternative) |

### ELI5

If an **LSTM** is a two-story warehouse with a conveyor belt upstairs ($C_t $), a loading dock downstairs ($h_t $), and three separate security guards ($f_t, i_t, o_t $), a **GRU** remodels the building into a single-floor studio ($h_t$ only) with just two guards:

- **Guard 1 (Reset Gate $r_t$)** decides whether yesterday's notes are relevant when drafting today's new paragraph ($\tilde{h}_t $).
- **Guard 2 (Update Gate $z_t$)** holds a single slider from $0\%$ to $100\%$: if the slider is set to $20\%$ new content ($z_t = 0.2 $), it automatically keeps $80\%$ of yesterday's state ($1 - z_t = 0.8 $). Because it uses one slider instead of two separate forget/input switches and drops the upstairs room, it is $25\%$ smaller and faster to train while doing nearly the same job.

---

## Worked Examples

### Example 1: One-Step Numerical GRU Forward Trace

**Given:**

- Scalar GRU ($d_h = 1, d_x = 1 $) with previous hidden state $h_0 = [0.4]$ and current input $x_1 = [0.5]$
- Weights (all shape $[1, 2]$): $W_r = [0.5, 0.2]$, $W_z = [0.5, 0.6]$, $W_h = [1.0, 0.4]$
- All biases $b_r = b_z = b_h = 0$

**Step 1: Compute Reset Gate $r_1$**

$$z_{\text{reset}} = W_r \cdot [h_0, x_1]^T = 0.5(0.4) + 0.2(0.5) = 0.20 + 0.10 = 0.30$$

$$r_1 = \sigma(0.30) = \frac{1}{1 + e^{-0.30}} \approx 0.5744$$

**Step 2: Compute Update Gate $z_1$**

$$z_{\text{update}} = W_z \cdot [h_0, x_1]^T = 0.5(0.4) + 0.6(0.5) = 0.20 + 0.30 = 0.50$$

$$z_1 = \sigma(0.50) = \frac{1}{1 + e^{-0.50}} \approx 0.6225$$

**Step 3: Compute Candidate Hidden State $\tilde{h}_1$**

First scale $h_0$ by the reset gate $r_1$:

$$r_1 \odot h_0 = 0.5744 \times 0.4 \approx 0.2298$$

Then compute candidate pre-activation with $[r_1 \odot h_0, x_1]^T = [0.2298, 0.5]^T$:

$$z_{\text{cand}} = W_h \cdot [0.2298, 0.5]^T = 1.0(0.2298) + 0.4(0.5) = 0.2298 + 0.2000 = 0.4298$$

$$\tilde{h}_1 = \tanh(0.4298) \approx 0.4052$$

**Step 4: Compute New Hidden State $h_1 = (1 - z_1) \odot h_0 + z_1 \odot \tilde{h}_1$**

$$\begin{aligned}
h_1 &= (1 - 0.6225)(0.4) + (0.6225)(0.4052) \\
&= (0.3775)(0.4) + 0.2522 \\
&= 0.1510 + 0.2522 = 0.4032
\end{aligned}$$

---

### Example 2: Parameter Count Comparison Between GRU and LSTM

**Given:**

Input dimension $d_x = 100$ and hidden dimension $d_h = 200$. Compute the exact parameter counts for a 1-layer GRU and a 1-layer LSTM.

**Calculation:**

Each gate/candidate projection maps $[h_{t-1}, x_t] \in \mathbb{R}^{200 + 100} = \mathbb{R}^{300} \to \mathbb{R}^{200}$, requiring:

$$\text{Params per projection} = 200 \times 300 + 200\text{ (bias)} = 60,200$$

- **GRU (3 projections: $r_t, z_t, \tilde{h}_t$):**

$$\text{Params}_{\text{GRU}} = 3 \times 60,200 = 180,600$$

- **LSTM (4 projections: $f_t, i_t, \tilde{C}_t, o_t$):**

$$\text{Params}_{\text{LSTM}} = 4 \times 60,200 = 240,800$$

The GRU saves $60,200$ parameters (exactly $25\%$ fewer parameters than the LSTM).

---

## Practice Questions

**Q1.** What are the two main structural simplifications that a GRU makes relative to an LSTM?

> **Answer:**
> A GRU (1) **combines the forget and input gates into a single "update" gate ($z_t $)** and (2) **eliminates the separate cell state vector ($C_t $) entirely**, using only a single hidden state vector $h_t$.

**Q2.** Write the 4 mathematical equations of a GRU cell and explain the role of the reset gate $r_t$ versus the update gate $z_t$.

> **Answer:**
>
> $$\begin{aligned}
> r_t &= \sigma(W_r \cdot [h_{t-1}, x_t] + b_r) \\
> z_t &= \sigma(W_z \cdot [h_{t-1}, x_t] + b_z) \\
> \tilde{h}_t &= \tanh(W_h \cdot [r_t \odot h_{t-1}, x_t] + b_h) \\
> h_t &= (1 - z_t) \odot h_{t-1} + z_t \odot \tilde{h}_t
> \end{aligned}$$
>
> - **Reset gate ($r_t $):** Multiplies $h_{t-1}$ inside the candidate calculation ($r_t \odot h_{t-1} $), controlling how much of the past hidden state is used when proposing new candidate content $\tilde{h}_t$ (allowing the model to drop irrelevant past history when $r_t \approx 0$).
> - **Update gate ($z_t $):** Acts as a coupled forget-and-input gate that interpolates between retaining the previous state $h_{t-1}$ (weighted by $1 - z_t$) and adopting the new candidate $\tilde{h}_t$ (weighted by $z_t$).

**Q3.** How do a GRU's parameter count and training speed compare to an LSTM's, and why?

> **Answer:**
> A GRU has **significantly fewer parameters** (specifically $25\%$ fewer recurrent parameters for the same hidden size, using 3 weight matrix projections instead of 4) and **trains faster** than an LSTM, because it eliminates the separate cell state and uses only two gates instead of three.

**Q4.** What do empirical comparisons conclude about the relative accuracy of GRU versus LSTM across sequence modeling tasks?

> **Answer:**
> Empirical comparisons between GRU and LSTM are **largely inconclusive**: on many problems they achieve very similar performance, while each architecture has specific tasks on which it outperforms the other.

**Q5.** When should a practitioner choose a vanilla RNN, an LSTM, or a GRU in practice?

> **Answer:**
>
> - **Vanilla RNN:** **Almost never** recommended in practice due to training instability and vanishing/exploding gradients.
> - **LSTM:** The **default choice** for general sequence modeling problems due to its expressiveness and separate cell state.
> - **GRU:** Preferred **when low on compute or training data**, where a lighter-weight, faster-training model with fewer parameters is advantageous.

---

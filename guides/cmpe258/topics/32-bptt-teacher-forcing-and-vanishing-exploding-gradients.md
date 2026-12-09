# BPTT, Teacher Forcing, and Vanishing/Exploding Gradients

> **Final exam weight:** Module 1, Pre-Midterm Deep Learning Foundations: **25% of the exam** (pre-midterm), the instructor's figure. Topic: Sequence models and the Transformer, about **8.3% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M1 | phase=pre | topic="Sequence models and the Transformer" | weight=25.0% -->

## Overview

Training a Recurrent Neural Network requires propagating error signals backward through the unrolled computational graph across time steps, a procedure known as **Backpropagation Through Time (BPTT)**. How supervision is provided during training (dense **per-token loss** vs. sparse **final-token loss**, and **teacher forcing** vs. free-running rollouts) directly affects convergence speed and stability.

However, unrolling an RNN over long sequences exposes two critical optimization obstacles:

1. **Memory & Compute Scaling:** Full BPTT over a sequence of length $T$ requires storing all $T$ intermediate hidden states in memory, motivating **Truncated BPTT (TBPTT)**.
2. **Vanishing and Exploding Gradients:** Because the backward pass multiplies by the exact same recurrent weight matrix $W_{hh}$ and activation derivative at every time step, gradients either grow exponentially (**exploding gradients**, mitigated by gradient clipping) or decay exponentially (**vanishing gradients**, making it difficult for vanilla RNNs to learn long-range dependencies such as subject-verb agreement across long clauses).

---

## Key Concepts

### 1. Supervision Modes: Per-Token Loss vs. Final-Token Loss

Depending on the task topology, RNN training objectives fall into two supervision regimes:

1. **Per-Token Loss (Dense Supervision):**
   - A loss $\mathcal{L}_t(\hat{y}_t, y_t)$ is computed at **every time step** $t = 1, \dots, T$, and the total sequence loss is summed or averaged over all steps:

$$\mathcal{L} = \sum_{t=1}^T \mathcal{L}_t(\hat{y}_t, y_t)$$

   - **Examples:** Next-word / next-character language modeling, sequence labeling (POS tagging, NER).
   - **Gradient effect:** Every time step injects a direct local gradient signal $\frac{\partial \mathcal{L}_t}{\partial h_t}$ in addition to the recurrent gradient flowing back from future steps $t+1, \dots, T$.
2. **Final-Token Loss (Sparse Supervision):**
   - A loss $\mathcal{L} = \mathcal{L}_T(\hat{y}_T, y)$ is computed **only at the last time step** $T$, using the final hidden state $h_T$ as a summary of the entire sequence.
   - **Examples:** Sequence classification, sentiment analysis.
   - **Gradient effect:** Early time steps $t \ll T$ receive gradient signal **solely** through the long chain of $T - t$ recurrent multiplications from step $T$, making sparse supervision especially vulnerable to vanishing gradients.

### 2. Teacher Forcing

In autoregressive sequence generation (such as language modeling or sequence-to-sequence decoding), each step $t$ expects the previous token as input $x_t$:

- **Without Teacher Forcing (Free-Running):** The model feeds its own previous prediction $\hat{y}_{t-1}$ back in as input $x_t$ at step $t$. Early in training, when predictions are mostly wrong, a single mistake at $t = 1$ throws the hidden state off track and causes **cascading errors** across all remaining steps $t = 2, \dots, T$, resulting in very slow convergence.
- **With Teacher Forcing:** During training, the model feeds the **true (ground-truth) previous token** $y_{t-1}$ as input $x_t$ at each time step instead of its own prediction $\hat{y}_{t-1}$.
  - **Benefits:** Prevents cascading errors during training, stabilizes the hidden trajectory, and leads to much **faster convergence**.
  - **Practical Default:** In practice, batched sequence training always passes the ground-truth shifted sequence as input, applying **full teacher forcing by default** during training (while test-time inference must generate tokens autoregressively from the model's own predictions).

### 3. Backpropagation Through Time (BPTT) and Truncated BPTT (TBPTT)

Because the same weight matrix $W_{hh}$ is shared across all $T$ steps in the unrolled DAG, the total gradient with respect to $W_{hh}$ is the **sum** of the gradients contributed at each time step:

$$\frac{\partial \mathcal{L}}{\partial W_{hh}} = \sum_{t=1}^T \sum_{k=1}^t \frac{\partial \mathcal{L}_t}{\partial h_t} \left(\prod_{j=k+1}^t \frac{\partial h_j}{\partial h_{j-1}}\right) \frac{\partial^+ h_k}{\partial W_{hh}}$$

**Why Full BPTT Struggles on Long Sequences:**

When $T$ is large (for example, $T = 10,000$ words in a book), a single gradient update requires a full forward pass and a full backward pass across all $T$ steps, consuming $O(T)$ memory to store activations and $O(T)$ compute per update while suffering severe vanishing or exploding gradients.

**Truncated Backpropagation Through Time (TBPTT):**

- Splits the long sequence into smaller chunks (windows) of $k$ time steps (for example, $k = 20$ or $k = 100$).
- Runs the forward pass for $k$ steps, computes the loss on that chunk, and backpropagates gradients **only across those $k$ steps**.
- **Detaching the Hidden State (`h.detach()`):** When moving from chunk $m$ to chunk $m + 1$, the numerical values of the final hidden state $h_{m \cdot k}$ are **carried forward** as the initial hidden state for chunk $m + 1$ (preserving forward temporal context), but the hidden state is **detached** from the computational graph so gradients do not flow backward into earlier chunks.

### 4. Mathematical Root Cause of Vanishing and Exploding Gradients

Consider backpropagating the gradient from hidden state $h_T$ back to an earlier hidden state $h_t$ ($t < T $). By the chain rule:

$$\frac{\partial \mathcal{L}_T}{\partial h_t} = \frac{\partial \mathcal{L}_T}{\partial h_T} \prod_{j=t+1}^T \frac{\partial h_j}{\partial h_{j-1}}$$

For a vanilla RNN where $h_j = \tanh(W_{hh} h_{j-1} + W_{xh} x_j + b_h)$, each single-step Jacobian is:

$$\frac{\partial h_j}{\partial h_{j-1}} = \text{diag}\!\left(1 - h_j^2\right) W_{hh}$$

Multiplying this term across $T - t$ steps involves taking $(T - t)$ powers of $W_{hh}$ multiplied by $\tanh'(z_j) = 1 - h_j^2 \in (0, 1]$:

- **Exploding Gradients:** If the largest singular value (or eigenvalue magnitude $\lambda_{\max}$) of $W_{hh}$ satisfies $\lambda_{\max} \cdot \tanh' > 1$, the product grows exponentially as $(\lambda_{\max})^{T-t} \to \infty$. Gradients become huge (`NaN`/`Inf`), causing unstable parameter updates that overshoot cliffs in the loss landscape.
  - **Fix:** **Gradient Clipping** rescales the gradient vector if its norm exceeds a threshold $c$:

$$\text{if } \lVert g \rVert > c, \quad g \leftarrow \frac{c}{\lVert g \rVert} g$$

- **Vanishing Gradients:** If $\lambda_{\max} \cdot \tanh' < 1$ (or when $\tanh$ saturates so $1 - h_j^2 \approx 0$), the product shrinks exponentially toward $0$ as $(T - t)$ increases.
  - **Consequence for Long-Distance Dependencies:** Because the gradient contribution from step $T$ back to an early step $t = 1$ vanishes, the network cannot learn long-range dependencies (such as matching singular/plural verbs to a subject 20 words earlier in *"The **books** that I left in the library yesterday **were** overdue"*). Local short-range gradients dominate the weight updates.
  - **Fix:** Gated recurrent architectures with additive state updates (**LSTM** and **GRU**) or direct self-attention (**Transformers**).

### ELI5

Imagine playing the game of "Telephone" down a line of 50 people (**BPTT across 50 time steps**):

- **Vanishing Gradient:** Every person whispers $20\%$ quieter than the person before them ($0.8^{50} \approx 0.000014 $). By the time the feedback reaches person #1 at the start of the line, it is silent, so person #1 never learns what they said wrong.
- **Exploding Gradient:** Every person shouts $20\%$ louder into a megaphone than the person before them ($1.2^{50} \approx 9,100 $). By the end of the line, the signal blows out. **Gradient clipping** puts a volume limiter on the megaphone.
- **Teacher Forcing:** Imagine teaching a child to play a 20-note piano song. Without teacher forcing, if they hit the wrong note on beat 1, their fingers are in the wrong place for beats 2 through 20, and the whole practice run is ruined. With **teacher forcing**, after you score their attempt at beat 1, you place their hand on the *correct* note for beat 1 before they try beat 2, so they can practice every beat from the right starting position.
- **Truncated BPTT with Detach:** Instead of grading an entire 500-page novel in one giant memory-crushing pass, you grade 10 pages at a time. You let the student keep their character summary notes ($h_t$ values) moving into page 11, but you staple the gradebook shut at page 10 (`detach()`) so you do not have to re-grade pages 1 to 10 again.

---

## Worked Examples

### Example 1: Numerical Trace of Vanishing vs. Exploding Gradients in Scalar BPTT

**Given:**

A 1D scalar RNN with linear activation ($h_t = w_{hh} h_{t-1} + w_{xh} x_t $) unrolled for $T = 20$ steps, with final loss gradient $\frac{\partial \mathcal{L}}{\partial h_{20}} = 1.0$. Find the gradient $\frac{\partial \mathcal{L}}{\partial h_0} = \frac{\partial \mathcal{L}}{\partial h_{20}} \cdot (w_{hh})^{20}$ under two weight settings.

**Case A: Slightly less than 1 ($w_{hh} = 0.7$, or with $\tanh'(z) \approx 0.7$)**

$$\frac{\partial \mathcal{L}}{\partial h_0} = 1.0 \times (0.7)^{20} \approx 0.000798$$

Across just 20 steps, the gradient signal shrinks by more than $1,250\times$ (**vanishing gradient**). Over 100 steps, $(0.7)^{100} \approx 3.2 \times 10^{-16}$ (underflows to zero in float32).

**Case B: Slightly greater than 1 ($w_{hh} = 1.3 $)**

$$\frac{\partial \mathcal{L}}{\partial h_0} = 1.0 \times (1.3)^{20} \approx 190.05$$

Across 20 steps, the gradient amplifies $190\times$; over 100 steps, $(1.3)^{100} \approx 2.48 \times 10^{11}$ (**exploding gradient**).

---

### Example 2: Gradient Norm Clipping Calculation

**Given:**

During BPTT, the parameter gradient vector is $g = [6.0, -8.0]^T$, and the clipping threshold is $c = 2.0$. Compute the clipped gradient $g_{\text{clipped}}$.

**Step 1: Compute the L2 norm $\lVert g \rVert_2$**

$$\lVert g \rVert_2 = \sqrt{6.0^2 + (-8.0)^2} = \sqrt{36 + 64} = \sqrt{100} = 10.0$$

**Step 2: Check against threshold $c = 2.0$ and rescale**

Since $\lVert g \rVert_2 = 10.0 > c = 2.0$, rescale $g$ while preserving its direction:

$$g_{\text{clipped}} = \frac{c}{\lVert g \rVert_2} \, g = \frac{2.0}{10.0} \begin{bmatrix}
6.0 \\
-8.0
\end{bmatrix} = 0.2 \begin{bmatrix}
6.0 \\
-8.0
\end{bmatrix} = \begin{bmatrix}
1.2 \\
-1.6
\end{bmatrix}$$

**Verification:** $\lVert g_{\text{clipped}} \rVert_2 = \sqrt{1.2^2 + (-1.6)^2} = \sqrt{1.44 + 2.56} = \sqrt{4.0} = 2.0 = c$.

---

## Practice Questions

**Q1.** Contrast "per-token loss" (dense supervision) and "final-token loss" (sparse supervision) in RNN training, and give a concrete task example of each.

> **Answer:**
> **Per-token loss (dense supervision)** computes a loss $\mathcal{L}_t$ at every time step $t = 1, \dots, T$ and sums them across the sequence ($\mathcal{L} = \sum_t \mathcal{L}_t $), as in next-word language modeling or Part-of-Speech tagging. **Final-token loss (sparse supervision)** computes a single loss $\mathcal{L}_T$ only at the final time step $T$ after reading the entire sequence, as in sentiment classification or document categorization.

**Q2.** What is "teacher forcing," why does it speed up RNN training, and how is it applied in standard training batches versus test-time generation?

> **Answer:**
> **Teacher forcing** feeds the ground-truth previous token $y_{t-1}$ as the input $x_t$ at each time step during training, rather than feeding the model's own previous prediction $\hat{y}_{t-1}$. It prevents a single early misprediction from derailing the hidden state and causing cascading errors across subsequent time steps, resulting in much faster convergence. In practice, training batches pass the shifted true sequence as input (**full teacher forcing by default**), whereas at test/inference time ground-truth targets are unavailable so the model must feed its own predictions back in autoregressively.

**Q3.** Why is Truncated Backpropagation Through Time (TBPTT) used on long sequences, and why do we "detach" the hidden state between consecutive chunks?

> **Answer:**
> Full BPTT across a very long sequence requires storing every intermediate hidden state in memory and backpropagating through hundreds or thousands of steps, which is memory-prohibitive and prone to vanishing/exploding gradients. **TBPTT** limits backpropagation to fixed windows of $k$ time steps to save memory and stabilize gradients. Between chunks, the hidden state is **detached** (`h.detach()`) so its numerical values carry forward as context for the next chunk's forward pass, while cutting the backward computational graph so gradients do not propagate into earlier chunks.

**Q4.** Explain the mathematical root cause of vanishing and exploding gradients in a vanilla RNN trained with BPTT.

> **Answer:**
> During BPTT, computing the gradient of the loss at step $T$ with respect to an earlier hidden state $h_t$ requires multiplying single-step Jacobians across all $T - t$ intervening steps: $\prod_{j=t+1}^T \frac{\partial h_j}{\partial h_{j-1}} = \prod_{j=t+1}^T \text{diag}(1 - h_j^2) W_{hh}$. Because the exact same recurrent weight matrix $W_{hh}$ (and $\tanh$ derivative) is multiplied repeatedly, this product behaves like matrix exponentiation $(W_{hh})^{T-t}$: if the effective multiplicative factor exceeds $1$, gradients grow exponentially (**explode**); if it is less than $1$, gradients shrink exponentially (**vanish**).

**Q5.** Why do vanishing gradients specifically impair an RNN's ability to learn long-distance dependencies (such as subject-verb agreement across a long clause), and what is the standard algorithmic fix for exploding gradients vs. architectural fix for vanishing gradients?

> **Answer:**
> Because gradient contributions decay exponentially with the number of steps $T - t$, the gradient of a late token's loss with respect to an early token's hidden state becomes negligible over long spans. Consequently, total weight updates are dominated by short-range local gradients, and the RNN fails to learn how to preserve early context (such as whether a distant subject was singular or plural). **Exploding gradients** are fixed algorithmically via **gradient clipping** (rescaling the gradient when its norm exceeds a threshold), while **vanishing gradients** are addressed architecturally using gated additive memory cells (**LSTM / GRU**) or **Transformers**.

---

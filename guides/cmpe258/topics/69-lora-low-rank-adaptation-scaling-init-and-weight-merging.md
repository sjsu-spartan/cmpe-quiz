# LoRA: Low-Rank Adaptation, Scaling, Initialization, and Weight Merging

> **Final exam weight:** Module 5, On-Policy Distillation, Agentic RL, PRMs and LoRA: **15% of the exam** (post-midterm), the instructor's figure. Topic: LoRA, about **3.8% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M5 | phase=post | topic="LoRA" | weight=15.0% -->

## Overview

This topic covers **Low-Rank Adaptation (LoRA)**, a parameter-efficient fine-tuning (PEFT) method that eliminates the GPU VRAM bottleneck of full fine-tuning by freezing pre-trained weights $W_0$ and learning a low-rank update $\Delta W = BA$. It covers the low intrinsic-rank hypothesis, exact matrix shapes and parameter counts, the $\frac{\alpha}{r}$ scaling factor, the Gaussian-A / zero-B initialization strategy, and zero-latency linear weight merging for deployment.

## Key Concepts

- **Why Full Fine-Tuning Exhausts GPU VRAM:**
  - In standard fine-tuning of a pre-trained weight matrix $W_0 \in \mathbb{R}^{d \times k}$, gradient descent learns a full dense update $\Delta W \in \mathbb{R}^{d \times k}$ so that $W' = W_0 + \Delta W$.
  - Because $\Delta W$ has the exact same dimensions as $W_0$, full fine-tuning must compute and store **optimizer states** (such as **Adam's momentum and variance**) for every single parameter in the model. This optimizer-state overhead is the primary cause of GPU VRAM exhaustion during LLM training.
- **Low "Intrinsic Rank" Hypothesis and Rank Decomposition:**
  - LoRA freezes $W_0$ and hypothesizes that the task-adaptation update $\Delta W$ has a low **intrinsic rank**.
  - Instead of learning dense $\Delta W \in \mathbb{R}^{d \times k}$, LoRA factorizes it as the product of two small trainable matrices $B$ and $A$:

$$\Delta W = B A, \qquad A \in \mathbb{R}^{r \times k}, \qquad B \in \mathbb{R}^{d \times r}$$

  - Here **$r$ is the rank**, chosen strictly smaller than the layer dimensions ($r \ll \min(d, k) $); common values are **$r \in \{8, 16, 32, 64\}$**.
  - Trainable parameters drop from $d \cdot k$ to **$r(d + k)$** per adapted layer.
- **Forward Pass and Scaling Factor $\frac{\alpha}{r}$:**
  - Without explicit scaling, the forward pass sums the frozen base projection and adapter projection: $h = W_0 x + \Delta W x = W_0 x + BAx$.
  - In practice, the adapter output is scaled by the constant factor **$\frac{\alpha}{r}$** (where $\alpha$ is a fixed hyperparameter set before training):

$$h = W_0 x + \frac{\alpha}{r} B A x$$

  - **Purpose of $\frac{\alpha}{r}$:** Keeps the magnitude of the adapter's contribution mathematically stable when you change rank $r$ across experiments, reducing the need to aggressively retune the base learning rate.
- **Initialization Strategy (Exact Zero Impact at Step 0):**
  - **Matrix $A$:** Initialized with a **random Gaussian distribution**.
  - **Matrix $B$:** Initialized with **absolute zeros**.
  - **Effect at step 0:** Because $B = 0$, the product $BA = 0$, so $W_0 + BA = W_0$ (and $W_0 + \frac{\alpha}{r}BA = W_0$). The model starts fine-tuning with the **exact same baseline performance** as the pre-trained model without instantly destroying pre-trained knowledge.
  - **Why $A$ must be non-zero:** Initializing BOTH $A$ and $B$ to zero would cause zero initial gradients on both matrices and stall learning; random Gaussian $A$ with zero $B$ gives $BA = 0$ while keeping $\frac{\partial L}{\partial B} = \frac{\alpha}{r} (\frac{\partial L}{\partial h})(Ax)^T \ne 0$ on step 1.
- **Zero-Latency Inference and Linear Weight Merging:**
  - Once training finishes, $B$ and $A$ are multiplied offline to form $\Delta W$ and added directly to the frozen base matrix (yielding $W_{\text{merged}} = W_0 + \frac{\alpha}{r} BA$, or $W_{\text{merged}} = W_0 + BA$ when $\alpha = r$):

$$W_{\text{merged}} = W_0 + \frac{\alpha}{r} B A$$

  - Because matrix addition is linear, the merged model deploys as a **single unified weight matrix** with **zero extra inference latency** (exact same speed as the base foundation model), while allowing engineers to **quickly swap different LoRA adapters** in and out for different tasks.

### Common Pitfalls

- Swapping the shapes of $A$ and $B$: $A \in \mathbb{R}^{r \times k}$ maps the $k$-dimensional input down to rank $r$, and $B \in \mathbb{R}^{d \times r}$ projects rank $r$ back to output dimension $d$, so $BA \in \mathbb{R}^{d \times k}$ matches $W_0 \in \mathbb{R}^{d \times k}$.
- Initializing BOTH $A$ and $B$ to zero (or both to random Gaussian): initializing both to zero traps gradients at zero; initializing both to random Gaussian injects random noise at step 0 and disrupts pre-trained performance. Only **$B$ is zero** and **$A$ is random Gaussian**.
- Assuming LoRA slows down production inference: unlike serial adapter layers inserted between transformer blocks, LoRA is purely linear and merges directly into $W_0$, introducing **zero extra inference latency**.

### ELI5

Imagine a massive printed encyclopedia ($W_0 $) that is way too expensive to reprint from scratch for every new subject (full fine-tuning). LoRA freezes the encyclopedia untouched and clips on two tiny sticky-note pads ($A$ and $B$) that multiply together to capture just the new edits you need. Pad $B$ starts completely blank (zeros) so on Day 1 the book reads identically to the original. Once you finish studying, you simply add the sticky-note edits straight onto the pages ($W_{\text{merged}} $), so reading the book afterward takes zero extra time, and you can swap sticky-note sets for different subjects in seconds.

## Worked Examples

### Example 1: Parameter Count and Optimizer-State Reduction

Consider a single linear projection $W_0 \in \mathbb{R}^{4096 \times 4096}$ adapted with LoRA at rank $r = 16$ (illustrative dimensions, $d = 4096, k = 4096$):

1. **Full fine-tuning trainable parameters:**

$$d \times k = 4096 \times 4096 = 16{,}777{,}216$$

2. **LoRA trainable parameters ($A \in \mathbb{R}^{16 \times 4096}$ and $B \in \mathbb{R}^{4096 \times 16}$):**

$$r(d + k) = 16 \times (4096 + 4096) = 16 \times 8192 = 131{,}072$$

3. **Compression ratio:**

$$\frac{131{,}072}{16{,}777{,}216} = \frac{1}{128} = 0.78125\%$$

LoRA reduces trainable parameters (and Adam momentum/variance optimizer states for that layer) by **$128\times$**.

### Example 2: Scaled Forward Pass and Step-0 Verification

Let $d = 2, k = 3, r = 1, \alpha = 4$, input $x = [1, 2, -1]^T$, base output $W_0 x = [2.0, -1.0]^T$, $A = [0.5, 0.25, 0.0] \in \mathbb{R}^{1 \times 3}$, and $B = [1.0, -0.5]^T \in \mathbb{R}^{2 \times 1}$ (illustrative values):

1. **Step 0 (initial $B = [0, 0]^T$):**
   - $A x = 0.5(1) + 0.25(2) + 0(-1) = 1.0$.
   - $h_0 = W_0 x + \frac{4}{1} [0, 0]^T (1.0) = [2.0, -1.0]^T = W_0 x$ (exact zero impact).
2. **After training ($B = [1.0, -0.5]^T $):**
   - Scaling factor: $\frac{\alpha}{r} = \frac{4}{1} = 4$.
   - Adapter product: $B(Ax) = [1.0, -0.5]^T (1.0) = [1.0, -0.5]^T$.
   - Full output: $h = [2.0, -1.0]^T + 4 [1.0, -0.5]^T = [6.0, -3.0]^T$.
3. **Merged deployment check:**
   - $\frac{\alpha}{r} B A = 4 \begin{bmatrix} 1.0 \\ -0.5 \end{bmatrix} \begin{bmatrix} 0.5 & 0.25 & 0.0 \end{bmatrix} = \begin{bmatrix} 2.0 & 1.0 & 0.0 \\ -1.0 & -0.5 & 0.0 \end{bmatrix}$.
   - Multiplying by $x = [1, 2, -1]^T$ gives $[4.0, -2.0]^T$; adding $W_0 x = [2.0, -1.0]^T$ produces $[6.0, -3.0]^T$, matching the unmerged forward pass identically with zero extra latency.

## Practice Questions

**Q1.** Why does full fine-tuning of LLMs cause GPU VRAM exhaustion, and how does LoRA avoid it?

> **Answer:** In full fine-tuning, $\Delta W$ has the exact same dimensions as $W_0 \in \mathbb{R}^{d \times k}$, so the GPU must compute and store optimizer states (such as Adam's momentum and variance) for every parameter in the model. LoRA freezes $W_0$ and learns only tiny rank-decomposition matrices $A \in \mathbb{R}^{r \times k}$ and $B \in \mathbb{R}^{d \times r}$ ($r \ll \min(d, k) $), dramatically shrinking trainable parameters and optimizer states.

**Q2.** State the exact dimensions of $W_0$, $A$, $B$, and $\Delta W = BA$, and explain why this reduces the number of trainable parameters.

> **Answer:** $W_0 \in \mathbb{R}^{d \times k}$, $A \in \mathbb{R}^{r \times k}$, $B \in \mathbb{R}^{d \times r}$, and $\Delta W = BA \in \mathbb{R}^{d \times k}$. Full fine-tuning trains $dk$ parameters, whereas LoRA trains only $r(d + k)$. Because $r \ll \min(d, k)$, this is a large reduction (about $128\times$ fewer for a square $4096 \times 4096$ layer at $r = 16$, as in the worked example).

**Q3.** What is the purpose of the scaling factor $\frac{\alpha}{r}$ in the LoRA forward pass $h = W_0 x + \frac{\alpha}{r} BAx$?

> **Answer:** Dividing the fixed hyperparameter $\alpha$ by rank $r$ keeps the magnitude of the adapter's contribution to the activation mathematically stable when changing $r$ across experiments, reducing the need to aggressively retune the base learning rate.

**Q4.** How are LoRA matrices $A$ and $B$ initialized, and why is this specific pairing required?

> **Answer:** $A$ is initialized from a random Gaussian distribution and $B$ is initialized with absolute zeros. Because $B = 0$, $BA = 0$ at step 0, ensuring $W_0 + BA = W_0$ so fine-tuning begins at exact pre-trained baseline performance without destroying pre-trained knowledge (while random $A$ keeps gradients non-zero on $B$ from step 1).

**Q5.** Explain why LoRA introduces zero extra inference latency in deployment and how it still supports multi-task serving.

> **Answer:** Because matrix addition is linear, after training $B$ and $A$ are multiplied offline and added directly into the frozen base matrix ($W_{\text{merged}} = W_0 + \frac{\alpha}{r}BA $), deploying as a single unified weight matrix at the exact same speed as the foundation model. At the same time, keeping task-specific $(A, B)$ adapters small allows fast swapping between tasks.

---

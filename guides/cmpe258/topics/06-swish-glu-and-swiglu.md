# Swish, GLU, and SwiGLU

> **Final exam weight:** Module 1, Pre-Midterm Deep Learning Foundations: **25% of the exam** (pre-midterm), the instructor's figure. Topic: Activations and CNN architectures, about **8.3% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M1 | phase=pre | topic="Activations and CNN architectures" | weight=25.0% -->

## Overview

While ReLU enabled the first generation of deep convolutional networks by solving positive-regime saturation, its hard cutoff at zero ($z \le 0 \implies 0 $) discards negative gradient information and causes dying neurons. Modern smooth, non-monotonic, and gated activation functions power contemporary Transformer architectures and Large Language Models (LLMs). Understanding Swish (SiLU), GELU, Gated Linear Units (GLU), SwiGLU, GeGLU, and Mixture-of-Experts (MoE) sparse top-k routing explains how models like BERT, GPT-3, PaLM, and LLaMA achieve superior gradient flow and parameter efficiency.

## Key Concepts

### 1. Parameterized Swish and SiLU (Sigmoid Linear Unit)

- **Formula:**

$$
\text{Swish}_\beta(x) = x \cdot \sigma(\beta x) = \frac{x}{1 + e^{-\beta x}}
$$

- **Self-Gating Interpretation:** Unlike ReLU, which applies a hard threshold $\mathbb{1}[x > 0]$, Swish multiplies the input $x$ by its own smooth sigmoid gate $\sigma(\beta x) \in (0, 1)$.
- **Behavior at the Limits of $\beta$:**
  - **As $\beta \to 0$:** $\sigma(0) = 0.5$ for all $x$, so $\text{Swish}_\beta(x) \to 0.5x$ (behaves like a **linear function**).
  - **As $\beta \to \infty$:** $\sigma(\beta x)$ approaches a hard Heaviside step function at $x = 0$, so $\text{Swish}_\beta(x) \to \max(0, x)$ (behaves like **standard ReLU**).
  - **At $\beta = 1$:** Standard **SiLU (Sigmoid Linear Unit)**, $\text{Swish}_1(x) = x \cdot \sigma(x)$.
- **Derivative of Swish ($\beta = 1 $):**

$$
\text{Swish}'(x) = \text{Swish}(x) + \sigma(x)\left(1 - \text{Swish}(x)\right)
$$

- **Why Non-Monotonicity Helps:** Unlike ReLU (which is strictly monotonic and flat at $0$ for $x < 0$), Swish (and Mish) is **non-monotonic**: for small negative inputs (reaching a minimum around $x \approx -1.28$ where $\text{Swish}(-1.28) \approx -0.278$), it dips slightly below zero before decaying toward $0$ as $x \to -\infty$. This smooth negative dip **preserves small negative gradient information**, avoiding the "dying neuron" problem.

### 2. GELU (Gaussian Error Linear Unit)

- **Formula:**

$$
\text{GELU}(x) = x \cdot \Phi(x)
$$

where $\Phi(x) = P(X \le x)$ for $X \sim \mathcal{N}(0, 1)$ is the standard Gaussian cumulative distribution function (CDF).

- **Role as the "Engine of LLMs":** Like Swish, GELU is smooth and non-monotonic with a slight negative dip. GELU serves as the foundational activation function in **BERT, GPT-2, GPT-3, Vision Transformers (ViT), and Gemma**.

### 3. Gated Linear Units (GLU), SwiGLU, and GeGLU

Instead of applying a pointwise activation to a single linear projection, the **GLU family** splits the feed-forward projection of input $x \in \mathbb{R}^d$ into **two parallel linear paths** that are combined via element-wise multiplication ($\otimes$ or $\odot$):

1. **Standard Gated Linear Unit (GLU):**

$$
\text{GLU}(x) = \underbrace{(x W + b)}_{\text{content path}} \otimes \underbrace{\sigma(x V + c)}_{\text{sigmoid gate path}}
$$

   - **Content Path ($xW + b $):** Computes a linear feature representation.
   - **Gate Path ($\sigma(xV + c) $):** Computes an input-dependent gating mask in $(0, 1)$ that element-wise multiplies the content path to dynamically **pass or suppress** information.

2. **SwiGLU (Swish-Gated Linear Unit):**

$$
\text{SwiGLU}(x) = (x W) \otimes \text{Swish}_\beta(x V)
$$

   - Replaces the sigmoid gate in GLU with a **Swish** activation.
   - **Why Modern LLMs Favor SwiGLU:** Used in **LLaMA, PaLM**, and Mistral feed-forward (FFN) blocks. It combines the smooth, non-monotonic gradient preservation of Swish with input-dependent multiplicative gating, consistently outperforming plain ReLU or GELU FFNs at equal compute.
   - **Parameter Parity Note:** Because a gated unit uses two input projection matrices ($W$ and $V$) plus an output projection, Transformer SwiGLU FFN blocks typically scale the intermediate hidden dimension by $\frac{2}{3}$ (e.g., $\frac{2}{3} \cdot 4d = \frac{8}{3}d$) to keep total parameter count and FLOPs equal to a standard 2-matrix ReLU FFN.

3. **GeGLU (GELU-Gated Linear Unit):**

$$
\text{GeGLU}(x) = (x W) \otimes \text{GELU}(x V)
$$

   - Shares the exact same two-path gated linear structure as SwiGLU, but substitutes **GELU** inside the gate path instead of Swish.

### 4. Model Family to Activation Mapping

| Activation Family | Characteristic Mechanism | Notable Models |
| :--- | :--- | :--- |
| **ReLU** | Hard cutoff at $0$: $\max(0, x)$ | Early CNNs (AlexNet, VGG, ResNet) |
| **GELU / GeGLU** | Gaussian CDF smooth gating: $x \Phi(x)$ | **BERT, GPT-2, GPT-3, ViT, Gemma** |
| **Swish (SiLU) / SwiGLU** | Sigmoid self-gating + GLU split | **LLaMA, PaLM, YOLO, EfficientNet** |

### 5. Mixture-of-Experts (MoE) Gating and Sparse Top-k Routing

Alongside feature-level gating (GLU/SwiGLU), modern sparse architectures use **module-level gating** in **Mixture-of-Experts (MoE)** layers:

- **MoE Architecture:** Replaces a single dense FFN block with $N$ parallel "expert" sub-networks $\{E_1(x), \dots, E_N(x)\}$ and a learned **gating / routing network** $G(x)$ (typically using a linear router + Softmax).
- **Top-k Sparse Routing:** For each input token $x$, the router computes scores over all experts and selects only the **top-k** experts (e.g., $k = 1$ or $k = 2$ out of $8$ or $64$ experts):

$$
y = \sum_{i \in \text{Top-}k(G(x))} G(x)_i \, E_i(x)
$$

- **Core Motivation:** Activating only a sparse top-k subset of experts per token keeps the **active computation (FLOPs) per token small and manageable**, while allowing the model's **total parameter count (capacity)** to scale up massively.

### ELI5

- **ReLU vs. Swish:** ReLU is like a rigid bouncer at a door who instantly slams it shut ($0 $) on any negative number, cutting off its signal. **Swish** is a smooth dimmer switch: as numbers go slightly negative, it lets a small negative signal through before gently fading to zero, so neurons avoid getting permanently locked out.
- **GLU and SwiGLU:** Imagine reading a textbook with a highlighter. One hand (the **content path** $xW$) reads the text, while your other hand (the **gate path** $\text{Swish}(xV) $) holds a smart highlighter that decides word-by-word how important each piece of content is and multiplies them together.
- **Mixture-of-Experts (MoE) Top-k Routing:** Imagine a hospital with 64 specialist doctors (experts). When a patient (token) arrives, you do not make all 64 doctors examine every patient. A triage nurse (the **MoE gating router**) looks at the patient and sends them to just the **top 2** most relevant specialists. The hospital has the knowledge of 64 doctors, but you only pay the compute bill for 2 doctors per patient.

## Worked Examples

### Trace 1: Numerical Evaluation of Parameterized Swish at x = -1.0

Let $x = -1.0$. Compare ReLU against $\text{Swish}_\beta(-1.0) = -1.0 \cdot \sigma(-\beta)$ for $\beta \in \{0, 1, 10\}$:

1. **Standard ReLU:**

$$
\text{ReLU}(-1.0) = \max(0, -1.0) = 0, \quad \text{ReLU}'(-1.0) = 0 \quad (\text{zero output, zero gradient})
$$

2. **Parameterized Swish at $\beta = 0$ (Linear limit):**

$$
\text{Swish}_0(-1.0) = -1.0 \cdot \frac{1}{1 + e^0} = -1.0 \cdot 0.5 = -0.5
$$

3. **Standard SiLU / Swish at $\beta = 1$:**

$$
\begin{aligned}
\sigma(-1.0) &= \frac{1}{1 + e^{1.0}} \approx \frac{1}{1 + 2.7183} \approx 0.2689 \\
\text{Swish}_1(-1.0) &= (-1.0)(0.2689) = -0.2689 \quad (\text{smooth negative dip}) \\
\text{Swish}_1'(-1.0) &= -0.2689 + 0.2689(1 - (-0.2689)) = -0.2689 + 0.3412 = +0.0723 \neq 0
\end{aligned}
$$

Notice that at $x = -1.0$, ReLU has $0$ gradient, whereas $\text{Swish}_1$ has a non-zero gradient of $+0.0723$.

4. **Parameterized Swish at $\beta = 10$ (Approaching the $\beta \to \infty$ ReLU limit):**

$$
\sigma(-10) = \frac{1}{1 + e^{10}} \approx 0.000045 \implies \text{Swish}_{10}(-1.0) \approx -0.000045 \to 0
$$

### Trace 2: Forward Pass Through a 2D SwiGLU Layer

Given input row vector $x = [1.0, -1.0]$ and projection matrices (with $\beta = 1$):

$$
W = \begin{bmatrix}
2.0 & 0.0 \\
0.0 & 1.0
\end{bmatrix}, \quad
V = \begin{bmatrix}
0.0 & 1.0 \\
-1.0 & 0.0
\end{bmatrix}
$$

1. **Content Path ($xW $):**

$$
c = xW = [1.0, -1.0] \begin{bmatrix}
2.0 & 0.0 \\
0.0 & 1.0
\end{bmatrix} = [2.0, -1.0]
$$

2. **Gate Pre-Activation ($xV $):**

$$
g_{\text{pre}} = xV = [1.0, -1.0] \begin{bmatrix}
0.0 & 1.0 \\
-1.0 & 0.0
\end{bmatrix} = [1.0, 1.0]
$$

3. **Swish Gate ($\text{Swish}_1(xV) $):**
   Since $\sigma(1.0) \approx 0.7311$, $\text{Swish}_1(1.0) = 1.0 \times 0.7311 = 0.7311$:

$$
g = [0.7311, \; 0.7311]
$$

4. **Element-wise Multiplication ($\text{SwiGLU}(x) = c \otimes g $):**

$$
\text{SwiGLU}(x) = [2.0 \times 0.7311, \; -1.0 \times 0.7311] = [1.4622, \; -0.7311]
$$

## Practice Questions

**Q1.** Write the formula for parameterized Swish, $\text{Swish}_\beta(x)$, and explain what function it converges to in the two limits $\beta \to 0$ and $\beta \to \infty$.

> **Answer:** The formula is $\text{Swish}_\beta(x) = x \cdot \sigma(\beta x) = \frac{x}{1 + e^{-\beta x}}$. As $\beta \to 0$, $\sigma(\beta x) \to 0.5$ for all $x$, so $\text{Swish}_\beta(x)$ approaches the linear function $0.5x$. As $\beta \to \infty$, $\sigma(\beta x)$ approaches a hard step function at $0$, so $\text{Swish}_\beta(x)$ converges to standard $\text{ReLU}(x) = \max(0, x)$.

**Q2.** Why does the non-monotonicity of Swish (or Mish/GELU) help training compared to a strictly monotonic function like ReLU?

> **Answer:** Non-monotonic activations like Swish dip slightly below zero for small negative inputs before decaying to zero for large negative inputs. This smooth negative region preserves non-zero gradient flow for negative pre-activations, helping prevent the "dying neuron" problem caused by ReLU's hard zero cutoff.

**Q3.** Describe the two paths inside a Gated Linear Unit (GLU) and explain how SwiGLU and GeGLU modify the original GLU design.

> **Answer:** A Gated Linear Unit splits the input projection into two parallel paths: a linear **content path** ($xW + b $) and a **gate path** ($\sigma(xV + c) $) that element-wise multiplies the content path to dynamically pass or suppress features. **SwiGLU** replaces the sigmoid gate with a **Swish** activation ($(xW) \otimes \text{Swish}(xV) $), while **GeGLU** replaces the gate activation with **GELU** ($(xW) \otimes \text{GELU}(xV) $).

**Q4.** Match the following well-known model families to their characteristic activation functions: (a) BERT and GPT-3, (b) LLaMA and PaLM.

> **Answer:** (a) **BERT and GPT-3** (as well as GPT-2, ViT, and Gemma) use **GELU**-based activations. (b) **LLaMA and PaLM** use **SwiGLU** (Swish-gated linear unit) activations in their Transformer feed-forward blocks.

**Q5.** How does gating in a Mixture-of-Experts (MoE) layer work, and what is the primary motivation for using "top-k" sparse routing?

> **Answer:** In an MoE layer, a gating/routing network computes a probability distribution (via softmax) over multiple parallel "expert" sub-networks and routes each input token to only the **top-k** highest-scoring experts. The main motivation is computational efficiency at scale: top-k sparse routing activates only a small fraction of parameters for each input token, keeping per-token compute cost manageable while allowing the model to have a massive total parameter count.

---

# Adam - Mechanism, Bias Correction, and Variants (AdaMax, Nadam, AdaBelief)

> **Final exam weight:** Module 1, Pre-Midterm Deep Learning Foundations: **25% of the exam** (pre-midterm), the instructor's figure. Topic: Optimization, regularization, and losses, about **8.3% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M1 | phase=pre | topic="Optimization, regularization, and losses" | weight=25.0% -->

## Overview

**Adam (Adaptive Moment Estimation, Kingma & Ba, 2015)** is the default general-purpose optimizer across modern deep learning. It unifies two major ideas in first-order optimization: **Momentum** (tracking the first moment $m_t$, an exponentially weighted mean of gradients to build directional velocity and dampen oscillations) and **RMSprop** (tracking the second raw moment $v_t$, an exponentially weighted average of squared gradients to adapt the learning rate per parameter). To prevent initialization bias at the start of training, Adam introduces an explicit **bias correction** step. Prominent variants (**AdaMax**, **Nadam**, and **AdaBelief**) refine either the norm used in the second moment, the type of momentum in the first moment, or how gradient variance is measured around the predicted gradient direction.

## Key Concepts

### 1. Standard Adam Mechanism and Equations

Adam initializes two state vectors $m_0 = 0$ and $v_0 = 0$, along with timestep counter $t = 0$. At each training step $t \leftarrow t + 1$ with mini-batch gradient $g_t = \nabla_\theta \mathcal{L}(\theta_{t-1})$:

$$
\begin{aligned}
m_t &= \beta_1 m_{t-1} + (1 - \beta_1) g_t && \text{(First moment: running mean of gradients }\to\text{ Momentum)} \\
v_t &= \beta_2 v_{t-1} + (1 - \beta_2) g_t^2 && \text{(Second moment: running variance/scale }\to\text{ RMSprop)} \\
\hat{m}_t &= \frac{m_t}{1 - \beta_1^t} && \text{(Bias-corrected first moment)} \\
\hat{v}_t &= \frac{v_t}{1 - \beta_2^t} && \text{(Bias-corrected second moment)} \\
\theta_t &= \theta_{t-1} - \frac{\eta}{\sqrt{\hat{v}_t} + \epsilon} \hat{m}_t && \text{(Parameter update)}
\end{aligned}
$$

Standard default hyperparameters:

- $\beta_1 = 0.9$ (first-moment decay rate)
- $\beta_2 = 0.999$ (second-moment decay rate)
- $\epsilon = 10^{-8}$ (numerical stability constant)
- $\eta = 0.001$ (default learning rate)

### 2. Why Bias Correction Is Essential

Because $m_0 = 0$ and $v_0 = 0$, the moving averages $m_t$ and $v_t$ are heavily **biased toward zero** during the first several iterations (at $t = 1$ with $\beta_1 = 0.9$ and $\beta_2 = 0.999$, $m_1 = 0.1 g_1$ and $v_1 = 0.001 g_1^2$).

- **Step-Size Perspective (Preventing Overly Large Early Steps):** Because $\beta_2 = 0.999$ is much closer to $1$ than $\beta_1 = 0.9$, the uncorrected denominator $\sqrt{v_1} = \sqrt{0.001}\lvert g_1 \rvert \approx 0.0316\lvert g_1 \rvert$ is much smaller than the uncorrected numerator $m_1 = 0.1 g_1$, which would cause an erratic, overly large first update step ($\approx 3.16\eta $) if left uncorrected.
- **Statistical Perspective (Correcting Zero-Initialization Bias):** Dividing $m_t$ by $(1 - \beta_1^t)$ and $v_t$ by $(1 - \beta_2^t)$ rescales both moments so their expected values match the true first and second moments $\mathbb{E}[g_t]$ and $\mathbb{E}[g_t^2]$ from step $t = 1$ onward (at $t = 1$, $\hat{m}_1 = g_1$ and $\hat{v}_1 = g_1^2$, so the initial step magnitude is cleanly bounded at $\eta$).
- **Asymptotic Behavior:** As $t \to \infty$, both $\beta_1^t \to 0$ and $\beta_2^t \to 0$, so $1 - \beta^t \to 1$ and bias correction naturally fades away ($\hat{m}_t \approx m_t$ and $\hat{v}_t \approx v_t$).

### 3. Adam Variants: AdaMax, Nadam, and AdaBelief

| Variant | One-Line Distinguishing Mechanism | Key Equation / Modification | Strength and Best Use Case |
| :--- | :--- | :--- | :--- |
| **AdaMax** | Replaces $L_2$-norm second moment with **$L_\infty$ (infinity / max) norm** | $u_t = \max(\beta_2 u_{t-1}, \lvert g_t \rvert)$, update $\theta_t = \theta_{t-1} - \frac{\eta}{u_t} \hat{m}_t$ | More stable on **models with embeddings** (sparse/outlier gradients) |
| **Nadam** | Replaces vanilla momentum in Adam with **Nesterov momentum** | Applies look-ahead Nesterov momentum to $\hat{m}_t$ inside Adam | Faster training on problems with **very noisy gradients or high curvature** |
| **AdaBelief** | Replaces squared gradient $g_t^2$ with **variance around belief $(g_t - m_t)^2$** | $s_t = \beta_2 s_{t-1} + (1 - \beta_2)(g_t - m_t)^2 + \epsilon$ | **Faster convergence (like Adam), better stability, and better generalization (like SGD)** |

#### Detailed Look at AdaBelief

In standard Adam, the second moment $v_t$ accumulates $g_t^2$ (the raw magnitude squared). In **AdaBelief**, the exponential moving average $m_t$ is viewed as the optimizer's **"belief" (prediction)** of what the next gradient should be. AdaBelief measures the second moment $s_t$ as the squared deviation between the observed gradient $g_t$ and the predicted gradient $m_t$:

$$
s_t = \beta_2 s_{t-1} + (1 - \beta_2)(g_t - m_t)^2
$$

- **If $g_t \approx m_t$ (observed gradient matches belief):** $(g_t - m_t)^2$ is small $\implies$ $s_t$ is small $\implies$ AdaBelief **trusts** the gradient direction and takes a **large step**.
- **If $g_t$ deviates strongly from $m_t$ (high curvature or noisy gradient):** $(g_t - m_t)^2$ is large $\implies$ $s_t$ is large $\implies$ AdaBelief **distrusts** the current observation and takes a **small step**.

### 4. Gradient Accumulation (Training with Large Effective Batch Sizes)

When GPU memory can only fit a small mini-batch (such as 8 samples) but a large effective batch size (such as 64 samples) is desired for stable optimization with Adam:

- Run `loss = loss / N_accum` and `loss.backward()` across $N_{\text{accum}}$ consecutive mini-batches **without** calling `optimizer.step()` or `optimizer.zero_grad()`.
- Because PyTorch accumulates gradients into `.grad` by default, calling `optimizer.step()` and `optimizer.zero_grad()` only once every $N_{\text{accum}}$ steps simulates a batch size $N_{\text{accum}}$ times larger within single-GPU memory limits.

### ELI5

- **Adam** is a hiker who combines a heavy rolling ball (**Momentum** $m_t$, which remembers which direction is downhill) with adaptive hiking boots (**RMSprop** $v_t$, which take smaller steps on steep rocky slopes and longer strides on flat trails). **Bias correction** adjusts the first few steps so the boots do not misjudge the slope when their memory counters start at zero.
- **AdaMax** judges trail steepness by the single biggest rock encountered recently ($\max $) instead of averaging squared rocks.
- **Nadam** gives the Adam hiker Nesterov binoculars to look ahead along the momentum path before stepping.
- **AdaBelief** asks whether the slope matches expectations: if the slope agrees with what momentum predicted ($g_t \approx m_t $), it strides confidently; if the slope suddenly twists ($g_t \neq m_t $), it slows down cautiously.

## Worked Examples

### Example 1: Two-Step Numerical Trace of Adam with Bias Correction

Suppose a single parameter starts at $\theta_0 = 0.5$ with $m_0 = 0$, $v_0 = 0$, $\beta_1 = 0.9$, $\beta_2 = 0.999$, $\eta = 0.001$, and $\epsilon = 10^{-8}$.
Let the gradients be $g_1 = 0.2$ at step $t = 1$ and $g_2 = 0.4$ at step $t = 2$.

#### Step 1

At $t = 1$ with $g_1 = 0.2$:

1. **Update biased moments:**
   - $m_1 = 0.9(0) + (1 - 0.9)(0.2) = 0.02$
   - $v_1 = 0.999(0) + (1 - 0.999)(0.2)^2 = 0.001(0.04) = 0.00004$
2. **Apply bias correction ($t = 1 $):**
   - $\hat{m}_1 = \frac{m_1}{1 - 0.9^1} = \frac{0.02}{0.1} = 0.20$
   - $\hat{v}_1 = \frac{v_1}{1 - 0.999^1} = \frac{0.00004}{0.001} = 0.04$
3. **Update parameter:**

$$
\theta_1 = \theta_0 - \frac{\eta}{\sqrt{\hat{v}_1} + \epsilon} \hat{m}_1 = 0.5 - 0.001 \cdot \frac{0.20}{\sqrt{0.04} + 10^{-8}} \approx 0.5 - 0.001 \cdot \frac{0.20}{0.20} = 0.499
$$

*(Note: Without bias correction at $t = 1$, the step would be $0.001 \cdot \frac{0.02}{\sqrt{0.00004}} = 0.001 \cdot \frac{0.02}{0.006325} \approx 0.00316$, more than $3\times$ larger than $\eta = 0.001$.)*

#### Step 2

At $t = 2$ with $g_2 = 0.4$:

1. **Update biased moments (using uncorrected $m_1, v_1$):**
   - $m_2 = 0.9(0.02) + 0.1(0.4) = 0.018 + 0.040 = 0.058$
   - $v_2 = 0.999(0.00004) + 0.001(0.4)^2 = 0.00003996 + 0.00016 = 0.00019996$
2. **Apply bias correction ($t = 2 $):**
   - $\hat{m}_2 = \frac{0.058}{1 - 0.9^2} = \frac{0.058}{1 - 0.81} = \frac{0.058}{0.19} \approx 0.3053$
   - $\hat{v}_2 = \frac{0.00019996}{1 - 0.999^2} = \frac{0.00019996}{1 - 0.998001} = \frac{0.00019996}{0.001999} \approx 0.10003$
3. **Update parameter:**

$$
\theta_2 = 0.499 - 0.001 \cdot \frac{0.3053}{\sqrt{0.10003} + 10^{-8}} = 0.499 - 0.001 \cdot \frac{0.3053}{0.3163} \approx 0.499 - 0.000965 = 0.498035
$$

### Example 2: Scalar and Vector Adam Updates at Later Steps

1. **Scalar Parameter at $t = 100$** ($w = 0.8$, $g = 0.25$, $m_{99} = 0.02$, $v_{99} = 0.0008$, $\beta_1 = 0.9$, $\beta_2 = 0.999$, $\eta = 0.001$, $\epsilon = 10^{-8}$):
   - $m_{100} = 0.9(0.02) + 0.1(0.25) = 0.018 + 0.025 = 0.043$
   - $v_{100} = 0.999(0.0008) + 0.001(0.25)^2 = 0.0007992 + 0.0000625 = 0.0008617$
   - Bias correction: $1 - 0.9^{100} \approx 0.99997$ and $1 - 0.999^{100} \approx 0.09521$, so $\hat{m}_{100} \approx 0.04300$ and $\hat{v}_{100} \approx \frac{0.0008617}{0.09521} \approx 0.009051$
   - Parameter update: $\sqrt{\hat{v}_{100}} \approx 0.09514 \implies w_{100} = 0.8 - 0.001 \cdot \frac{0.04300}{0.09514} \approx 0.79955$
   - Notice that at $t = 100$, $\beta_1^{100}$ is negligible while $\beta_2^{100} \approx 0.905$ is still large, so bias correction on $v_t$ remains important until $t$ reaches several thousand steps.
2. **2D Vector Parameter at $t = 50$** ($w = [1.5, 2.0]$, $g = [0.1, 0.15]$, $m_{49} = [0.01, 0.02]$, $v_{49} = [0.0004, 0.0009]$):
   - $m_{50} = 0.9[0.01, 0.02] + 0.1[0.1, 0.15] = [0.019, 0.033]$
   - $v_{50} = 0.999[0.0004, 0.0009] + 0.001[0.01, 0.0225] = [0.0004096, 0.0009216]$
   - Bias correction ($1 - 0.9^{50} \approx 0.99485$, $1 - 0.999^{50} \approx 0.04879$): $\hat{m}_{50} \approx [0.01910, 0.03317]$, $\hat{v}_{50} \approx [0.008395, 0.01889]$, $\sqrt{\hat{v}_{50}} \approx [0.09162, 0.13744]$
   - Elementwise update: $\Delta w = -0.001 \cdot [0.01910 / 0.09162, \; 0.03317 / 0.13744] \approx [-0.000208, \; -0.000241] \implies w_{50} \approx [1.49979, \; 1.99976]$
3. **Common Pitfalls to Catch:**
   - Always square $g_t$ **first** before multiplying by $(1 - \beta_2)$ in $v_t$.
   - Never skip bias correction at small or moderate $t$ (at $t = 5$, $1 - 0.9^5 \approx 0.41$ and $1 - 0.999^5 \approx 0.005$, which changes $\hat{v}_t$ by $200\times$).
   - Keep the division order as $\hat{m}_t / (\sqrt{\hat{v}_t} + \epsilon)$, never $\sqrt{\hat{v}_t} / \hat{m}_t$.

## Practice Questions

**Q1.** State all five update equations of the Adam optimizer in exact execution order, and list the standard default values for $\beta_1, \beta_2, \epsilon$, and $\eta$.

> **Answer:** At timestep $t$ with gradient $g_t = \nabla_\theta \mathcal{L}(\theta_{t-1})$:
>
> 1. $m_t = \beta_1 m_{t-1} + (1 - \beta_1) g_t$ (first moment / momentum moving average)
> 2. $v_t = \beta_2 v_{t-1} + (1 - \beta_2) g_t^2$ (second raw moment / squared gradient moving average)
> 3. $\hat{m}_t = \frac{m_t}{1 - \beta_1^t}$ (bias-corrected first moment)
> 4. $\hat{v}_t = \frac{v_t}{1 - \beta_2^t}$ (bias-corrected second moment)
> 5. $\theta_t = \theta_{t-1} - \frac{\eta}{\sqrt{\hat{v}_t} + \epsilon} \hat{m}_t$ (parameter update)
>
> Standard defaults: $\beta_1 = 0.9$, $\beta_2 = 0.999$, $\epsilon = 10^{-8}$, and $\eta = 0.001$.

**Q2.** Why are $m_t$ and $v_t$ biased toward zero at the start of training, and what happens to the bias-correction factors $\frac{1}{1 - \beta_1^t}$ and $\frac{1}{1 - \beta_2^t}$ as $t$ becomes very large?

> **Answer:** Both moving averages are initialized to $m_0 = 0$ and $v_0 = 0$, so in early iterations $m_t$ and $v_t$ are weighted combinations of the true gradients and $0$, pulling their values toward zero (and because $\beta_2 = 0.999 \gg \beta_1 = 0.9$, $v_t$ is biased much closer to zero than $m_t$, causing an excessively large uncorrected ratio $m_t / \sqrt{v_t}$ at $t = 1$). Dividing by $(1 - \beta_1^t)$ and $(1 - \beta_2^t)$ removes this initialization bias. As $t \to \infty$, since $\beta_1, \beta_2 \in (0, 1)$, both $\beta_1^t \to 0$ and $\beta_2^t \to 0$, so the correction factors approach $1$ and become negligible later in training.

**Q3.** Explain the conceptual difference between Adam's second moment $v_t$ and AdaBelief's second moment $s_t$. How does AdaBelief respond when an observed gradient $g_t$ deviates strongly from $m_t$?

> **Answer:** Standard Adam updates its second moment using the squared raw gradient $v_t = \beta_2 v_{t-1} + (1 - \beta_2) g_t^2$, which measures uncentered gradient magnitude regardless of whether the gradient direction is consistent. AdaBelief views the first moment $m_t$ as the "believed" (predicted) gradient and updates its second moment using the squared deviation from that belief: $s_t = \beta_2 s_{t-1} + (1 - \beta_2)(g_t - m_t)^2$. When the observed gradient $g_t$ deviates strongly from $m_t$, $(g_t - m_t)^2$ is large, increasing $s_t$ in the denominator so AdaBelief distrusts the noisy or high-curvature observation and takes a smaller, more cautious step.

**Q4.** Summarize in one sentence each how **AdaMax** and **Nadam** modify the standard Adam algorithm, and state when each is useful.

> **Answer:**
>
> - **AdaMax** replaces Adam's $L_2$-norm second-moment update with an $L_\infty$ (max-based) norm $u_t = \max(\beta_2 u_{t-1}, \lvert g_t \rvert)$, which often provides better stability in models with sparse embedding layers.
> - **Nadam (Nesterov-accelerated Adam)** replaces Adam's classical momentum term with Nesterov look-ahead momentum, which typically provides faster convergence on loss surfaces with high curvature or very noisy gradients.

**Q5.** At step $t = 1$ with the default $\beta_1$ and $\beta_2$, what are the bias-corrected moments $\hat{m}_1$ and $\hat{v}_1$, and how large is the first Adam step compared with $\eta$? Why is this a useful property?

> **Answer:** Starting from $m_0 = 0$ and $v_0 = 0$, the correction cancels the initialization factors exactly, so $\hat{m}_1 = g_1$ and $\hat{v}_1 = g_1^2$. The update is then $\eta g_1 / (\lvert g_1 \rvert + \epsilon)$, which has magnitude about $\eta$ and the sign of the gradient, no matter how large or small $g_1$ is. The first step is therefore cleanly bounded. Without the correction, $v_1$ would be biased toward zero much more than $m_1$, the denominator would be too small, and the first step would be several times larger than $\eta$.

---

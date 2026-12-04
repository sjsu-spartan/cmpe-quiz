# Adagrad, RMSprop, and the Adaptive Learning Rate Problem

> **Final exam weight:** Module 1, Pre-Midterm Deep Learning Foundations: **25% of the exam** (pre-midterm), the instructor's figure. Topic: Optimization, regularization, and losses, about **8.3% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

## Overview

In both vanilla SGD and SGD with Momentum, a single scalar learning rate $\eta$ is shared across every parameter in the network. In practice (such as natural language processing or recommender systems with sparse feature embeddings), some features are **rare (sparse)** and require large updates whenever they occur, while other features are **frequent (dense)** and require smaller, finer updates to avoid oscillation. Different layers and axes of the loss surface also exhibit vastly different gradient magnitudes. **Adagrad** and **RMSprop** introduce **per-parameter adaptive learning rates** by scaling each parameter's update inversely by the square root of its historical squared gradients.

## Key Concepts

### The Adaptive Learning Rate Problem

When optimizing a loss surface where one parameter axis $w_1$ has a gentle slope (weak gradients) and another axis $w_2$ has a steep slope (large gradients):

- A global learning rate $\eta$ small enough to prevent divergence along the steep axis $w_2$ moves painfully slowly along the flat axis $w_1$.
- **Goal:** Assign a separate effective learning rate $\eta_i$ to every parameter $\theta_i$, **speeding up updates along axes with weak or rare gradients and slowing down updates along axes with large or frequent gradients**.

### 1. Adagrad (Adaptive Gradient - Duchi et al., 2011)

Adagrad maintains a cumulative sum $G_t$ of historical squared gradients for each parameter since the start of training ($G_0 = 0$):

$$
\begin{aligned}
G_t &= G_{t-1} + g_t^2 \quad \text{where } g_t = \nabla_\theta \mathcal{L}(\theta_{t-1}) \\
\theta_t &= \theta_{t-1} - \frac{\eta}{\sqrt{G_t + \epsilon}} \odot g_t
\end{aligned}
$$

Here $\epsilon \approx 10^{-8}$ is a small constant added inside the denominator to prevent division by zero.

- **How It Adapts:**
  - Parameters with **frequent or large gradients** accumulate a large $G_t$, making their effective learning rate $\frac{\eta}{\sqrt{G_t + \epsilon}}$ small.
  - Parameters with **rare or small gradients** (sparse features) keep a small $G_t$, preserving a relatively large effective learning rate $\frac{\eta}{\sqrt{G_t + \epsilon}}$.
- **Best Use Case:** **Sparse data**, such as **NLP word embedding layers**, where rare words need substantial updates on the few mini-batches where they appear.
- **Primary Weakness (Stalling):** Because $g_t^2 \ge 0$ is always non-negative, the cumulative sum $G_t$ **grows monotonically without bound** as training progresses ($G_t \to \infty$). Consequently, the effective learning rate $\frac{\eta}{\sqrt{G_t + \epsilon}}$ shrinks monotonically toward $0$, causing training to **stall prematurely** on long, dense deep-learning runs.

### 2. RMSprop (Root Mean Square Propagation - Hinton, 2012)

To fix Adagrad's premature stalling without losing per-parameter adaptivity, RMSprop replaces the ever-growing cumulative sum $G_t$ with a **leaky (exponentially decaying) moving average** $v_t$ of squared gradients:

$$
\begin{aligned}
v_t &= \alpha v_{t-1} + (1 - \alpha) g_t^2 \\
\theta_t &= \theta_{t-1} - \frac{\eta}{\sqrt{v_t + \epsilon}} \odot g_t
\end{aligned}
$$

Here $\alpha$ (also written $\beta$, typically $\alpha \approx 0.9$ or $0.99$) is the decay rate hyperparameter controlling how much weight is given to past squared gradients versus the current squared gradient $g_t^2$.

- **How It Fixes Adagrad:** Because $v_t$ is a leaky moving average rather than a monotonic sum, old squared gradients are exponentially forgotten over time, allowing the denominator $\sqrt{v_t + \epsilon}$ to **decrease** when gradients become smaller rather than only increasing.
- **Dynamic Scaling Nuance:** RMSprop prevents Adagrad's monotonic decay to zero, though each parameter's effective step size still varies dynamically with recent squared-gradient magnitudes rather than staying fixed.
- **Best Use Case:** **Recurrent Neural Networks (RNNs) and non-stationary objectives**, where gradient statistics change over time and distant history should fade.

### Qualitative Behavior on Loss Surfaces (Adaptive vs. Non-Adaptive)

Comparing adaptive-rate optimizers against fixed-rate optimizers on complex loss landscapes:

- **Adaptive methods (Adagrad, RMSprop):** Achieve faster initial convergence, better stability across varying curvature scales, and less zig-zagging across steep ravines. However, methods that scale step sizes without a first-moment velocity term can still struggle in flat saddle regions compared to momentum-driven methods, motivating Adam.

| Optimizer | Squared-Gradient Accumulator | Key Strength | Primary Weakness / Best Use Case |
| :--- | :--- | :--- | :--- |
| **Adagrad** | Cumulative sum: $G_t = G_{t-1} + g_t^2$ | Boosts rare features, slows frequent features | $G_t$ grows monotonically so LR shrinks to $0$ (stalls). **Best for:** Sparse data (NLP embeddings). |
| **RMSprop** | Leaky EMA: $v_t = \alpha v_{t-1} + (1 - \alpha) g_t^2$ | Forgets distant past; prevents LR from dying to $0$ | Lacks first-moment momentum ($m_t$). **Best for:** RNNs, non-stationary problems. |

### ELI5

- **The Problem:** Imagine teaching two students: Student A comes to class every day (dense feature), while Student B only shows up once a month (sparse feature). Giving both the same tiny 1-minute lesson each time they attend (fixed learning rate $\eta$) means Student B learns almost nothing all semester.
- **Adagrad** keeps a lifetime tally of how many total hours each student has spent in class ($G_t$) and divides today's lesson time by that lifetime total. Student B gets a big lesson when they show up, but because the lifetime tally never resets, Student A's tally eventually grows so large that their daily lesson shrinks near zero and they stall.
- **RMSprop** replaces the lifetime tally with a **7-day rolling average** ($v_t$): it still gives rare visitors longer lessons and frequent visitors shorter lessons based on recent attendance, but old attendance fades out so nobody's lesson time permanently shrinks to zero.

## Worked Examples

### Numerical Comparison of Adagrad vs. RMSprop Over 20 Steps

Consider a single parameter $\theta_0 = 1.0$ with learning rate $\eta = 0.1$, RMSprop decay rate $\alpha = 0.9$, and $\epsilon = 0$ (for clean arithmetic).
Suppose the parameter experiences two large early gradients followed by normal gradients:

- Step 1: $g_1 = 10.0$
- Step 2: $g_2 = 10.0$
- Steps 3 through 20: $g_3 = g_4 = \dots = g_{20} = 1.0$.

#### 1. Adagrad

Update rule: $G_t = G_{t-1} + g_t^2$.

- **Step 1:** $G_1 = 0 + 10^2 = 100 \implies \text{effective LR} = \frac{0.1}{\sqrt{100}} = 0.01 \implies \Delta \theta_1 = -0.01(10) = -0.10$.
- **Step 2:** $G_2 = 100 + 10^2 = 200 \implies \text{effective LR} = \frac{0.1}{\sqrt{200}} \approx 0.00707 \implies \Delta \theta_2 = -0.0707$.
- **Step 3 ($g_3 = 1.0$):** $G_3 = 200 + 1^2 = 201 \implies \text{effective LR} = \frac{0.1}{\sqrt{201}} \approx 0.00705$.
- **Step 20 ($g_t = 1.0$):** $G_{20} = 200 + 18(1^2) = 218 \implies \text{effective LR} = \frac{0.1}{\sqrt{218}} \approx 0.00677$. $G_t$ **never recovers** from the two large early gradients; it only grows ($200 \to 201 \to \dots \to 218$), permanently suppressing the learning rate.

#### 2. RMSprop

Update rule: $v_t = 0.9 v_{t-1} + 0.1 g_t^2$.

- **Step 1:** $v_1 = 0.9(0) + 0.1(10^2) = 10.0 \implies \text{effective LR} = \frac{0.1}{\sqrt{10.0}} \approx 0.0316$.
- **Step 2:** $v_2 = 0.9(10.0) + 0.1(10^2) = 19.0 \implies \text{effective LR} = \frac{0.1}{\sqrt{19.0}} \approx 0.0229$.
- **Step 3 ($g_3 = 1.0$):** $v_3 = 0.9(19.0) + 0.1(1^2) = 17.1 + 0.1 = 17.2 \implies \text{effective LR} = \frac{0.1}{\sqrt{17.2}} \approx 0.0241$ (the denominator **decreases** from $19.0$ to $17.2$, so the effective learning rate begins recovering immediately).
- **Step 20 ($g_t = 1.0$):** After 18 steps at $g_t = 1.0$, $v_{20} = 0.9^{18}(19.0 - 1.0) + 1.0 \approx 3.702 \implies \text{effective LR} = \frac{0.1}{\sqrt{3.702}} \approx 0.0520$ (nearly $8\times$ larger than Adagrad's $0.00677$). As training continues with $g_t = 1.0$, $v_t \to 1.0$ and the effective learning rate recovers all the way to $\frac{0.1}{\sqrt{1.0}} = 0.10$.

## Practice Questions

**Q1.** Why is a single fixed global learning rate $\eta$ (as in vanilla SGD or SGD with Momentum) suboptimal for datasets containing both sparse (rare) and dense (frequent) features?

> **Answer:** Rare/sparse features only receive non-zero gradients on a tiny fraction of mini-batches, so they need large parameter updates whenever they appear to learn at a reasonable pace. Dense/frequent features receive gradients on almost every mini-batch, so they need small parameter updates to avoid oscillating or diverging. A single global learning rate $\eta$ cannot satisfy both simultaneously: if $\eta$ is small enough for dense features, sparse features learn too slowly; if $\eta$ is large enough for sparse features, dense features become unstable.

**Q2.** Write the update rules for Adagrad and explain the mathematical reason why Adagrad eventually stalls during long training runs on dense deep networks.

> **Answer:** Adagrad updates its accumulator via $G_t = G_{t-1} + g_t^2$ and updates parameters via $\theta_t = \theta_{t-1} - \frac{\eta}{\sqrt{G_t + \epsilon}} g_t$. Because $g_t^2 \ge 0$ at every iteration, $G_t$ is a monotonically non-decreasing sum of squared gradients over the entire training run. On dense datasets where parameters receive non-zero gradients at every step, $G_t \to \infty$ as $t$ grows, driving the effective learning rate $\frac{\eta}{\sqrt{G_t + \epsilon}} \to 0$ and causing learning to stall prematurely.

**Q3.** How does RMSprop modify Adagrad's update equation, and how does this modification resolve the stalling problem?

> **Answer:** RMSprop replaces Adagrad's cumulative sum $G_t = G_{t-1} + g_t^2$ with an exponentially decaying moving average $v_t = \alpha v_{t-1} + (1 - \alpha) g_t^2$ (where $\alpha \approx 0.9$), updating parameters via $\theta_t = \theta_{t-1} - \frac{\eta}{\sqrt{v_t + \epsilon}} g_t$. Because old squared gradients are multiplied by $\alpha < 1$ at each step, distant gradient history decays exponentially instead of accumulating forever, allowing $v_t$ to decrease when gradients shrink and preventing the effective learning rate from decaying monotonically to zero.

**Q4.** What are the primary best use cases for Adagrad and RMSprop, and why does each optimizer fit its respective setting?

> **Answer:**
>
> - **Adagrad Best Use Case:** Sparse data, specifically NLP embedding layers, where rare words benefit from large updates and infrequent gradient accumulation prevents rapid stalling.
> - **RMSprop Best Use Case:** Recurrent Neural Networks (RNNs) and non-stationary objectives, where gradient statistics shift over time and the decaying moving average adapts to recent gradient scale.

**Q5.** Given two parameters $\theta_A$ and $\theta_B$ with initial accumulators $v_0 = [0, 0]^T$, $\alpha = 0.9$, $\eta = 0.01$, and $\epsilon = 0$, suppose on step 1 the gradients are $g_{1,A} = 0.05$ (weak gradient axis) and $g_{1,B} = 5.0$ (steep gradient axis). Compute one step of RMSprop and compare the resulting step sizes $\lvert \Delta \theta_A \rvert$ and $\lvert \Delta \theta_B \rvert$.

> **Answer:**
>
> - For $\theta_A$: $v_{1,A} = 0.9(0) + 0.1(0.05)^2 = 0.00025 \implies \sqrt{v_{1,A}} \approx 0.01581$.
>   - $\Delta \theta_A = -\frac{0.01}{0.01581}(0.05) \approx -0.03162$.
> - For $\theta_B$: $v_{1,B} = 0.9(0) + 0.1(5.0)^2 = 2.5 \implies \sqrt{v_{1,B}} \approx 1.5811$.
>   - $\Delta \theta_B = -\frac{0.01}{1.5811}(5.0) \approx -0.03162$.
>
> Even though $g_{1,B}$ was $100\times$ larger than $g_{1,A}$, dividing by $\sqrt{v_1}$ normalized the effective step sizes so both parameters moved by the exact same magnitude ($0.03162$), speeding up the weak-gradient axis relative to the steep-gradient axis.

---

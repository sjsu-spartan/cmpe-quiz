# SGD, SGD with Momentum, and Nesterov Momentum

> **Final exam weight:** Module 1, Pre-Midterm Deep Learning Foundations: **25% of the exam** (pre-midterm), the instructor's figure. Topic: Optimization, regularization, and losses, about **8.3% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M1 | phase=pre | topic="Optimization, regularization, and losses" | weight=25.0% -->

## Overview

First-order gradient descent methods form the backbone of neural network optimization because second-order methods (like Newton-Raphson, which requires $O(d^2)$ memory to store the Hessian $H$ and $O(d^3)$ compute to invert it) are intractable for models with millions of parameters. However, vanilla **Stochastic Gradient Descent (SGD)** struggles on deep learning loss surfaces due to noisy mini-batch gradients, ravines with high curvature along one axis, and flat regions such as local minima or saddle points where gradients vanish. **SGD with Momentum** and **Nesterov Accelerated Gradient (NAG)** address these limitations by introducing a physical velocity state that accumulates a friction-decayed running mean of past gradients.

## Key Concepts

### 1. Vanilla Stochastic Gradient Descent (SGD)

At iteration $t$, vanilla SGD computes the gradient $g_t = \nabla_\theta \mathcal{L}(\theta_{t-1})$ on a single sample or mini-batch and updates the weights directly using a fixed global learning rate $\eta$:

$$
\theta_t = \theta_{t-1} - \eta \nabla_\theta \mathcal{L}(\theta_{t-1})
$$

Core limitations of vanilla SGD:

- **Stalling at Saddle Points and Local Minima:** In flat regions where $\nabla_\theta \mathcal{L}(\theta) \approx 0$, the update step $-\eta \nabla_\theta \mathcal{L}(\theta)$ vanishes, causing training to stall.
- **High-Curvature Zig-Zagging (Oscillations):** In narrow ravines where the loss surface curves much more steeply in one direction than another, SGD oscillates across the steep walls while making slow progress along the shallow valley floor.
- **Mini-Batch Noise:** Because each mini-batch only approximates the true full-batch gradient, instantaneous gradients are noisy and produce an erratic walk down the loss landscape.

### 2. Classical SGD with Momentum

Inspired by a heavy ball rolling downhill under gravity, SGD with Momentum maintains a **velocity vector** $v_t$ initialized to $v_0 = 0$. At each step, the previous velocity is decayed by a **friction / momentum coefficient** $\rho$ (also denoted $\beta$, typically $0.9$ or $0.99$) and combined with the current gradient:

$$
\begin{aligned}
v_t &= \rho v_{t-1} + \nabla_\theta \mathcal{L}(\theta_{t-1}) \\
\theta_t &= \theta_{t-1} - \eta v_t
\end{aligned}
$$

*(Note: An equivalent sign convention absorbs $-\eta$ into velocity: $v_t = \rho v_{t-1} - \eta \nabla_\theta \mathcal{L}(\theta_{t-1})$ and $\theta_t = \theta_{t-1} + v_t$.)*

Key properties of SGD with Momentum:

- **Escaping Saddle Points and Local Minima:** Even when the instantaneous gradient $\nabla_\theta \mathcal{L}(\theta_{t-1})$ drops to zero at a saddle point, the accumulated velocity $\rho v_{t-1} \neq 0$ carries the parameters forward through the flat region.
- **Dampening Oscillations and Noise:** Gradient components that flip sign every step (across steep ravine walls or from mini-batch noise) cancel out in the running average $v_t$, while consistent downhill components reinforce each other and accelerate progress along the valley floor.
- **Hyperparameter Risk:** Setting $\rho$ very close to $1$ (such as $0.9999$) alongside a large learning rate retains too much velocity, causing the parameters to **overshoot** the minimum and oscillate.
- **No Per-Parameter Scaling:** Unlike Adagrad, RMSprop, or Adam, SGD with Momentum applies the **same global learning rate $\eta$** to every parameter rather than adapting step sizes per parameter via squared gradients.

### 3. Nesterov Accelerated Gradient (NAG / Nesterov Momentum)

Standard momentum evaluates the gradient at the current position $\theta_{t-1}$ and then adds the momentum step, pushing the parameters along their old trajectory even if that trajectory is about to climb the opposite wall of a valley. **Nesterov Momentum ("look before you leap")** first makes a **look-ahead (tentative) step** in the direction of the accumulated velocity and evaluates the gradient at that future look-ahead position $\tilde{\theta} = \theta_{t-1} + \rho v_{t-1}$:

$$
\begin{aligned}
v_t &= \rho v_{t-1} - \eta \nabla_\theta \mathcal{L}(\theta_{t-1} + \rho v_{t-1}) \\
\theta_t &= \theta_{t-1} + v_t
\end{aligned}
$$

Physical intuition and practical usage:

- **Standard Momentum:** Pushes a heavy ball downhill using accumulated inertia.
- **Nesterov Momentum:** Checks slightly ahead of where the ball is going, then corrects the course before overshooting.
- **Practical Benefit:** By anticipating where momentum is about to carry the weights, NAG brakes before climbing an opposing slope, **reducing overshooting and oscillations** and often converging faster along smoother optimization paths.
- **PyTorch Usage:**

```python
optimizer = torch.optim.SGD(model.parameters(), lr=0.01, momentum=0.9, nesterov=True)
```

### ELI5

- **Vanilla SGD** is like a hiker walking downhill in thick fog who can only feel the slope directly under their feet: if they step onto a flat ledge (a saddle point), they stop moving.
- **SGD with Momentum** replaces the hiker with a heavy bowling ball rolling downhill: even when the ball rolls onto a flat ledge where the slope is zero, its built-up inertia ($v_t $) keeps it rolling right across the ledge.
- **Nesterov Momentum** is a bowling ball that looks ahead along its current path: if it sees that its inertia is about to carry it up the opposite wall of the valley, it brakes *before* climbing the wall instead of waiting until after it overshoots.

## Worked Examples

### Comparing Vanilla SGD, Classical Momentum, and Nesterov Momentum Over 2 Steps

Consider minimizing a 1D quadratic loss $\mathcal{L}(\theta) = \theta^2$, where the exact derivative is $\nabla_\theta \mathcal{L}(\theta) = 2\theta$.
Let initial parameter $\theta_0 = 2.0$, initial velocity $v_0 = 0.0$, learning rate $\eta = 0.1$, and momentum coefficient $\rho = 0.9$.

#### 1. Vanilla SGD

Update rule: $\theta_t = \theta_{t-1} - \eta \nabla \mathcal{L}(\theta_{t-1})$.

- **Step 1:** $g_1 = 2(2.0) = 4.0 \implies \theta_1 = 2.0 - 0.1(4.0) = 1.60$
- **Step 2:** $g_2 = 2(1.60) = 3.2 \implies \theta_2 = 1.60 - 0.1(3.2) = 1.28$

#### 2. Classical Momentum

Update rule: $v_t = \rho v_{t-1} - \eta \nabla \mathcal{L}(\theta_{t-1})$ and $\theta_t = \theta_{t-1} + v_t$.

- **Step 1:**
  - Gradient at current $\theta_0 = 2.0$: $g_1 = 2(2.0) = 4.0$
  - $v_1 = 0.9(0.0) - 0.1(4.0) = -0.40$
  - $\theta_1 = 2.0 + (-0.40) = 1.60$
- **Step 2:**
  - Gradient at current $\theta_1 = 1.60$: $g_2 = 2(1.60) = 3.2$
  - $v_2 = 0.9(-0.40) - 0.1(3.2) = -0.36 - 0.32 = -0.68$
  - $\theta_2 = 1.60 + (-0.68) = 0.92$ (faster progress toward $\theta^* = 0$ than vanilla SGD's $1.28$).

#### 3. Nesterov Momentum

Update rule: $v_t = \rho v_{t-1} - \eta \nabla \mathcal{L}(\theta_{t-1} + \rho v_{t-1})$ and $\theta_t = \theta_{t-1} + v_t$.

- **Step 1:**
  - Look-ahead position: $\tilde{\theta}_1 = \theta_0 + \rho v_0 = 2.0 + 0.9(0.0) = 2.0$
  - Gradient at look-ahead: $\nabla \mathcal{L}(2.0) = 4.0$
  - $v_1 = 0.0 - 0.1(4.0) = -0.40$, $\theta_1 = 2.0 - 0.40 = 1.60$
- **Step 2:**
  - Look-ahead position: $\tilde{\theta}_2 = \theta_1 + \rho v_1 = 1.60 + 0.9(-0.40) = 1.60 - 0.36 = 1.24$
  - Gradient at look-ahead $\tilde{\theta}_2 = 1.24$: $\nabla \mathcal{L}(1.24) = 2(1.24) = 2.48$ (smaller than classical momentum's $3.2$ because Nesterov detects the flatter slope ahead)
  - $v_2 = 0.9(-0.40) - 0.1(2.48) = -0.36 - 0.248 = -0.608$
  - $\theta_2 = 1.60 + (-0.608) = 0.992$ (brakes early as $\theta$ approaches $\theta^* = 0$, reducing overshoot).

## Practice Questions

**Q1.** Why does vanilla SGD stall at saddle points and local minima, and how does adding a momentum velocity term overcome this?

> **Answer:** Vanilla SGD updates parameters solely in proportion to the instantaneous gradient $-\eta \nabla \mathcal{L}(\theta_{t-1})$. At a saddle point or local minimum, $\nabla \mathcal{L}(\theta_{t-1}) \approx 0$, so the update becomes zero and training halts. SGD with Momentum maintains an exponentially decayed running velocity $v_t = \rho v_{t-1} - \eta \nabla \mathcal{L}(\theta_{t-1})$ of past gradients; even when the current mini-batch gradient is zero, the non-zero historical velocity $\rho v_{t-1}$ continues moving the parameters across the flat region.

**Q2.** State the exact mathematical difference between where Classical Momentum and Nesterov Accelerated Gradient (NAG) evaluate the gradient $\nabla \mathcal{L}$ at step $t$.

> **Answer:** Classical Momentum evaluates the gradient at the **current** parameter position $\nabla \mathcal{L}(\theta_{t-1})$ and combines it with the decayed velocity $\rho v_{t-1}$. Nesterov Accelerated Gradient first applies the tentative momentum step to compute a **look-ahead** position $\tilde{\theta} = \theta_{t-1} + \rho v_{t-1}$ and evaluates the gradient at that future position $\nabla \mathcal{L}(\theta_{t-1} + \rho v_{t-1})$ before correcting the velocity update.

**Q3.** How does SGD with Momentum affect noisy mini-batch gradients in narrow ravines of the loss landscape?

> **Answer:** In a narrow ravine, mini-batch gradients have large components that oscillate back and forth perpendicular to the valley floor and a smaller component pointing consistently downhill along the valley floor. Because momentum takes an exponentially weighted moving average of past gradients, the oscillating perpendicular components with opposite signs cancel each other out (reducing stochastic noise and zig-zagging), while the consistent downhill components accumulate and accelerate convergence.

**Q4.** A parameter receives a large gradient on step 1 and a gradient of exactly zero on step 2, as happens when a mini-batch lands on a flat region. Compare what vanilla SGD and SGD with Momentum do on step 2, and explain why.

> **Answer:** Vanilla SGD uses only the current gradient, so its step on step 2 is $-\eta \cdot 0 = 0$ and the parameter stalls. SGD with Momentum still carries the velocity from step 1, so its step is $v_2 = \rho v_1 - \eta \cdot 0 = \rho v_1$, which is non-zero and points in the same direction as before. The velocity then shrinks by the friction factor $\rho$ on each later step, so the parameter keeps coasting across the flat region and slows down gradually instead of stopping at once.

**Q5.** Why are second-order optimization methods like Newton-Raphson ($\theta \leftarrow \theta - H^{-1}\nabla \mathcal{L}(\theta) $) not used instead of SGD with Momentum for training deep neural networks?

> **Answer:** For a deep network with $d$ parameters (for example, $d = 10^8$), the Hessian matrix $H \in \mathbb{R}^{d \times d}$ of second-order partial derivatives contains $d^2 = 10^{16}$ entries, requiring $O(d^2)$ memory to store and $O(d^3)$ floating-point operations to invert at every step. Deep learning therefore relies on first-order methods like SGD with Momentum or Adam that require only $O(d)$ memory and computation per step.

---

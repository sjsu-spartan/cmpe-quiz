# Chain Rule, Backpropagation, and the Jacobian

> **Final exam weight:** Module 1, Pre-Midterm Deep Learning Foundations: **25% of the exam** (pre-midterm), the instructor's figure. Topic: Optimization, regularization, and losses, about **8.3% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M1 | phase=pre | topic="Optimization, regularization, and losses" | weight=25.0% -->

## Overview

Backpropagation is the foundational gradient computation algorithm in deep learning. Every neural network training algorithm relies on computing the gradient of a scalar loss $\mathcal{L}$ with respect to millions or billions of early-layer weights. This topic formalizes how the calculus chain rule decomposes distant parameter gradients into products of local derivatives along a computational graph, how vector-valued layers are differentiated via the Jacobian matrix, how gradients split and add at skip-connection branches (as in ResNet), and why Softmax and Cross-Entropy are fused together for numerical stability and clean $(\hat{p} - y)$ gradients.

## Key Concepts

### 1. The Chain Rule and Upstream / Local / Downstream Gradient Framing

- **Chain Rule Foundation:** For a composite function $\mathcal{L} = f_3(f_2(f_1(x)))$ with intermediate variables $y_1 = f_1(x)$ and $y_2 = f_2(y_1)$, the derivative of the loss with respect to $x$ is the product of local derivatives along the path connecting $x$ to $\mathcal{L}$:

$$
\frac{\partial \mathcal{L}}{\partial x} = \frac{\partial \mathcal{L}}{\partial y_2} \cdot \frac{\partial y_2}{\partial y_1} \cdot \frac{\partial y_1}{\partial x}
$$

- **Modular Node Decomposition (Upstream $\times$ Local $=$ Downstream):**
  At any single node or layer $z = f(x, w)$ in a computational graph during the backward pass:
  - **Upstream Gradient ($\frac{\partial \mathcal{L}}{\partial z} $):** The gradient of the final loss with respect to this node's output, passed backward from the layer(s) ahead of it.
  - **Local Gradient ($\frac{\partial z}{\partial x}$ and $\frac{\partial z}{\partial w}$):** The derivative of this single layer's own output with respect to its own input or parameters, computed **independently of the rest of the network** using cached forward activations.
  - **Downstream Gradient ($\frac{\partial \mathcal{L}}{\partial x}$ and $\frac{\partial \mathcal{L}}{\partial w}$):** Obtained by multiplying the upstream gradient by the local gradient:

$$
\underbrace{\frac{\partial \mathcal{L}}{\partial x}}_{\text{downstream}} = \underbrace{\frac{\partial \mathcal{L}}{\partial z}}_{\text{upstream}} \cdot \underbrace{\frac{\partial z}{\partial x}}_{\text{local}}, \qquad \underbrace{\frac{\partial \mathcal{L}}{\partial w}}_{\text{parameter grad}} = \underbrace{\frac{\partial \mathcal{L}}{\partial z}}_{\text{upstream}} \cdot \underbrace{\frac{\partial z}{\partial w}}_{\text{local}}
$$

### 2. Gradients at Computational Graph Branches (ResNet Skip Connections)

- **Multivariable Chain Rule at a Split/Branch:** When a single tensor $x$ feeds into **two or more separate downstream paths** in the computational graph, for example $u = f(x)$ and $v = g(x)$ in a ResNet residual block $y = F(x) + x$:

$$
\frac{\partial \mathcal{L}}{\partial x} = \frac{\partial \mathcal{L}}{\partial u}\frac{\partial u}{\partial x} + \frac{\partial \mathcal{L}}{\partial v}\frac{\partial v}{\partial x}
$$

- **Core Rule ("Branches Add in Backward"):** Whenever an activation splits into multiple branches during the forward pass, the gradients flowing back from each separate path are **summed (added together)** at the branch point during backpropagation.
- **Why ResNet Solves Vanishing Gradients:** For $y = F(x) + x$, the local derivative is $\frac{\partial y}{\partial x} = \frac{\partial F(x)}{\partial x} + I$. Even if $\frac{\partial F(x)}{\partial x} \to 0$ across deep layers, the $+I$ identity branch carries the upstream gradient unimpeded via addition.

### 3. The Jacobian Matrix and Elementwise Activation Jacobians

- **Jacobian Definition:** For a vector-valued function $f: \mathbb{R}^n \to \mathbb{R}^m$ that maps an $n$-dimensional input vector $x = [x_1, \dots, x_n]^T$ to an $m$-dimensional output vector $f(x) = [f_1(x), \dots, f_m(x)]^T$, the **Jacobian matrix** $J \in \mathbb{R}^{m \times n}$ contains all first-order partial derivatives of each output component with respect to each input component:

$$
J_{ij} = \frac{\partial f_i}{\partial x_j}, \qquad
J = \begin{bmatrix}
\frac{\partial f_1}{\partial x_1} & \cdots & \frac{\partial f_1}{\partial x_n} \\
\vdots & \ddots & \vdots \\
\frac{\partial f_m}{\partial x_1} & \cdots & \frac{\partial f_m}{\partial x_n}
\end{bmatrix} \in \mathbb{R}^{m \times n}
$$

- **Why an Elementwise Layer (e.g., ReLU) Has a Diagonal Jacobian:**
  If an activation layer $a = \text{ReLU}(z)$ is applied **elementwise** to a vector $z \in \mathbb{R}^n$ so that $a_i = \max(0, z_i)$, each output component $a_i$ depends **only on its own corresponding input component $z_i$** and has zero dependence on $z_j$ for $j \neq i$:

$$
\frac{\partial a_i}{\partial z_j} = \begin{cases}
\mathbb{1}[z_i > 0] & \text{if } i = j \\
0 & \text{if } i \neq j
\end{cases}
$$

  Because all off-diagonal partial derivatives ($i \neq j $) are zero, the Jacobian of any elementwise activation is a **diagonal matrix** $\text{diag}(\text{ReLU}'(z))$, which reduces matrix-vector multiplication $J^T \delta$ to cheap elementwise (Hadamard) multiplication $\delta \odot \mathbb{1}[z > 0]$.

### 4. Numerically Stable Softmax and Fused Softmax + Cross-Entropy Gradient

- **Numerically Stable Softmax (Max-Subtraction Trick):**
  Naively computing $e^{z_k}$ overflows in 32-bit/16-bit floating point when $z_k$ is large (e.g., $e^{1000} = \text{Inf}$). Subtracting $c = \max_j z_j$ from every logit before exponentiating leaves the probabilities mathematically unchanged:

$$
\text{Softmax}(z)_k = \frac{e^{z_k - c}}{\sum_{j=1}^K e^{z_j - c}} = \frac{e^{-c} e^{z_k}}{e^{-c} \sum_{j=1}^K e^{z_j}} = \frac{e^{z_k}}{\sum_{j=1}^K e^{z_j}} \quad \text{where } c = \max_j z_j
$$

  Since the largest shifted logit is $z_{\max} - c = 0$ ($e^0 = 1 $) and all other shifted logits are $\le 0$, overflow is prevented.
- **Why Softmax + Cross-Entropy Are Fused:**
  1. **Numerical Stability:** Computing $\hat{p}_k = \text{Softmax}(z)_k$ and then $\ln(\hat{p}_k)$ separately can underflow when $\hat{p}_k \approx 0$ ($\ln(0) = -\infty $), whereas the fused log-sum-exp formulation $\ln \hat{p}_k = (z_k - c) - \ln\sum_j e^{z_j - c}$ is numerically stable.
  2. **Clean Gradient Cancellation with One-Hot Targets:** When the target $y \in \{0, 1\}^K$ is a **one-hot encoded vector** ($\sum_{k=1}^K y_k = 1$, with $y_c = 1$ for the true class $c$ and $0$ elsewhere), all terms in $-\sum_{k=1}^K y_k \ln \hat{p}_k$ vanish except the single true-class term $-\ln \hat{p}_c$. Differentiating with respect to logit $z_i$ via the Softmax Jacobian ($\frac{\partial \hat{p}_c}{\partial z_i} = \hat{p}_c(\mathbb{1}[i = c] - \hat{p}_i) $) collapses into the simple vector form:

$$
\frac{\partial \mathcal{L}}{\partial z} = \hat{p} - y \quad \left(\text{i.e., } \frac{\partial \mathcal{L}}{\partial z_i} = \hat{p}_i - y_i \text{ for every class } i\right)
$$

### 5. Two-Layer MLP Backpropagation Equations

For a 2-layer network $x \in \mathbb{R}^d \to z_1 = W_1 x + b_1 \to a_1 = \text{ReLU}(z_1) \to z_2 = W_2 a_1 + b_2 \to \hat{y} = \sigma(z_2) \to \mathcal{L}_{\text{BCE}}(\hat{y}, y)$:

$$
\begin{aligned}
\delta_2 = \frac{\partial \mathcal{L}}{\partial z_2} &= \hat{y} - y && \text{(fused Sigmoid/Softmax + CE gradient)} \\
\frac{\partial \mathcal{L}}{\partial W_2} &= \delta_2 \, a_1^T && \text{(outer product; shape matches } W_2\text{)} \\
\frac{\partial \mathcal{L}}{\partial b_2} &= \delta_2 \\
\frac{\partial \mathcal{L}}{\partial a_1} &= W_2^T \delta_2 && \text{(upstream gradient into layer 1 activation)} \\
\delta_1 = \frac{\partial \mathcal{L}}{\partial z_1} &= (W_2^T \delta_2) \odot \mathbb{1}[z_1 > 0] && \text{(diagonal ReLU Jacobian applied elementwise)} \\
\frac{\partial \mathcal{L}}{\partial W_1} &= \delta_1 \, x^T && \text{(outer product; shape matches } W_1\text{)} \\
\frac{\partial \mathcal{L}}{\partial b_1} &= \delta_1
\end{aligned}
$$

### ELI5

- **Upstream $\times$ Local $=$ Downstream:** Imagine a bucket brigade passing water backward from a fire (the Loss). Each person (layer) only needs to know two things: how much water was handed to them from the person in front (**Upstream Gradient**), and their own personal multiplier (**Local Gradient**). They multiply those two numbers together and hand the result (**Downstream Gradient**) to the person behind them.
- **Diagonal Jacobian for Elementwise ReLU:** If 4 students take an individual test in separate rooms ($a_1 = \text{ReLU}(z_1), \dots, a_4 = \text{ReLU}(z_4) $), Student 1's score depends only on Student 1's effort, not Student 2's effort. In the $4 \times 4$ grid of "who affects whom" (the **Jacobian matrix**), only the diagonal entries $(1, 1), (2, 2), (3, 3), (4, 4)$ are non-zero, and every off-diagonal entry is zero.
- **One-Hot Softmax + Cross-Entropy Simplification:** If the true class is $[0, 1, 0]$ and your model predicts $[0.2, 0.7, 0.1]$, the gradient on the logits after all intermediate terms cancel is simply the difference of the two vectors: $[0.2, 0.7, 0.1] - [0, 1, 0] = [+0.2, -0.3, +0.1]$.

## Worked Examples

### Trace 1: Full Forward and Backward Numerical Pass of a 2-Layer MLP

**Given:**

- Input $x = [0.5, \; 0.3]^T$, True label $y = 1$
- Layer 1: $W_1 = \begin{bmatrix} 1.0 & 0.5 \\ -0.5 & 0.5 \end{bmatrix} \in \mathbb{R}^{2 \times 2}$, $b_1 = [0.1, \; -0.1]^T \in \mathbb{R}^{2 \times 1}$
- Layer 2: $W_2 = [1.0, \; -1.0] \in \mathbb{R}^{1 \times 2}$, $b_2 = 0$

**Step A: Forward Pass**

1. $z_1 = W_1 x + b_1 = [1.0(0.5) + 0.5(0.3) + 0.1, \; -0.5(0.5) + 0.5(0.3) - 0.1]^T = [0.75, \; -0.20]^T$
2. $a_1 = \text{ReLU}(z_1) = [\max(0, 0.75), \; \max(0, -0.20)]^T = [0.75, \; 0.0]^T$
3. $z_2 = W_2 a_1 + b_2 = (1.0)(0.75) + (-1.0)(0.0) + 0 = 0.75$
4. $\hat{y} = \sigma(0.75) = \frac{1}{1 + e^{-0.75}} \approx 0.6792$
5. $\mathcal{L} = -\ln(0.6792) \approx 0.3868$

**Step B: Backward Pass (Reverse Order)**

1. **Output logit gradient $\delta_2$:**

$$
\delta_2 = \frac{\partial \mathcal{L}}{\partial z_2} = \hat{y} - y = 0.6792 - 1.0 = -0.3208
$$

2. **Layer 2 parameter gradients:**

$$
\frac{\partial \mathcal{L}}{\partial W_2} = \delta_2 \, a_1^T = -0.3208 \begin{bmatrix} 0.75 & 0.0 \end{bmatrix} = \begin{bmatrix} -0.2406 & 0.0 \end{bmatrix}, \qquad \frac{\partial \mathcal{L}}{\partial b_2} = -0.3208
$$

3. **Propagate through $W_2$ to $a_1$:**

$$
\frac{\partial \mathcal{L}}{\partial a_1} = W_2^T \delta_2 = \begin{bmatrix}
1.0 \\
-1.0
\end{bmatrix}(-0.3208) = \begin{bmatrix}
-0.3208 \\
+0.3208
\end{bmatrix}
$$

4. **Propagate through Elementwise ReLU Jacobian to $z_1$:**
   Since $z_1 = [0.75, -0.20]^T$, the diagonal ReLU Jacobian has diagonal entries $\mathbb{1}[z_1 > 0] = [1, 0]^T$:

$$
\delta_1 = \frac{\partial \mathcal{L}}{\partial z_1} = \begin{bmatrix}
-0.3208 \\
+0.3208
\end{bmatrix} \odot \begin{bmatrix}
1 \\
0
\end{bmatrix} = \begin{bmatrix}
-0.3208 \\
0.0
\end{bmatrix}
$$

5. **Layer 1 parameter gradients:**

$$
\frac{\partial \mathcal{L}}{\partial W_1} = \delta_1 \, x^T = \begin{bmatrix}
-0.3208 \\
0.0
\end{bmatrix} \begin{bmatrix} 0.5 & 0.3 \end{bmatrix} = \begin{bmatrix}
-0.1604 & -0.0962 \\
0.0 & 0.0
\end{bmatrix}, \qquad
\frac{\partial \mathcal{L}}{\partial b_1} = \begin{bmatrix}
-0.3208 \\
0.0
\end{bmatrix}
$$

### Trace 2: Numerically Stable Softmax + One-Hot Cross-Entropy Gradient

Given raw logits $z = [1001, 1002, 1000]^T$ and one-hot target $y = [0, 1, 0]^T$:

1. **Shift by $\max(z) = 1002$:**

$$
z_{\text{shifted}} = z - 1002 = [-1, \; 0, \; -2]^T
$$

2. **Compute Softmax on shifted logits:**

$$
\begin{aligned}
e^{-1} &\approx 0.3679, \quad e^0 = 1.0000, \quad e^{-2} \approx 0.1353 \implies \text{Sum} = 1.5032 \\
\hat{p} &= \left[\frac{0.3679}{1.5032}, \; \frac{1.0000}{1.5032}, \; \frac{0.1353}{1.5032}\right]^T \approx [0.2447, \; 0.6652, \; 0.0900]^T
\end{aligned}
$$

3. **Fused Gradient $\frac{\partial \mathcal{L}}{\partial z} = \hat{p} - y$:**

$$
\frac{\partial \mathcal{L}}{\partial z} = [0.2447, \; 0.6652, \; 0.0900]^T - [0, \; 1, \; 0]^T = [+0.2447, \; -0.3348, \; +0.0900]^T
$$

### Trace 3: 2-Layer MLP Backpropagation with a Zeroed ReLU Coordinate

**Given:**

- Input: $x = [1.0, \; 0.5]^T$
- Layer 1: $W_1 = \begin{bmatrix} 1.0 & 0.5 \\ -0.5 & 1.0 \end{bmatrix}$, $b_1 = [0, \; 0]^T$
- Layer 2: $W_2 = [1.0, \; -1.0]$, $b_2 = 0$, True label: $y = 1$

1. **Forward Pass:**
   - $z_1 = W_1 x + b_1 = [1.0(1.0) + 0.5(0.5), \; -0.5(1.0) + 1.0(0.5)]^T = [1.25, \; 0]^T$
   - $a_1 = \text{ReLU}(z_1) = [1.25, \; 0]^T$
   - $z_2 = W_2 a_1 + b_2 = 1.0(1.25) + (-1.0)(0) = 1.25$
   - $\hat{y} = \sigma(1.25) \approx 0.7770$, $\mathcal{L} = -\ln(0.7770) \approx 0.2556$
2. **Backward Pass:**
   - $\delta_2 = \hat{y} - y = 0.7770 - 1 = -0.2230$
   - $\frac{\partial \mathcal{L}}{\partial W_2} = \delta_2 \cdot a_1^T = -0.2230 \cdot [1.25, \; 0] = [-0.2788, \; 0]$, $\quad \frac{\partial \mathcal{L}}{\partial b_2} = -0.2230$
   - $\frac{\partial \mathcal{L}}{\partial a_1} = W_2^T \delta_2 = [1.0, \; -1.0]^T (-0.2230) = [-0.2230, \; 0.2230]^T$
   - $\delta_1 = \frac{\partial \mathcal{L}}{\partial z_1} = \frac{\partial \mathcal{L}}{\partial a_1} \odot \mathbb{1}[z_1 > 0] = [-0.2230, \; 0.2230]^T \odot [1, \; 0]^T = [-0.2230, \; 0]^T$ (since $z_{1,2} = 0$ is not $> 0$)
   - $\frac{\partial \mathcal{L}}{\partial W_1} = \delta_1 \cdot x^T = \begin{bmatrix} -0.2230 & -0.1115 \\ 0 & 0 \end{bmatrix}$, $\quad \frac{\partial \mathcal{L}}{\partial b_1} = [-0.2230, \; 0]^T$
3. **Common Pitfalls to Catch:**
   - Always place $\delta$ on the **left** and the transposed activation on the **right** ($\delta_1 x^T$, not $x^T \delta_1$) so the outer-product shape $(2 \times 1) \times (1 \times 2) = (2 \times 2)$ matches $W_1$.
   - When backpropagating through $W_2$, transpose $W_2$ on the **left** ($W_2^T \delta_2 $).
   - Remember that $\mathbb{1}[z_1 > 0]$ zeros out any coordinate where $z_1 \le 0$.

## Practice Questions

**Q1.** Explain the "upstream / local / downstream" gradient framing in backpropagation. How does a single layer compute its parameter gradients and pass gradients backward without knowing the rest of the network's architecture?

> **Answer:** Each layer caches its own inputs during the forward pass and knows how to compute its **local gradient** (the derivative of its own output with respect to its own input and parameters) independently of the rest of the network. During the backward pass, the layer receives the **upstream gradient** ($\frac{\partial \mathcal{L}}{\partial \text{out}} $) from the layer above it and multiplies the upstream gradient by its local gradients (via the chain rule) to produce the **downstream gradient** ($\frac{\partial \mathcal{L}}{\partial \text{in}} $) and its parameter gradients ($\frac{\partial \mathcal{L}}{\partial W} $).

**Q2.** What happens during backpropagation when a tensor in the computational graph branches into two separate downstream paths (such as in a ResNet skip connection $y = F(x) + x$)?

> **Answer:** By the multivariable chain rule, whenever a forward tensor splits into multiple branches, the gradients flowing backward from each separate branch are **added (summed) together** at the branch point. In a ResNet block $y = F(x) + x$, this means $\frac{\partial \mathcal{L}}{\partial x} = \frac{\partial \mathcal{L}}{\partial y}\left(\frac{\partial F(x)}{\partial x} + I\right)$, allowing gradients to flow directly through the $+I$ additive identity path even if $\frac{\partial F(x)}{\partial x}$ vanishes.

**Q3.** Define the Jacobian matrix for a vector-valued function $f: \mathbb{R}^n \to \mathbb{R}^m$, and explain why the Jacobian of an elementwise ReLU layer is a diagonal matrix.

> **Answer:** For $f: \mathbb{R}^n \to \mathbb{R}^m$, the Jacobian $J \in \mathbb{R}^{m \times n}$ is the matrix of all first-order partial derivatives where entry $J_{ij} = \frac{\partial f_i}{\partial x_j}$. For an elementwise activation layer like $a = \text{ReLU}(z)$, each output component $a_i = \max(0, z_i)$ depends **only** on its own corresponding input component $z_i$ and not on any other component $z_j$ ($j \neq i $). Consequently, all off-diagonal entries $\frac{\partial a_i}{\partial z_j}$ ($i \neq j $) are zero, making the Jacobian a diagonal matrix.

**Q4.** Why do practical implementations subtract $\max_j(z_j)$ from the input logits before computing Softmax? Prove briefly that this shift does not change the Softmax output.

> **Answer:** Subtracting $c = \max_j(z_j)$ prevents floating-point overflow when exponentiating large positive logits ($e^{z_k} $), because the shifted logits $z_k - c$ are all $\le 0$ (with the maximum shifted logit equal to $0$, so $e^0 = 1$). Mathematically, $\frac{e^{z_k - c}}{\sum_j e^{z_j - c}} = \frac{e^{-c} e^{z_k}}{e^{-c}\sum_j e^{z_j}} = \frac{e^{z_k}}{\sum_j e^{z_j}}$, as the constant factor $e^{-c}$ cancels out of the numerator and denominator.

**Q5.** Why do deep learning frameworks fuse Softmax and Cross-Entropy into a single operation, and why does one-hot encoding of the target vector $y$ simplify the gradient to $\hat{p} - y$?

> **Answer:** Fusing Softmax and Cross-Entropy avoids numerical instability (such as taking $\ln(0)$ when a softmax probability underflows) and avoids explicitly forming the full $K \times K$ Softmax Jacobian before differentiating the log. When the target $y$ is one-hot encoded (only $y_c = 1$ for the true class $c$ and $y_k = 0$ for $k \neq c$), the cross-entropy sum $-\sum_{k=1}^K y_k \ln \hat{p}_k$ collapses to the single term $-\ln \hat{p}_c$, and differentiating $-\ln \hat{p}_c$ with respect to each logit $z_i$ simplifies cleanly to $\frac{\partial \mathcal{L}}{\partial z_i} = \hat{p}_i - y_i$ (or in vector form, $\hat{p} - y$).

---

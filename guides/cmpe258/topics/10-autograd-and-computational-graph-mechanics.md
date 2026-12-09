# Autograd and Computational Graph Mechanics

> **Final exam weight:** this topic is not named in the instructor's final-exam outline, so it carries no stated weight. It is kept for cumulative review.

<!-- tags: module=unmapped | phase=pre | topic="Cumulative Review" | weight=0% -->

## Overview

Automatic differentiation (`torch.autograd`) is the core engine that powers neural network training in PyTorch. Rather than requiring practitioners to manually derive and code partial derivatives for every layer and loss function, autograd dynamically constructs a directed acyclic graph (DAG) during the forward pass and traverses it in reverse during the backward pass to compute exact gradients via the chain rule. Understanding how leaf tensors, root tensors, gradient accumulation, and vector-Jacobian products (VJPs) operate is essential for debugging training loops, freezing pretrained backbones during transfer learning, and optimizing memory consumption at inference time.

## Key Concepts

### Directed Acyclic Graph (DAG) Topology

In PyTorch's computational graph:

- **Leaves (Input Tensors):** Tensors at the bottom of the graph created directly by the user or module initialization (such as model weights $W$ and biases $b$ with `requires_grad=True`). They are not the result of any tracked operation, so their `.grad_fn` is `None`. During backpropagation, computed gradients accumulate into their `.grad` attribute.
- **Intermediate Nodes:** Tensors produced by operations on tensors that have `requires_grad=True`. Each intermediate tensor stores a reference to the backward function (`.grad_fn`, such as `<AddBackward0>` or `<MmBackward0>`) that records how to compute the local derivative of that operation.
- **Roots (Output Tensors):** The final output tensor(s) at the top of the graph, typically the scalar loss $\mathcal{L}$, on which `.backward()` is invoked to initiate reverse-mode automatic differentiation.

### Forward Pass and Backward Pass Mechanics

1. **Simultaneous Forward Execution:** During the forward pass, autograd performs two actions simultaneously:
   - Executes the requested mathematical operation to compute the output tensor values.
   - Records the operation's local gradient function (`grad_fn`) in the DAG to maintain the backward dependency path.
2. **Propagation of `requires_grad`:** If even a single input tensor to an operation has `requires_grad=True`, the resulting output tensor automatically inherits `requires_grad=True` so that the chain-rule path from root to leaf remains unbroken.
3. **Reverse Traversal (`.backward()`):** Calling `loss.backward()` triggers reverse-mode automatic differentiation starting from the root tensor:
   - Autograd computes local derivatives using each node's `.grad_fn`.
   - It multiplies incoming upstream gradients by local derivatives via the chain rule.
   - It accumulates the resulting gradients into the `.grad` attribute of every leaf tensor.
4. **Graph Recreation:** By default, PyTorch frees the intermediate buffers of the computation graph immediately after `.backward()` finishes to save GPU memory. A fresh DAG is constructed from scratch on the next forward pass.

### Vector-Jacobian Product (VJP)

Suppose a function $y = f(x)$ maps a vector $x \in \mathbb{R}^n$ to a vector $y \in \mathbb{R}^m$. The full Jacobian matrix $J \in \mathbb{R}^{m \times n}$ has entries:

$$
J_{ij} = \frac{\partial y_i}{\partial x_j}
$$

Explicitly forming and storing $J$ for high-dimensional layers is computationally prohibitive. Instead, given an upstream gradient vector $v = \left(\frac{\partial \mathcal{L}}{\partial y}\right)^T \in \mathbb{R}^{m}$, `torch.autograd` acts as an engine for computing the **vector-Jacobian product (VJP)**:

$$
v^T J = \begin{bmatrix} \frac{\partial \mathcal{L}}{\partial y_1} & \cdots & \frac{\partial \mathcal{L}}{\partial y_m} \end{bmatrix}
\begin{bmatrix}
\frac{\partial y_1}{\partial x_1} & \cdots & \frac{\partial y_1}{\partial x_n} \\
\vdots & \ddots & \vdots \\
\frac{\partial y_m}{\partial x_1} & \cdots & \frac{\partial y_m}{\partial x_n}
\end{bmatrix}
= \left(\frac{\partial \mathcal{L}}{\partial x}\right)^T
$$

When `loss` is a scalar ($m = 1 $), calling `loss.backward()` implicitly passes $v = [1.0]$. When calling `.backward(gradient=v)` on a non-scalar tensor, the vector `v` of matching shape must be supplied explicitly.

### Gradient Accumulation and the 5-Step Training Loop

Because PyTorch accumulates gradients into `.grad` via addition (`w.grad += new_grad`) across backward calls (which is useful for RNNs or simulating larger batch sizes via multi-step gradient accumulation), failing to clear gradients corrupts the update direction by mixing old and new gradients. The canonical PyTorch training loop follows five ordered steps:

1. **Forward pass:** `y_hat = model(x)`
2. **Compute loss:** `loss = criterion(y_hat, y)`
3. **Zero gradients:** `optimizer.zero_grad()`
4. **Backward pass:** `loss.backward()`
5. **Optimizer step:** `optimizer.step()`

### Disabling Gradient Tracking and Freezing Parameters

- **Freezing Weights (Finetuning):** Setting `param.requires_grad = False` on pretrained backbone layers excludes them from gradient computation so only the newly attached classifier head is updated, saving memory and backward compute.
- **`torch.no_grad()` and `torch.inference_mode()`:** Context managers used during validation and testing to disable DAG construction and gradient tracking, reducing memory footprint and accelerating inference. Combined with `model.eval()`, which switches layers like Dropout and BatchNorm to evaluation behavior, this forms the standard evaluation protocol.
- **Why Autograd Beats Manual Backprop:** Manually deriving gradients (`grad_w1`, `grad_w2`) is error-prone and breaks whenever the architecture changes, whereas autograd guarantees exact derivatives with zero derivation errors for any composition of differentiable operations.

### ELI5

Imagine baking a cake using a complex recipe, and the final cake tastes too salty. During the forward pass (baking), PyTorch acts like an assistant with a notepad who writes down every single step you took and how much of each ingredient went into each bowl. When you taste the cake and call `loss.backward()`, the assistant reads the notepad from the last step back to the raw ingredients (leaf tensors), calculating exactly how much each raw ingredient contributed to the extra saltiness. Because the assistant adds new notes on top of old sticky notes on each ingredient jar (`.grad`), you have to wipe the sticky notes clean (`optimizer.zero_grad()`) before baking the next test batch.

## Worked Examples

### Example 1: Scalar Computational Graph and Accumulation Trace

Consider a leaf weight $w = 2.0$ (`requires_grad=True`), leaf bias $b = 1.0$ (`requires_grad=True`), input $x = 3.0$ (`requires_grad=False`), and target $y = 10.0$. We compute a squared error loss:

$$
z = w \cdot x + b, \quad \mathcal{L} = (z - y)^2
$$

**Step 1: Forward Pass**

- $u = w \cdot x = 2.0 \cdot 3.0 = 6.0$ (`u.requires_grad` is `True` because $w$ requires grad; `u.grad_fn` is `<MulBackward0>`)
- $z = u + b = 6.0 + 1.0 = 7.0$ (`z.grad_fn` is `<AddBackward0>`)
- $e = z - y = 7.0 - 10.0 = -3.0$ (`e.grad_fn` is `<SubBackward0>`)
- $\mathcal{L} = e^2 = (-3.0)^2 = 9.0$ (`L.grad_fn` is `<PowBackward0>`)

**Step 2: First Backward Pass (`L.backward()`)**

- Root seed: $\frac{\partial \mathcal{L}}{\partial \mathcal{L}} = 1.0$
- Through square: $\frac{\partial \mathcal{L}}{\partial e} = 2e = 2(-3.0) = -6.0$
- Through subtraction: $\frac{\partial \mathcal{L}}{\partial z} = -6.0 \cdot 1 = -6.0$
- Through addition to leaf $b$: $\frac{\partial \mathcal{L}}{\partial b} = \frac{\partial \mathcal{L}}{\partial z} \cdot 1 = -6.0 \implies$ `b.grad` $= -6.0$
- Through multiplication to leaf $w$: $\frac{\partial \mathcal{L}}{\partial w} = \frac{\partial \mathcal{L}}{\partial u} \cdot x = (-6.0) \cdot 3.0 = -18.0 \implies$ `w.grad` $= -18.0$

**Step 3: Effect of Omitting `zero_grad()`**

If we run the exact same forward and backward pass a second time without calling `optimizer.zero_grad()`:

- `w.grad` accumulates: $-18.0 + (-18.0) = -36.0$
- `b.grad` accumulates: $-6.0 + (-6.0) = -12.0$

Calling `optimizer.zero_grad()` resets both `w.grad` and `b.grad` to $0.0$ before the second backward pass so the gradients reflect only the current mini-batch.

### Example 2: Vector-Jacobian Product (VJP) Calculation

Suppose $x = [x_1, x_2]^T = [2.0, 3.0]^T$ (`requires_grad=True`) and $y = [x_1^2 + x_2, \; 3x_1 x_2]^T$.
The Jacobian $J = \frac{\partial y}{\partial x}$ is:

$$
J = \begin{bmatrix}
2x_1 & 1 \\
3x_2 & 3x_1
\end{bmatrix}
= \begin{bmatrix}
4 & 1 \\
9 & 6
\end{bmatrix}
$$

If we call `y.backward(gradient=torch.tensor([1.0, 2.0]))`, autograd computes the VJP $v^T J$ with $v = [1.0, 2.0]^T$:

$$
x.\text{grad}^T = v^T J = \begin{bmatrix} 1.0 & 2.0 \end{bmatrix}
\begin{bmatrix}
4 & 1 \\
9 & 6
\end{bmatrix}
= \begin{bmatrix} 1(4) + 2(9) & 1(1) + 2(6) \end{bmatrix}
= \begin{bmatrix} 22.0 & 13.0 \end{bmatrix}
$$

## Practice Questions

**Q1.** In PyTorch's autograd DAG, what is the difference between a leaf tensor and a root tensor, and where are parameter gradients stored after `.backward()`?

> **Answer:** Leaf tensors are the user-created input tensors at the bottom of the graph (such as model weights and biases initialized with `requires_grad=True`) that have `grad_fn=None`. Root tensors are the final output tensors at the top of the graph (typically the scalar loss) from which `.backward()` initiates reverse traversal. After `.backward()` runs, gradients are accumulated into the `.grad` attribute of the leaf tensors, while intermediate tensors do not retain their `.grad` values by default unless `.retain_grad()` is explicitly called.

**Q2.** Explain why PyTorch accumulates gradients into `.grad` by default instead of overwriting them, and state one practical training scenario where this default behavior is advantageous.

> **Answer:** Accumulating gradients by default allows multiple backward paths or multiple mini-batches to contribute additively to the same parameter's total gradient before a weight update occurs. This is directly useful for **gradient accumulation** when GPU memory is too small to fit a large target batch size (e.g., batch size 64): a practitioner can run 4 forward and backward passes with mini-batch size 16 without zeroing gradients, and then call `optimizer.step()` and `optimizer.zero_grad()` once every 4 steps.

**Q3.** Given a vector-valued function $y = f(x)$ where $x \in \mathbb{R}^{1000}$ and $y \in \mathbb{R}^{500}$, why does PyTorch's `.backward(v)` compute a vector-Jacobian product $v^T J$ rather than computing the Jacobian $J$ first?

> **Answer:** Forming the full $500 \times 1000$ Jacobian matrix requires computing and storing $500{,}000$ partial derivatives at that single layer. In deep learning, the ultimate objective is a scalar loss $\mathcal{L}$, meaning the upstream gradient entering the layer is a single row vector $v^T = \frac{\partial \mathcal{L}}{\partial y} \in \mathbb{R}^{1 \times 500}$. Computing the vector-Jacobian product $v^T J \in \mathbb{R}^{1 \times 1000}$ directly via reverse-mode AD propagates the $1 \times 500$ vector to a $1 \times 1000$ vector in a single pass without ever materializing the $500 \times 1000$ matrix in memory.

**Q4.** During model evaluation, a student uses `model.eval()` but forgets `with torch.no_grad():` (or `torch.inference_mode()`). Will the model's predictions be wrong, or what negative consequence will occur?

> **Answer:** The numerical predictions will still be correct because `model.eval()` properly switches Dropout and BatchNorm into evaluation mode. However, because `torch.no_grad()` (or `torch.inference_mode()`) was omitted, PyTorch will still build the full computational DAG and store all intermediate activation tensors required for backpropagation during the evaluation forward pass. This wastes substantial GPU memory (often causing out-of-memory errors on validation batches) and slows down inference computation.

**Q5.** Suppose Tensor `a` has `requires_grad=True` and Tensor `b` has `requires_grad=False`. If we compute `c = a * b`, what is `c.requires_grad`, and why?

> **Answer:** `c.requires_grad` is `True`. PyTorch propagates the `requires_grad=True` property forward through any differentiable operation if at least one of its inputs requires gradients. Because `c` depends on `a`, any downstream loss computed from `c` will depend on `a` via the chain rule, so autograd must track `c` and record `<MulBackward0>` on `c.grad_fn` to allow gradients to flow back to `a`.

---

# Deep Learning Frameworks and PyTorch

> **Final exam weight:** this topic is not named in the instructor's final-exam outline, so it carries no stated weight. It is kept for cumulative review.

<!-- tags: module=unmapped | phase=pre | topic="Cumulative Review" | weight=0% -->

## Overview

Modern deep learning research and production engineering depend on software frameworks that automate tensor computation on hardware accelerators (GPUs/TPUs) and compute gradients automatically via reverse-mode automatic differentiation. This topic surveys the major deep learning frameworks (PyTorch, TensorFlow 1.x vs. 2.0, JAX, and Apple MLX), explains the fundamental architectural distinction between static ("define-and-run") and dynamic ("define-by-run") computation graphs, details how PyTorch's `autograd` engine executes backpropagation, and establishes the canonical 5-step PyTorch training and evaluation workflow.

## Key Concepts

### 1. Static vs. Dynamic Computation Graphs

| Graph Paradigm | Mechanism | Examples & Engineering Tradeoffs |
| :--- | :--- | :--- |
| **Static Computation Graph ("Define-and-Run")** | The entire computational graph structure must be declared, specified symbolically, and compiled **before** any data is run through it in a session. | **TensorFlow 1.x**. Enables whole-graph optimization Ahead-of-Time, but makes debugging difficult (errors occur inside compiled sessions rather than line-by-line Python) and makes data-dependent control flow rigid. |
| **Dynamic Computation Graph ("Define-by-Run" / Eager Execution)** | The computational graph is built **on the fly** as forward-pass Python operations execute. A fresh graph is constructed on each forward iteration. | **PyTorch** and **TensorFlow 2.0** (which shifted from TF 1.x's static graphs to eager execution with tightly integrated **Keras**). Allows native Python control flow (`if/else`, `for`/`while` loops depending on runtime tensor values) and direct inspection with standard Python debuggers (`pdb`, `print`). |

### 2. Survey of Major Deep Learning Frameworks

- **PyTorch:**
  - **Origin and Governance:** Originated at **Meta (Facebook) AI** (evolving from the Lua-based Torch library). In 2022, governance was transferred to the **PyTorch Foundation** under the **Linux Foundation** to ensure neutral, open-source stewardship.
  - **Core Design:** Imperative, Pythonic tensor library (`torch.Tensor`) with GPU acceleration and dynamic define-by-run `autograd`.
- **TensorFlow (1.x to 2.0 Shift):**
  - Created at Google Brain. While **TensorFlow 1.x** relied on static computation graphs (`tf.Session`), **TensorFlow 2.0** made a major design shift to **eager execution (define-by-run)** by default and incorporated **Keras** as its high-level model-building API.
- **JAX:**
  - Developed at Google Research. Provides composable function transformations for **NumPy-style Python code**, most notably:
    1. **Automatic Differentiation (`grad`):** Differentiates native Python/NumPy functions.
    2. **Automatic Vectorization (`vmap`):** Maps functions across batch dimensions automatically.
    3. **Just-In-Time Compilation (`jit` via XLA):** Compiles Python/NumPy functions to run at high speed on **GPUs and TPUs**.
- **Apple MLX:**
  - An array framework designed specifically for machine learning on **Apple silicon** (unified memory architecture).
  - Provides a familiar **NumPy-like Python API** alongside a full **C++ API**, closely following design idioms from PyTorch and JAX.

### 3. PyTorch `autograd` (Reverse-Mode Automatic Differentiation)

- **Role in Training:** When a tensor is created with `requires_grad=True` (such as all parameters inside `nn.Module`), PyTorch's `autograd` engine automatically tracks every mathematical operation performed on that tensor during the forward pass, dynamically constructing a directed acyclic graph (DAG) whose nodes are function objects (`grad_fn`).
- **Triggering Backpropagation:** Calling `loss.backward()` traverses this dynamic graph in reverse from the scalar `loss` back to the leaf parameter tensors, applying the chain rule (multiplying upstream gradients by local derivatives) and accumulating the resulting gradients into each parameter's `.grad` attribute.
- **Common Failure Modes in PyTorch Training Loops:**
  1. **Forgetting `optimizer.zero_grad()`:** Because PyTorch **accumulates** (adds) gradients into `.grad` on every `.backward()` call, failing to zero gradients at the start of each mini-batch step corrupts the current step's gradient with previous batches' gradients.
  2. **Tracking Gradients During Evaluation:** Running validation or inference without `with torch.no_grad():` (or `@torch.no_grad()`) wastes GPU memory and compute by building an unnecessary `autograd` graph that will never have `.backward()` called on it.

### 4. The Canonical 5-Step PyTorch Workflow

A standard 5-stage workflow governs developing and deploying models in PyTorch:

$$
\begin{aligned}
\text{Step 1: Prepare and Load Data} &\longrightarrow \text{Collect data, convert to tensors, wrap in } \texttt{Dataset} \text{ and } \texttt{DataLoader} \\
\text{Step 2: Design / Build the Model} &\longrightarrow \text{Subclass } \texttt{nn.Module}\text{, define layers in } \texttt{\_\_init\_\_} \text{ and forward pass in } \texttt{forward()} \\
\text{Step 3: Train the Model} &\longrightarrow \text{Pick loss function and optimizer; run forward } \to \text{ loss } \to \texttt{zero\_grad} \to \texttt{backward} \to \texttt{step} \\
\text{Step 4: Evaluate the Model} &\longrightarrow \text{Switch to } \texttt{model.eval()} \text{ + } \texttt{torch.no\_grad()} \text{ and compute test metrics} \\
\text{Step 5: Save and Load the Model} &\longrightarrow \text{Persist learned weights via } \texttt{torch.save(model.state\_dict(), path)} \text{ for inference}
\end{aligned}
$$

### ELI5

- **Static Graph (TF 1.x) vs. Dynamic Graph (PyTorch / TF 2.0):**
  - A **Static Graph** is like submitting architectural blueprints for a factory before a single brick is laid. Once the concrete is poured (compiled), every item must go down the exact same conveyor belt, and if a machine jams inside, you cannot easily step in with a flashlight.
  - A **Dynamic Graph (Define-by-Run)** is like leaving a trail of breadcrumbs (`autograd`) as you walk through a maze in real time. At every intersection, you can use normal Python `if/else` statements to pick a different path depending on the data, and when you reach the end (`loss.backward()`), you follow your exact breadcrumb trail backward to update the weights.
- **Autograd:** Instead of forcing you to derive $\frac{\partial \mathcal{L}}{\partial W_1}$ on paper for a 100-layer network, `autograd` watches every addition and matrix multiply you perform in the forward pass, remembers the local derivative formula for each step, and runs the chain rule automatically when you call `.backward()`.

## Worked Examples

### Trace 1: Tracing PyTorch's Dynamic `autograd` Graph and the 5-Step Workflow in Code

Suppose we evaluate a single scalar neuron $z = w \cdot x + b$ with squared error $\mathcal{L} = (z - y)^2$ where $x = 2.0, w = 3.0, b = 1.0, y = 5.0$:

```python
import torch

# Forward pass: PyTorch dynamically builds the computation graph on the fly
x = torch.tensor(2.0)
y = torch.tensor(5.0)
w = torch.tensor(3.0, requires_grad=True)
b = torch.tensor(1.0, requires_grad=True)

z = w * x + b          # z = 3.0 * 2.0 + 1.0 = 7.0 (recorded grad_fn: AddBackward0)
loss = (z - y) ** 2    # loss = (7.0 - 5.0)^2 = 4.0 (recorded grad_fn: PowBackward0)

# Backward pass: autograd traverses graph in reverse via chain rule
loss.backward()
```

Let us verify the exact numbers `autograd` places into `w.grad` and `b.grad`:

1. **Upstream gradient from loss to $z$:**

$$
\frac{\partial \mathcal{L}}{\partial z} = 2(z - y) = 2(7.0 - 5.0) = 4.0
$$

2. **Parameter gradients via chain rule:**

$$
\begin{aligned}
\texttt{w.grad} &= \frac{\partial \mathcal{L}}{\partial z} \cdot \frac{\partial z}{\partial w} = 4.0 \times x = 4.0 \times 2.0 = 8.0 \\
\texttt{b.grad} &= \frac{\partial \mathcal{L}}{\partial z} \cdot \frac{\partial z}{\partial b} = 4.0 \times 1.0 = 4.0
\end{aligned}
$$

If we now run a standard PyTorch training step with learning rate $\eta = 0.1$:

```python
# Inside a canonical training loop:
# 1. Forward pass: preds = model(x); loss = criterion(preds, y)
# 2. Zero old gradients: optimizer.zero_grad()
# 3. Backward pass: loss.backward()
# 4. Update weights: optimizer.step() -> w <- 3.0 - 0.1 * 8.0 = 2.2, b <- 1.0 - 0.1 * 4.0 = 0.6
```

## Practice Questions

**Q1.** What was the major architectural design shift between TensorFlow 1.x and TensorFlow 2.0, and how does a "dynamic computation graph" (define-by-run) differ from a static graph?

> **Answer:** TensorFlow 1.x used a **static computation graph** (define-and-run), where the entire graph had to be specified and compiled before running data through it. **TensorFlow 2.0** shifted to **eager execution (define-by-run)** by default and integrated Keras closely. In a dynamic computation graph (used by PyTorch and TF 2.0), the graph is built on the fly as forward operations execute, allowing the graph structure to change between iterations using standard Python control flow (`if/else`, loops) and making debugging with standard Python tools straightforward.

**Q2.** Which company originally developed PyTorch, and what major governance transition did PyTorch undergo in 2022?

> **Answer:** PyTorch originated at **Meta (Facebook) AI**. In 2022, its governance was transferred to the **PyTorch Foundation**, which operates under the neutral **Linux Foundation**.

**Q3.** Explain the role of PyTorch's `autograd` system during the forward pass and the backward pass.

> **Answer:** During the **forward pass**, `autograd` automatically tracks all operations performed on tensors that have `requires_grad=True`, dynamically building a directed computation graph that records how outputs were computed from inputs. During the **backward pass** (triggered by calling `loss.backward()`), `autograd` traverses this graph in reverse and automatically computes the gradients of the loss with respect to all tracked parameters via reverse-mode automatic differentiation (the chain rule).

**Q4.** Compare the distinguishing features and target ecosystems of **JAX** and **Apple MLX**.

> **Answer:** **JAX** (from Google) provides composable transformations for Python/NumPy-style code, specifically automatic differentiation (`grad`), vectorization (`vmap`), and Just-In-Time (`jit`) compilation via XLA targeting **GPUs and TPUs**. **Apple MLX** provides a NumPy-like Python API alongside a C++ API specifically designed for machine learning on **Apple hardware** (Apple silicon unified memory).

**Q5.** List the 5 steps of the canonical PyTorch workflow in their correct sequential order.

> **Answer:**
> 1. **Prepare and load data** (build `Dataset` and `DataLoader` pipelines).
> 2. **Design / build the model** (subclass `nn.Module` and define `forward`).
> 3. **Train the model** (define loss and optimizer; loop over forward pass, loss computation, `zero_grad()`, `backward()`, and `step()`).
> 4. **Evaluate the model** (test on unseen validation/test data under `model.eval()` and `torch.no_grad()`).
> 5. **Save and load the model** (persist the trained `state_dict` for deployment/inference).

---

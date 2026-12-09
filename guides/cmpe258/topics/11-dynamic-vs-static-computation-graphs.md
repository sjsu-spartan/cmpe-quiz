# Dynamic vs Static Computation Graphs

> **Final exam weight:** this topic is not named in the instructor's final-exam outline, so it carries no stated weight. It is kept for cumulative review.

<!-- tags: module=unmapped | phase=pre | topic="Cumulative Review" | weight=0% -->

## Overview

Deep learning frameworks fall into two historical paradigms for representing and executing neural network computation graphs: **define-and-run (static graphs)**, exemplified by TensorFlow 1.x, Theano, Caffe, and CNTK, and **define-by-run (dynamic graphs)**, pioneered at scale by PyTorch (following Chainer). Understanding how PyTorch uses a reverse-mode automatic differentiation "tape recorder" to construct a fresh graph on every forward pass explains why models with input-dependent control flow, variable-length sequences, and Pythonic debugging work seamlessly in PyTorch.

## Key Concepts

### Static Graphs (Define-and-Run)

In a classic static-graph framework (TensorFlow 1.x, Theano, Caffe, CNTK):

1. **Declaration Phase:** The developer defines symbolic placeholders and constructs the entire computation graph architecture ahead of time before any data is fed into the network.
2. **Compilation and Reuse:** The framework compiles and optimizes this fixed graph structure once, then repeatedly feeds mini-batches through the exact same frozen graph topology.
3. **Limitation:** Because the graph has a static view of the computation, changing how the network behaves at runtime (or using native Python `if/else` conditionals and `while` loops that depend on tensor values) is not directly possible; modifying the network topology requires rebuilding the graph from scratch.

### Dynamic Graphs (Define-by-Run)

In PyTorch's dynamic-graph paradigm:

1. **Tape-Based Recording:** PyTorch uses reverse-mode automatic differentiation implemented like a "tape recorder." As native Python code executes tensor operations during the forward pass, the tape records the exact sequence of operations that actually occurred on that specific pass.
2. **Replay on Backward:** Calling `.backward()` rewinds and replays the tape in reverse to compute gradients for the exact path taken during that forward pass.
3. **Recreated Every Iteration:** After `.backward()` finishes, the tape is discarded and a brand-new DAG is constructed on the next forward pass with zero lag or recompilation overhead when changing behavior.
4. **Historical Note:** Reverse-mode automatic differentiation is not unique to PyTorch, but PyTorch provided one of the fastest C++ implementations of tape-based dynamic graphs.

### Control Flow and Differentiability Requirements

Because the computation graph is built on the fly during each forward pass, a PyTorch `nn.Module` can include arbitrary Python control flow (`if`, `else`, `for`, `while`) conditioned on runtime properties of the input tensor `x` (such as `if x.mean() > 0:` or looping a variable number of times):

- **Structural Flexibility:** Pass 1 might execute a `ReLU` branch while Pass 2 executes a `tanh` branch, producing two structurally different DAGs across consecutive iterations.
- **Differentiability Constraint:** For the model to remain trainable end-to-end via backpropagation, **the operations executed inside whichever branch is taken must be differentiable PyTorch tensor operations**. If a branch converts tensors to NumPy arrays or uses non-differentiable step operations, the autograd tape breaks and gradients cannot flow past that point.

### Trade-offs Between Dynamic and Static Graphs

| Dimension | Dynamic Graph (PyTorch Define-by-Run) | Static Graph (TF 1.x / Theano Define-and-Run) |
| :--- | :--- | :--- |
| **Graph Construction** | Built on-the-fly during every forward pass | Defined and compiled once prior to execution |
| **Control Flow** | Native Python `if/else` and loops based on runtime tensor data | Requires special symbolic ops (`tf.cond`, `tf.while_loop`) or full graph rebuild |
| **Debugging** | Standard Python debuggers (`pdb`, `print`) inspect live tensor values | Harder; errors occur inside compiled session execution |
| **Overhead** | Rebuilds the DAG metadata on every iteration | Zero graph-building overhead per iteration; amenable to whole-graph compiler fusion |

### ELI5

A **static computation graph** is like building a physical train track out of steel rails before the train ever leaves the station: once the track is bolted down, trains can run along that exact route very quickly, but if the driver sees bad weather and wants to take a detour, you have to tear up the rails and build a new track from scratch. A **dynamic computation graph** (PyTorch) is like driving an off-road car with a GPS tracker recording your trail: at every intersection (`if/else`), you can steer left or right based on live traffic (`x.mean() > 0`), and when it is time to return home (`.backward()`), you follow your recorded GPS breadcrumb trail in reverse for whichever route you just drove.

## Worked Examples

### Tracing a Conditional Dynamic Graph Across Two Iterations

Consider the following `ConditionalModel` with data-dependent branching:

```python
class ConditionalModel(nn.Module):
    def __init__(self):
        super().__init__()
        self.linear = nn.Linear(1, 1, bias=False)  # weight w = 2.0

    def forward(self, x):
        z = self.linear(x)
        if x.mean() > 0:
            return torch.relu(z)
        else:
            return torch.tanh(z)
```

Suppose the single weight is initialized to $w = 2.0$.

**Iteration 1: Input $x^{(1)} = [0.5]$**

1. **Forward Pass:**
   - $z = w \cdot x^{(1)} = 2.0 \cdot 0.5 = 1.0$ (`grad_fn=<MmBackward0>`)
   - Condition `x.mean() > 0` evaluates to `0.5 > 0` (`True`).
   - The `if` branch executes: $y = \text{ReLU}(1.0) = 1.0$ (`grad_fn=<ReluBackward0>`).
   - **DAG built for Iteration 1:** $w \to (\text{Linear}) \to z \to (\text{ReLU}) \to y$.
2. **Backward Pass (`y.backward()`):**
   - Replays the Iteration 1 tape through `<ReluBackward0>` ($\text{ReLU}'(1.0) = 1.0 $) and `<MmBackward0>` ($\frac{\partial z}{\partial w} = x^{(1)} = 0.5 $):

$$
\frac{\partial y}{\partial w} = 1.0 \cdot 0.5 = 0.5
$$

**Iteration 2: Input $x^{(2)} = [-0.5]$ (after `zero_grad()`)**

1. **Forward Pass:**
   - $z = w \cdot x^{(2)} = 2.0 \cdot (-0.5) = -1.0$ (`grad_fn=<MmBackward0>`)
   - Condition `x.mean() > 0` evaluates to `-0.5 > 0` (`False`).
   - The `else` branch executes: $y = \tanh(-1.0) \approx -0.7616$ (`grad_fn=<TanhBackward0>`).
   - **DAG built for Iteration 2:** $w \to (\text{Linear}) \to z \to (\text{Tanh}) \to y$.
2. **Backward Pass (`y.backward()`):**
   - Replays the Iteration 2 tape through `<TanhBackward0>` ($1 - \tanh^2(-1.0) \approx 1 - 0.5800 = 0.4200 $) and `<MmBackward0>` ($\frac{\partial z}{\partial w} = x^{(2)} = -0.5 $):

$$
\frac{\partial y}{\partial w} = 0.4200 \cdot (-0.5) = -0.2100
$$

Even though Iteration 1 and Iteration 2 executed different activation functions and produced different graph structures, autograd computed the exact gradient for the path taken in each pass without requiring any graph recompilation.

## Practice Questions

**Q1.** Contrast how a computation graph is constructed and executed in a dynamic framework (PyTorch) versus a classic static framework (such as TensorFlow 1.x or Caffe).

> **Answer:** In a static framework (define-and-run), the user defines the symbolic graph structure once upfront, compiles it, and repeatedly feeds data through that fixed structure; altering the network's behavior requires rebuilding the graph from scratch. In a dynamic framework (define-by-run), no graph is pre-compiled; instead, the DAG is constructed on the fly during each forward pass as a "tape recorder" logs operations as they execute, and the graph is discarded after `.backward()` and rebuilt fresh on the next iteration.

**Q2.** In the `ConditionalModel` example where `forward(x)` branches on `if x.mean() > 0:`, what requirement must the operations inside both branches satisfy for the model to remain trainable end-to-end?

> **Answer:** The operations executed inside whichever branch is taken (`if` or `else`) must be **differentiable PyTorch operations** operating on tensors with gradient tracking enabled. While the Python boolean condition (`x.mean() > 0`) selects which subgraph is recorded onto the autograd tape, gradients must be able to flow backward through all operations along that chosen subgraph during `.backward()`.

**Q3.** Does using a conditional `if/else` statement in `forward()` mean PyTorch precomputes both branches during the forward pass so it can differentiate them? Explain why or why not.

> **Answer:** No. Because PyTorch builds the graph dynamically (define-by-run), Python evaluates the `if` condition using the live runtime tensor value and executes **only** the branch that evaluates to true. Only the operations actually executed in that branch are added to the DAG for that iteration, and `.backward()` differentiates only that active branch.

**Q4.** Name four historical frameworks that exemplify a static computation graph paradigm in contrast to PyTorch's dynamic tape-based system.

> **Answer:** **TensorFlow (1.x), Theano, Caffe, and CNTK** exemplify the static computation graph ("define-and-run") paradigm where the network structure is declared once and reused across iterations.

**Q5.** What is the primary trade-off between PyTorch's dynamic graph recreation on every iteration and a static graph's single upfront compilation?

> **Answer:** Dynamic graphs provide maximum flexibility, native support for data-dependent control flow (loops, conditionals, variable-length inputs), and effortless line-by-line debugging with zero lag when changing network behavior, at the cost of CPU/framework overhead from reconstructing the DAG nodes on every forward pass. Static graphs sacrifice runtime structural flexibility and ease of debugging in exchange for eliminating per-iteration graph construction overhead and enabling ahead-of-time whole-graph compiler optimizations.

---

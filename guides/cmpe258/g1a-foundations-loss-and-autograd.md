## Group 1A: Foundations, Loss Functions, Backpropagation, and PyTorch

Covers Parts 01 to 13 (Weeks 1 to 4).

### Probabilistic Objectives and Activations

- **MLE to MSE:** Maximizing Gaussian log-likelihood with constant variance $\sigma^2$ reduces directly to minimizing Mean Squared Error (MSE).
- **Softmax + Cross-Entropy:** Converts logits $z$ to probabilities $p_k = e^{z_k} / \sum_j e^{z_j}$; the gradient w.r.t. logits simplifies cleanly to $\frac{\partial L}{\partial z} = \hat{y} - y$.
- **Swish, GLU, and SwiGLU:** SwiGLU gates a linear projection with SiLU/Swish (`SwiGLU(x) = Swish(xW) * (xV)`), used widely in modern LLM FFNs (3 projections instead of 2, requiring smaller hidden width for matched params).

### Backpropagation and PyTorch Autograd

- **Chain Rule and Jacobians:** Backprop propagates upstream sensitivities $\delta_l = (W_{l+1}^T \delta_{l+1}) \odot \sigma'(z_l)$ and computes weight gradients via outer products $\nabla_{W_l} L = \delta_l a_{l-1}^T$.
- **Dynamic Computation Graphs:** PyTorch builds the DAG on the fly per forward pass; gradients **accumulate** in `.grad`, so `optimizer.zero_grad()` is mandatory before each `.backward()`.
- **PyTorch Loss Pitfalls:**
  - `nn.CrossEntropyLoss` expects **raw logits** (combines `LogSoftmax + NLLLoss`); never apply `Softmax` beforehand.
  - `nn.BCEWithLogitsLoss` fuses Sigmoid + BCE via log-sum-exp for numerical stability.
  - `SmoothL1Loss` behaves quadratically near zero ($|x| < \beta$) and linearly for large outliers.

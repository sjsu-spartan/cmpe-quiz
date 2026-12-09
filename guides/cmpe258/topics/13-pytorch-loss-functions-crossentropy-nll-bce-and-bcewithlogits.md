# PyTorch Loss Functions - CrossEntropy, NLL, BCE, and BCEWithLogits

> **Final exam weight:** Module 1, Pre-Midterm Deep Learning Foundations: **25% of the exam** (pre-midterm), the instructor's figure. Topic: Optimization, regularization, and losses, about **8.3% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M1 | phase=pre | topic="Optimization, regularization, and losses" | weight=25.0% -->

## Overview

Classification tasks require loss functions that measure the divergence between a model's predicted class probability distribution and the true target labels. In PyTorch, the four primary classification losses are **`nn.CrossEntropyLoss`** and **`nn.NLLLoss`** (for multi-class classification) and **`nn.BCELoss`** and **`nn.BCEWithLogitsLoss`** (for binary and multi-label classification). A recurring principle in practical PyTorch engineering is matching each loss function to the exact format of the network's output layer (raw unnormalized logits vs. probabilities vs. log-probabilities) to preserve numerical stability and avoid redundant or broken activation layers.

## Key Concepts

### Why Cross-Entropy / Negative Log-Likelihood Instead of MSE?

1. **High-Confidence Wrong Predictions:** Cross-entropy applies a logarithmic penalty $-\ln(\hat{p}_y)$. As the predicted probability $\hat{p}_y$ assigned to the true class $y$ approaches $0$ (meaning an incorrect prediction made with high confidence), $-\ln(\hat{p}_y) \to +\infty$. This creates a strong corrective gradient, whereas squared error penalizes wrong predictions much more weakly and can suffer from vanishing gradients when paired with saturating sigmoids/softmaxes.
2. **Why NEGATIVE Log-Likelihood?** Valid probabilities lie in $(0, 1)$, where $\ln(p) < 0$. Negating the log-probability yields a positive loss value $\mathcal{L} = -\ln(p) \in (0, \infty)$ where $\mathcal{L} \to 0$ as $p \to 1$. Minimizing the negative log-likelihood is mathematically equivalent to Maximum Likelihood Estimation (maximizing the probability assigned to the correct class). A lower NLL/CrossEntropy loss means the model assigns **higher** probability to the correct class.

### Multi-Class Classification: `nn.CrossEntropyLoss` vs. `nn.NLLLoss`

#### 1. `nn.CrossEntropyLoss`

- **Expected Input:** Raw, unnormalized **logits** $z \in \mathbb{R}^{N \times C}$ for $C$ classes (do NOT pass through `Softmax` or `LogSoftmax` beforehand; logits do not need to be positive or sum to $1$).
- **Expected Target:** Class indices $y \in \{0, 1, \dots, C - 1\}^N$ (or class probabilities).
- **Internal Operation:** `nn.CrossEntropyLoss` automatically combines `nn.LogSoftmax` and `nn.NLLLoss` in a single numerically stable fused operation:

$$
\ell(x, y) = -\ln \left( \frac{\exp(x_y)}{\sum_{c=1}^C \exp(x_c)} \right) = -x_y + \ln \left( \sum_{c=1}^C \exp(x_c) \right)
$$

- **Distribution Awareness:** Because `CrossEntropyLoss` internally computes softmax over **all** class logits before taking the negative log of the correct class, it implicitly accounts for the relative magnitudes of all logits across the entire distribution.

#### 2. `nn.NLLLoss` (Negative Log Likelihood Loss)

- **Expected Input:** **Log-probabilities** $\log \hat{p} \in \mathbb{R}^{N \times C}$, typically obtained by placing an `nn.LogSoftmax(dim=1)` layer at the end of the network.
- **Internal Operation:** `nn.NLLLoss` does **not** compute softmax or logarithms; it simply indexes the log-probability corresponding to the target class $y_n$ and negates it:

$$
\ell(x, y_n) = -w_{y_n} x_{n, y_n}
$$

- **Mathematical Equivalence:** Passing raw logits into `nn.CrossEntropyLoss()` is mathematically equivalent to passing raw logits through `nn.LogSoftmax()` followed by `nn.NLLLoss()`. Practitioners usually prefer `nn.CrossEntropyLoss()` to avoid adding an extra `LogSoftmax` layer to the model.
- **Class Imbalance (`weight` argument):** Both `CrossEntropyLoss` and `NLLLoss` accept a 1D tensor `weight` of length $C$ that scales the loss contribution of each class, which is useful when training on unbalanced multi-class datasets.

### Binary and Multi-Label Classification: `nn.BCELoss` vs. `nn.BCEWithLogitsLoss`

#### 1. `nn.BCELoss` (Binary Cross Entropy)

- **Expected Input:** **Probabilities** $\hat{p} \in [0, 1]$ (already passed through a `Sigmoid` activation layer).
- **Expected Target:** Float targets $y \in \{0.0, 1.0\}$ (or soft targets in $[0, 1]$) of the exact same shape as the input.
- **Formula (per element $n$):**

$$
\ell_n = -\left[ y_n \ln(\hat{p}_n) + (1 - y_n) \ln(1 - \hat{p}_n) \right]
$$

- **Pitfall:** Passing raw unbounded logits into `nn.BCELoss` violates the $[0, 1]$ domain of $\ln(\hat{p}_n)$ and $\ln(1 - \hat{p}_n)$, producing invalid negative losses or `NaN` values.

#### 2. `nn.BCEWithLogitsLoss`

- **Expected Input:** Raw, unnormalized **logits** $z \in \mathbb{R}$ (a single output value per binary decision, with **no** preceding `Sigmoid` layer).
- **Internal Operation and Numerical Stability:** Fuses a `Sigmoid` layer and `BCELoss` into a single layer using the **log-sum-exp trick**:

$$
\ell_n = -\left[ y_n \ln \sigma(z_n) + (1 - y_n) \ln(1 - \sigma(z_n)) \right] = \max(z_n, 0) - z_n y_n + \ln\left(1 + e^{-\lvert z_n \rvert}\right)
$$

This avoids numerical underflow/overflow when $\lvert z_n \rvert$ is large, making it strictly more numerically stable than a separate `nn.Sigmoid()` followed by `nn.BCELoss()`.

- **Clean Gradient Simplification:** When combining Sigmoid + BCE (`BCEWithLogitsLoss`), the derivative of the loss with respect to the logit $z_n$ simplifies cleanly to:

$$
\frac{\partial \ell_n}{\partial z_n} = \sigma(z_n) - y_n = \hat{p}_n - y_n
$$

- **Positive Class Weighting (`pos_weight`):** Accepts `pos_weight` ($p_c $) to scale the positive target term $-p_c y_n \ln \sigma(z_n)$. Setting `pos_weight > 1` increases **recall** (penalizing false negatives more heavily), whereas setting `pos_weight < 1` increases **precision** (penalizing false positives more heavily).

### Summary Comparison Table

| Loss Function | Primary Use Case | Output Format from Model | Activation Applied Internally | Class Imbalance Arg |
| :--- | :--- | :--- | :--- | :--- |
| `nn.CrossEntropyLoss` | Multi-class classification ($C \ge 2$ outputs) | Raw logits ($C$ values per sample) | `LogSoftmax` + `NLLLoss` | `weight` (1D tensor of size $C$) |
| `nn.NLLLoss` | Multi-class classification | Log-probabilities (after `LogSoftmax`) | None (negates target entry) | `weight` (1D tensor of size $C$) |
| `nn.BCELoss` | Binary / multi-label classification | Probabilities in $[0, 1]$ (after `Sigmoid`) | None | `weight` (per-element rescale) |
| `nn.BCEWithLogitsLoss` | Binary / multi-label ($1$ output per binary task) | Raw logit ($1$ value per binary decision) | `Sigmoid` + `BCELoss` (log-sum-exp stable) | `pos_weight` ($> 1$ boosts recall, $< 1$ boosts precision) |

### ELI5

Think of raw **logits** as uncalibrated exam scores that can be any positive or negative number (like $-15$ or $+42$), and **probabilities** as percentages between $0\%$ and $100\%$:

- **`BCELoss`** and **`NLLLoss`** are picky cashiers who demand that you convert your raw scores into percentages (`Sigmoid`) or log-percentages (`LogSoftmax`) *before* you walk up to the counter; if you hand `BCELoss` a raw score of $-5$, the calculator crashes trying to take the logarithm of a negative number.
- **`BCEWithLogitsLoss`** and **`CrossEntropyLoss`** are all-in-one kiosks: you hand them your raw scores directly, and they run the probability conversion and loss calculation together inside one step using `log-sum-exp` algebra so numbers never overflow or round off to zero.

## Worked Examples

### Example 1: `CrossEntropyLoss` vs. `LogSoftmax` + `NLLLoss` on a 3-Class Sample

Suppose a 3-class classifier outputs raw logits $z = [2.0, \; 1.0, \; 0.1]$ for a single sample whose ground-truth class index is $y = 0$.

**Step 1: Softmax Probabilities $\hat{p}$**

- $\exp(z) = [e^{2.0}, \; e^{1.0}, \; e^{0.1}] \approx [7.3891, \; 2.7183, \; 1.1052]$
- Sum of exponentials: $\sum_{c=0}^2 \exp(z_c) \approx 7.3891 + 2.7183 + 1.1052 = 11.2126$
- Softmax probabilities:

$$
\hat{p} = \left[ \frac{7.3891}{11.2126}, \; \frac{2.7183}{11.2126}, \; \frac{1.1052}{11.2126} \right] \approx [0.6590, \; 0.2424, \; 0.0986]
$$

**Step 2: Log-Probabilities (`LogSoftmax`)**

- $\log \hat{p} = [\ln(0.6590), \; \ln(0.2424), \; \ln(0.0986)] \approx [-0.4170, \; -1.4170, \; -2.3170]$

**Step 3: `NLLLoss` (given $\log \hat{p}$ and target $y = 0$)**

- Picks index $y = 0$ and negates it:

$$
\mathcal{L}_{\text{NLL}}(\log \hat{p}, y=0) = -(-0.4170) = 0.4170
$$

**Step 4: `CrossEntropyLoss` (given raw logits $z$ and target $y = 0$)**

- Directly computes $-z_0 + \ln\left(\sum_c e^{z_c}\right) = -2.0 + \ln(11.2126) = -2.0 + 2.4170 = 0.4170$.
Both methods yield the exact same loss $0.4170$.

### Example 2: `BCEWithLogitsLoss` and Sigmoid-BCE Gradient Simplification

Suppose a binary classifier outputs a single raw logit $z = 1.5$ for a sample with true label $y = 1.0$.

1. **Sigmoid Probability:**

$$
\hat{p} = \sigma(1.5) = \frac{1}{1 + e^{-1.5}} \approx \frac{1}{1 + 0.2231} \approx 0.8176
$$

2. **Binary Cross-Entropy Loss:**

$$
\mathcal{L} = -\left[ 1.0 \cdot \ln(0.8176) + (1 - 1.0) \cdot \ln(1 - 0.8176) \right] = -\ln(0.8176) \approx 0.2014
$$

3. **Gradient with Respect to the Logit $z$:**
   Using the chain rule $\frac{\partial \mathcal{L}}{\partial z} = \frac{\partial \mathcal{L}}{\partial \hat{p}} \cdot \sigma'(z)$:

$$
\frac{\partial \mathcal{L}}{\partial z} = \left( -\frac{y}{\hat{p}} + \frac{1 - y}{1 - \hat{p}} \right) \hat{p}(1 - \hat{p}) = -y(1 - \hat{p}) + (1 - y)\hat{p} = \hat{p} - y
$$

   Substituting $\hat{p} = 0.8176$ and $y = 1.0$:

$$
\frac{\partial \mathcal{L}}{\partial z} = 0.8176 - 1.0 = -0.1824
$$

If `pos_weight = 3.0` is used in `BCEWithLogitsLoss` on this positive example ($y = 1.0 $), the loss on this positive sample is scaled by $3.0$: $\mathcal{L}_{\text{weighted}} = 3.0 \times 0.2014 = 0.6042$, increasing the gradient pushing the model to recall positive instances.

## Practice Questions

**Q1.** Why is it an error to place `nn.Softmax(dim=1)` at the end of a classification network when training with `nn.CrossEntropyLoss()`?

> **Answer:** `nn.CrossEntropyLoss()` internally applies `LogSoftmax` followed by `NLLLoss` expecting raw, unnormalized logits. If `nn.Softmax` is already applied at the end of the network, `CrossEntropyLoss` will apply a second softmax on top of probabilities bounded in $[0, 1]$, compressing the probability distribution, reducing the effective dynamic range of the loss, and severely degrading gradient flow.

**Q2.** Explain why `nn.BCEWithLogitsLoss` is preferred over placing an `nn.Sigmoid` layer in the model followed by `nn.BCELoss`.

> **Answer:** `nn.BCEWithLogitsLoss` fuses the sigmoid activation and the binary cross-entropy logarithm into a single expression using the log-sum-exp identity $\max(z, 0) - zy + \ln(1 + e^{-\lvert z \rvert})$. When a separate `Sigmoid` is followed by `BCELoss`, an extreme logit (e.g., $z = -100$) causes $\sigma(z)$ to underflow to $0.0$ in floating-point arithmetic, and `BCELoss` then attempts to compute $\ln(0.0) = -\infty$. The fused `BCEWithLogitsLoss` avoids this intermediate rounding and remains numerically stable for arbitrarily large positive or negative logits.

**Q3.** Contrast how a binary classification problem is formatted when using `nn.CrossEntropyLoss` versus `nn.BCEWithLogitsLoss`.

> **Answer:** When using `nn.CrossEntropyLoss` for binary classification, the network's final linear layer outputs **2 logits** per sample ($[z_0, z_1]$, one for class 0 and one for class 1) and the target is an integer class index $y \in \{0, 1\}$. When using `nn.BCEWithLogitsLoss`, the network's final linear layer outputs **1 logit** per sample ($z$, representing the log-odds of class 1) and the target is a floating-point value $y \in \{0.0, 1.0\}$.

**Q4.** How do you handle class imbalance in `nn.CrossEntropyLoss` versus in `nn.BCEWithLogitsLoss`, and how does `pos_weight` affect precision and recall?

> **Answer:** In `nn.CrossEntropyLoss` (and `nn.NLLLoss`), class imbalance is handled by passing a 1D tensor to the `weight` parameter assigning a scalar weight to each of the $C$ classes. In `nn.BCEWithLogitsLoss`, positive-vs-negative class imbalance is handled via the `pos_weight` ($p_c $) argument, which multiplies the loss of positive examples ($y = 1 $). Setting `pos_weight > 1` penalizes false negatives more heavily and therefore **increases recall**, whereas setting `pos_weight < 1` penalizes false positives relatively more and **increases precision**.

**Q5.** For `nn.BCEWithLogitsLoss` the gradient with respect to the logit is $\sigma(z) - y$. What does this say about the size of the correction for a confidently wrong prediction versus a confidently correct one?

> **Answer:** The gradient is the prediction error $\hat{p} - y$, so it is small when the prediction is close to the target and large when it is far. For a positive sample ($y = 1 $) with a very negative logit, $\sigma(z) \approx 0$ and the gradient is close to $-1$, which gives a strong corrective push on the logit. For a confidently correct prediction, $\sigma(z) \approx 1$ and the gradient is close to $0$, so the update is tiny. This is the same behavior that makes cross-entropy punish confident mistakes more than squared error does.

---

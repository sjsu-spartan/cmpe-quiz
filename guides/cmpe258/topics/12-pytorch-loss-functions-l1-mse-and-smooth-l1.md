# PyTorch Loss Functions - L1, MSE, and Smooth L1

> **Final exam weight:** Module 1, Pre-Midterm Deep Learning Foundations: **25% of the exam** (pre-midterm), the instructor's figure. Topic: Optimization, regularization, and losses, about **8.3% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

## Overview

In continuous regression tasks (such as predicting housing prices, sensor readings, or bounding-box coordinates in object detection), the choice of loss function governs how the model penalizes small versus large prediction errors and how sensitive training is to noisy targets and outliers. PyTorch provides three foundational regression losses: **Mean Absolute Error (`nn.L1Loss`)**, **Mean Squared Error (`nn.MSELoss`)**, and **Huber / Smooth L1 (`nn.SmoothL1Loss`)**. Understanding their piecewise mathematical formulas, their gradients with respect to predictions, their probabilistic grounding in Maximum Likelihood Estimation (MLE), and the effect of the `reduction` parameter is critical for stable optimization.

## Key Concepts

### 1. L1 Loss (`nn.L1Loss` - Mean Absolute Error / MAE)

For a batch of $N$ predictions $x = (\hat{y}_1, \dots, \hat{y}_N)$ and continuous targets $y = (y_1, \dots, y_N)$, the per-element absolute error is $l_n = \lvert x_n - y_n \rvert$.

- **Formula (`reduction='mean'` vs `reduction='sum'`):**

$$
\mathcal{L}_{\text{L1}}(x, y) = \begin{cases}
\frac{1}{N} \sum_{n=1}^N \lvert x_n - y_n \rvert & \text{if } \text{reduction} = \text{'mean'} \\
\sum_{n=1}^N \lvert x_n - y_n \rvert & \text{if } \text{reduction} = \text{'sum'}
\end{cases}
$$

- **Gradient with respect to prediction $x_n$:**

$$
\frac{\partial l_n}{\partial x_n} = \text{sign}(x_n - y_n) = \begin{cases}
+1 & \text{if } x_n > y_n \\
-1 & \text{if } x_n < y_n
\end{cases}
$$

- **Strengths and Weaknesses:** Because the penalty grows linearly with the error and its gradient magnitude is constant ($\pm 1$), L1 loss is **robust to outliers and noisy data**. However, its derivative is discontinuous at $x_n - y_n = 0$ and never shrinks as the prediction approaches the target, which can cause oscillations around the minimum during gradient descent with a fixed learning rate.

### 2. MSE Loss (`nn.MSELoss` - Mean Squared Error / L2 Loss)

The per-element squared error is $l_n = (x_n - y_n)^2$.

- **Formula:**

$$
\mathcal{L}_{\text{MSE}}(x, y) = \begin{cases}
\frac{1}{N} \sum_{n=1}^N (x_n - y_n)^2 & \text{if } \text{reduction} = \text{'mean'} \\
\sum_{n=1}^N (x_n - y_n)^2 & \text{if } \text{reduction} = \text{'sum'}
\end{cases}
$$

- **Gradient with respect to prediction $x_n$:**

$$
\frac{\partial l_n}{\partial x_n} = 2(x_n - y_n)
$$

- **Probabilistic Grounding (Gaussian MLE):** Assuming regression targets follow a Gaussian noise model $y = f(x; w) + \epsilon$ with $\epsilon \sim \mathcal{N}(0, \sigma^2)$, the log-likelihood over $N$ i.i.d. observations is:

$$
\ln L(w) = -\frac{N}{2} \ln(2\pi\sigma^2) - \frac{1}{2\sigma^2} \sum_{n=1}^N (y_n - f(x_n; w))^2
$$

Maximizing $\ln L(w)$ is mathematically equivalent to minimizing the sum of squared errors (MSE).

- **Strengths and Weaknesses:** MSE is smooth everywhere and its gradient $2(x_n - y_n)$ naturally approaches zero as the error shrinks, aiding fine convergence. However, because it squares the error, **large errors are penalized disproportionately more while small errors ($< 1$) are suppressed**. Consequently, MSE is **less robust to outliers** than MAE, and on large unnormalized errors it can produce huge gradients that trigger **exploding gradients**.

### 3. Smooth L1 Loss (`nn.SmoothL1Loss`)

Originally popularized in Fast R-CNN for bounding-box regression, `SmoothL1Loss` combines the best properties of MSE and MAE using a threshold hyperparameter $\beta > 0$ (default $\beta = 1.0$ in PyTorch).

- **Piecewise Formula (per element $l_n$):**

$$
l_n = \begin{cases}
\frac{0.5 (x_n - y_n)^2}{\beta} & \text{if } \lvert x_n - y_n \rvert < \beta \\
\lvert x_n - y_n \rvert - 0.5\beta & \text{otherwise}
\end{cases}
$$

- **Gradient with respect to prediction $x_n$:**

$$
\frac{\partial l_n}{\partial x_n} = \begin{cases}
\frac{x_n - y_n}{\beta} & \text{if } \lvert x_n - y_n \rvert < \beta \\
\text{sign}(x_n - y_n) & \text{otherwise}
\end{cases}
$$

- **Why It Works:**
  1. **Small errors ($\lvert x_n - y_n \rvert < \beta$):** Uses a squared term, providing smooth, continuous gradients that shrink gracefully toward $0$ near the target and avoid L1's oscillation around zero.
  2. **Large errors ($\lvert x_n - y_n \rvert \ge \beta$):** Switches to a linear absolute term with gradient capped at $\pm 1$, conferring robustness to outliers and **preventing exploding gradients** when high-error samples occur.
  3. **Continuity at $\lvert x_n - y_n \rvert = \beta$:** Subtracting $0.5\beta$ in the linear branch ensures both the function value ($0.5\beta$) and the derivative ($\pm 1$) match smoothly at the boundary $\lvert x_n - y_n \rvert = \beta$.

### Input Domain and `reduction` Parameter

- **Unbounded Real Inputs:** None of `L1Loss`, `MSELoss`, or `SmoothL1Loss` require predictions or targets to be probabilities in $[0, 1]$; they operate on arbitrary unbounded real-valued tensors in $\mathbb{R}$.
- **Reduction Modes:**
  - `reduction='mean'` (default): Averages per-element losses across the batch, keeping gradient scale invariant to batch size.
  - `reduction='sum'`: Sums per-element losses across the batch without dividing by $N$, making the effective gradient scale proportional to batch size.
  - `reduction='none'`: Returns the full tensor of unreduced elementwise losses $l_n$.

### ELI5

Imagine coaching an archer aiming at a bullseye:

- **MSE Loss** is an overreacting coach who squares every miss: if you miss by 1 cm, the penalty is $1^2 = 1$, which is gentle; if a gust of wind (an outlier) blows one arrow 10 cm off target, the coach penalizes you $10^2 = 100$ times harder and forces you to yank your bow violently, ruining your aim.
- **L1 Loss (MAE)** is a calm coach who charges exactly 1 point per centimeter missed, so a 10 cm wind gust only costs 10 points; however, even when you are 0.01 cm from the center, this coach still pushes you with full force ($\pm 1$), making your hands jitter around the bullseye.
- **Smooth L1 Loss** is the balanced coach: when your arrow is far away ($\ge \beta$), the coach uses the calm linear rule so wind gusts never make you yank the bow; once your arrow is close to the bullseye ($< \beta$), the coach switches to the gentle squared rule so you can smoothly settle right onto the center.

## Worked Examples

### Comparing L1, MSE, and Smooth L1 on Small vs. Outlier Errors

Suppose a batch of $N = 2$ samples has predictions $x = [1.4, \; 10.0]$ and ground-truth targets $y = [1.0, \; 2.0]$ with $\beta = 1.0$:

- Sample 1 has a small error: $e_1 = x_1 - y_1 = 1.4 - 1.0 = 0.4$ ($\lvert e_1 \rvert = 0.4 < 1.0$).
- Sample 2 is an outlier error: $e_2 = x_2 - y_2 = 10.0 - 2.0 = 8.0$ ($\lvert e_2 \rvert = 8.0 \ge 1.0$).

**1. `nn.L1Loss`:**

- Element losses: $l_1 = \lvert 0.4 \rvert = 0.4$, $l_2 = \lvert 8.0 \rvert = 8.0$
- `reduction='sum'`: $0.4 + 8.0 = 8.4$
- `reduction='mean'`: $\frac{0.4 + 8.0}{2} = 4.2$
- Elementwise gradients $\frac{\partial l_n}{\partial x_n}$: $[+1.0, \; +1.0]$ (with `'mean'`, divided by $2 \implies [+0.5, \; +0.5]$).

**2. `nn.MSELoss`:**

- Element losses: $l_1 = (0.4)^2 = 0.16$, $l_2 = (8.0)^2 = 64.0$
- `reduction='sum'`: $0.16 + 64.0 = 64.16$
- `reduction='mean'`: $\frac{0.16 + 64.0}{2} = 32.08$
- Elementwise gradients $\frac{\partial l_n}{\partial x_n} = 2e_n$: $[0.8, \; 16.0]$ (with `'mean'`, divided by $2 \implies [0.4, \; 8.0]$). Notice that the outlier Sample 2 dominates $99.75\%$ of the total loss and generates a $20\times$ larger gradient than Sample 1.

**3. `nn.SmoothL1Loss(beta=1.0)`:**

- Sample 1 ($\lvert 0.4 \rvert < 1.0$, squared branch):

$$
l_1 = \frac{0.5 \times (0.4)^2}{1.0} = 0.08, \quad \frac{\partial l_1}{\partial x_1} = \frac{0.4}{1.0} = 0.4
$$

- Sample 2 ($\lvert 8.0 \rvert \ge 1.0$, linear branch):

$$
l_2 = \lvert 8.0 \rvert - 0.5(1.0) = 7.5, \quad \frac{\partial l_2}{\partial x_2} = +1.0
$$

- `reduction='sum'`: $0.08 + 7.5 = 7.58$
- `reduction='mean'`: $\frac{0.08 + 7.5}{2} = 3.79$
- Notice how Smooth L1 gives Sample 1 a smooth, small gradient ($0.4$, proportional to its small error) while capping Sample 2's raw gradient at $+1.0$ instead of MSE's $16.0$.

## Practice Questions

**Q1.** Why is `nn.L1Loss` (MAE) preferred over `nn.MSELoss` when a regression dataset contains corrupted target labels or heavy outliers?

> **Answer:** `nn.MSELoss` squares the residual $(x_n - y_n)^2$, which quadratically amplifies large outlier errors and produces massive gradients ($2(x_n - y_n)$) that pull the model weights toward fitting the outliers at the expense of clean data. `nn.L1Loss` penalizes errors linearly ($\lvert x_n - y_n \rvert$) and has a bounded per-sample gradient magnitude of $\pm 1$ regardless of how far the outlier is, making it much more robust to outliers and noise.

**Q2.** Write the piecewise formula for `nn.SmoothL1Loss` with hyperparameter $\beta$, and explain how it prevents both exploding gradients and oscillations around zero.

> **Answer:** For residual $e_n = x_n - y_n$, the per-element loss is:
>
> $$
> l_n = \begin{cases}
> \frac{0.5 e_n^2}{\beta} & \text{if } \lvert e_n \rvert < \beta \\
> \lvert e_n \rvert - 0.5\beta & \text{if } \lvert e_n \rvert \ge \beta
> \end{cases}
> $$
>
> When $\lvert e_n \rvert \ge \beta$, the loss is linear with derivative $\pm 1$, bounding the gradient magnitude on large outlier errors and preventing the exploding gradients caused by squaring large errors in MSE. When $\lvert e_n \rvert < \beta$, the loss transitions to a quadratic function whose derivative $e_n / \beta$ shrinks smoothly toward $0$ as $e_n \to 0$, preventing the constant-step oscillation around zero that afflicts pure L1 loss.

**Q3.** Show how minimizing Mean Squared Error (MSE) arises from Maximum Likelihood Estimation (MLE), stating the required noise assumption.

> **Answer:** Assume the target $y$ is generated by $y = f(x; w) + \epsilon$ where the additive noise is i.i.d. Gaussian: $\epsilon \sim \mathcal{N}(0, \sigma^2)$. The conditional probability density for observation $n$ is $p(y_n \mid x_n; w) = \frac{1}{\sqrt{2\pi\sigma^2}} \exp\left(-\frac{(y_n - f(x_n; w))^2}{2\sigma^2}\right)$. Taking the log-likelihood over $N$ samples gives $\ln L(w) = -\frac{N}{2}\ln(2\pi\sigma^2) - \frac{1}{2\sigma^2}\sum_{n=1}^N (y_n - f(x_n; w))^2$. Because the first term and $\sigma^2 > 0$ are constants with respect to $w$, maximizing $\ln L(w)$ is equivalent to minimizing $\sum_{n=1}^N (y_n - f(x_n; w))^2$, which is the MSE objective.

**Q4.** For a single sample with prediction $\hat{y} = 0.5$, target $y = 2.5$, and $\beta = 1.0$, compute the exact loss value and the gradient $\frac{\partial l}{\partial \hat{y}}$ for (a) L1Loss, (b) MSELoss, and (c) SmoothL1Loss.

> **Answer:** Here the error is $e = \hat{y} - y = 0.5 - 2.5 = -2.0$, so $\lvert e \rvert = 2.0$.
> - **(a) L1Loss:** $l = \lvert -2.0 \rvert = 2.0$, and $\frac{\partial l}{\partial \hat{y}} = \text{sign}(-2.0) = -1.0$.
> - **(b) MSELoss:** $l = (-2.0)^2 = 4.0$, and $\frac{\partial l}{\partial \hat{y}} = 2(-2.0) = -4.0$.
> - **(c) SmoothL1Loss ($\beta = 1.0$):** Since $\lvert e \rvert = 2.0 \ge 1.0$, we use the linear branch: $l = \lvert -2.0 \rvert - 0.5(1.0) = 1.5$, and $\frac{\partial l}{\partial \hat{y}} = \text{sign}(-2.0) = -1.0$.

**Q5.** If you change a loss criterion from `nn.MSELoss(reduction='mean')` to `nn.MSELoss(reduction='sum')` while using a batch size of $N = 64$ and SGD, how does that affect the gradient magnitude and how would you adjust the learning rate $\eta$ to keep the exact same parameter update?

> **Answer:** Switching from `reduction='mean'` to `reduction='sum'` removes the $\frac{1}{N}$ factor from the loss and therefore multiplies all parameter gradients by $N = 64$. To produce the exact same parameter update step $\Delta \theta = -\eta \nabla \mathcal{L}$, you must divide the learning rate $\eta$ by $64$ ($\eta_{\text{new}} = \eta / 64$).

---

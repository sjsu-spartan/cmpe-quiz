# AdamW vs Adam+L2, L1 vs L2 Regularization, Early Stopping, Label Smoothing

> **Final exam weight:** Module 1, Pre-Midterm Deep Learning Foundations: **25% of the exam** (pre-midterm), the instructor's figure. Topic: Optimization, regularization, and losses, about **8.3% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M1 | phase=pre | topic="Optimization, regularization, and losses" | weight=25.0% -->

## Overview

While advanced optimizers like Adam rapidly reduce **training loss**, minimizing error on unseen test data requires closing the **generalization gap** between training and validation performance. High-capacity (highly flexible) models can bend and wiggle to memorize training-set noise, leading to high variance and **overfitting**. Deep learning combats overfitting through complementary regularization interventions: **L1 and L2 weight penalties**, **decoupled weight decay in AdamW**, **Early Stopping**, and **Label Smoothing** (output target noise injection). Understanding why standard L2 regularization breaks inside Adam and how AdamW fixes it is one of the most frequently tested concepts in modern deep learning.

## Key Concepts

### 1. Model Flexibility, Bias-Variance Tradeoff, and L1 vs. L2 Regularization

- **Bias-Variance Tradeoff:** As model complexity (flexibility, such as polynomial degree or network capacity) increases, **squared bias decreases** (the model can fit complex patterns) while **variance increases** (the model wiggles to fit random training noise). Total test error is minimized at an intermediate **optimum model complexity**.
- **How Weight Penalties Combat Overfitting:** Adding a parameter norm penalty $\Omega(\theta)$ to the loss forces the model to trade off fitting the training data against keeping weight magnitudes small, yielding smoother learned functions that are less sensitive to input noise.

#### L2 Regularization (Ridge / Weight Decay in Vanilla SGD)

- **Augmented Loss:**

$$
J_{\text{total}}(\theta) = J(\theta) + \frac{\lambda}{2} \|\theta\|_2^2 = J(\theta) + \frac{\lambda}{2} \sum_i \theta_i^2
$$

- **Gradient and Update ("Gradient Step + Shrinkage"):**

$$
\nabla_\theta J_{\text{total}}(\theta) = \nabla_\theta J(\theta) + \lambda \theta
$$

In vanilla SGD, the parameter update becomes:

$$
\theta_{t+1} = \theta_t - \eta \left( \nabla_\theta J(\theta_t) + \lambda \theta_t \right) = (1 - \eta \lambda) \theta_t - \eta \nabla_\theta J(\theta_t)
$$

At every iteration, L2 regularization multiplicatively shrinks each weight toward zero by a factor $(1 - \eta\lambda) < 1$ proportional to the weight's current magnitude, producing **dense networks with small, smoothly distributed weights**.

#### L1 Regularization (Lasso)

- **Augmented Loss and Gradient:**

$$
J_{\text{total}}(\theta) = J(\theta) + \lambda \|\theta\|_1 = J(\theta) + \lambda \sum_i \lvert \theta_i \rvert, \quad \nabla_\theta J_{\text{total}}(\theta) = \nabla_\theta J(\theta) + \lambda \, \text{sign}(\theta)
$$

- **Effect:** Applies a constant-magnitude pull ($\pm \lambda $) toward zero regardless of how small a weight becomes, driving many small weights to **exact zero** and promoting **sparsity** (automatic feature selection).

### 2. AdamW vs. Adam + L2 Regularization (Loshchilov & Hutter, 2019)

In **Vanilla SGD**, adding an L2 penalty $\frac{\lambda}{2}\|\theta\|_2^2$ to the loss function is mathematically identical to decoupled weight decay ($\theta \leftarrow (1 - \eta\lambda)\theta $). **In adaptive optimizers like Adam, they are NOT equivalent.**

#### Why Standard Adam + L2 Regularization Fails

1. In standard Adam with L2 regularization, the L2 gradient $\lambda \theta_{t-1}$ is **mixed directly into the loss gradient** before computing the moving averages $m_t$ and $v_t$:

$$
g_t^{\text{L2}} = \nabla_\theta \mathcal{L}(\theta_{t-1}) + \lambda \theta_{t-1}
$$

2. Adam then divides the entire adaptive update (including the regularization term contributed by $\lambda \theta_{t-1}$) by the per-parameter denominator $\sqrt{\hat{v}_t} + \epsilon$:

$$
\theta_t = \theta_{t-1} - \frac{\eta}{\sqrt{\hat{v}_t} + \epsilon} \hat{m}_t^{\text{L2}}
$$

3. **Consequence:** For a single step (or in steady state), the weight decay contribution $\lambda \theta_{t-1}$ is scaled by $\frac{\eta}{\sqrt{\hat{v}_t} + \epsilon}$ rather than by $\eta$. If a weight changes rapidly and has large historical gradients, its historical second moment $\hat{v}_t$ is huge. Dividing the penalty by $\sqrt{\hat{v}_t}$ makes the effective regularization applied to that weight **tiny**: **the weights changing the most violently get the least regularization**, leading to non-uniform shrinkage and weaker generalization on unseen data.

#### How AdamW Fixes This (Decoupled Weight Decay)

**AdamW** decouples weight decay from the gradient-based adaptive update:

1. It computes $m_t, v_t, \hat{m}_t, \hat{v}_t$ using **only the pure task loss gradient** $g_t = \nabla_\theta \mathcal{L}(\theta_{t-1})$.
2. It subtracts the weight decay penalty $\eta \lambda \theta_{t-1}$ **directly from the weights** outside the adaptive $\frac{1}{\sqrt{\hat{v}_t} + \epsilon}$ scaling:

$$
\theta_t = (1 - \eta \lambda) \theta_{t-1} - \frac{\eta}{\sqrt{\hat{v}_t} + \epsilon} \hat{m}_t
$$

- **Result:** Every weight is shrunk uniformly at the intended rate $(1 - \eta \lambda)$ regardless of its historical gradient magnitude.
- **Modern Status:** **AdamW is the standard optimizer for training Transformers (BERT, GPT, ViT, LLaMA).**

### 3. Early Stopping

- **Observation:** During training, training error decreases monotonically (and training accuracy rises), while **validation error decreases up to a point and then begins to rise** (or validation accuracy plateaus and drops) as the model begins memorizing training noise.
- **Recommended Practice:** Monitor performance on a held-out validation set at regular intervals:
  1. Stop training when validation accuracy starts to decrease (or validation loss increases over a patience window), **or**
  2. Train longer, but **always save and restore the checkpoint (snapshot) of the model weights that achieved the best validation performance**.
- **Why Always Use It:** Early stopping requires zero architectural changes, adds no inference overhead, and directly captures the model at its peak generalization point.

### 4. Label Smoothing (Output Target Noise Injection)

- **The Problem with Hard Targets (`[0, 1, 0, 0]`):** Because the softmax function $\hat{p}_c = \frac{e^{z_c}}{\sum_j e^{z_j}}$ uses exponentials, it can **never output exactly $1.0$ or $0.0$** for any finite logits. Training with cross-entropy against hard $0/1$ one-hot targets pushes the network to drive the correct-class logit toward $+\infty$ and incorrect logits toward $-\infty$ indefinitely. The model never settles on finite logits, becomes **overconfident**, and **overfits**.
- **The Label Smoothing Solution:** Label smoothing is a form of **noise injection at the output targets (labels)**. Given $k$ classes and smoothing hyperparameter $\epsilon \in (0, 1)$ (such as $\epsilon = 0.1$), it replaces the hard target distribution with soft targets that still sum to $1$:

$$
y_c^{\text{smooth}} = \begin{cases}
1 - \epsilon & \text{if } c = y \text{ (correct class)} \\
\frac{\epsilon}{k - 1} & \text{if } c \neq y \text{ (incorrect classes)}
\end{cases}
$$

*(Note: Another common convention mixes the one-hot vector with a uniform distribution over all $k$ classes, assigning $1 - \epsilon + \frac{\epsilon}{k}$ to the correct class and $\frac{\epsilon}{k}$ to each incorrect class. Both forms replace hard $0/1$ targets with strictly interior probabilities that sum to $1$.)*

- **PyTorch Usage:** Built directly into `nn.CrossEntropyLoss(label_smoothing=0.1)`.

### ELI5

- **Adam + L2 vs. AdamW:** Imagine putting speed limiters on cars (weights), where the penalty is supposed to slow every speeding car by $5\%$. In **Adam + L2**, the speed limiter signal is routed through the shock absorbers ($\sqrt{\hat{v}_t} $): the wildest trucks bouncing over huge bumps (large gradients) have the stiffest shock absorbers, which muffle the speed limiter so the wildest vehicles barely get slowed down. **AdamW** wires the $5\%$ speed limiter directly to the engine ($(1 - \eta\lambda)\theta $), bypassing the shock absorbers so every vehicle slows down uniformly.
- **Label Smoothing:** If a teacher tells a student that multiple-choice Option B is $100.000\%$ certain and every other option is $0.000\%$, the student keeps shouting Option B louder and louder forever (pushing logits to $\pm\infty$). If the teacher says "assign $90\%$ confidence to Option B and split the remaining $10\%$ among the other choices," the student stops shouting once it hits $90\%$ and learns better-calibrated features.

## Worked Examples

### Example 1: Numerical Contrast Between Adam+L2 and AdamW on Small vs. Large Gradient Weights

Suppose two weights share the same current value $\theta_A = \theta_B = 10.0$, learning rate $\eta = 0.01$, weight decay coefficient $\lambda = 0.1$, and $\epsilon = 0$.

- Weight $A$ has a calm gradient history: $\sqrt{\hat{v}_A} = 0.1$.
- Weight $B$ has a volatile gradient history: $\sqrt{\hat{v}_B} = 100.0$.

Focusing solely on the **weight decay shrinkage portion** of the update at this step:

1. **Under Standard Adam + L2 ($\Delta \theta_{\text{reg}} = -\frac{\eta \lambda \theta}{\sqrt{\hat{v}}} $):**
   - Weight $A$ shrinkage: $-\frac{0.01 \times 0.1 \times 10.0}{0.1} = -\frac{0.01}{0.1} = -0.10$ (shrinks by $1.0\%$).
   - Weight $B$ shrinkage: $-\frac{0.01 \times 0.1 \times 10.0}{100.0} = -\frac{0.01}{100.0} = -0.0001$ (shrinks by $0.001\%$, which is **$1000\times$ less regularization** than Weight $A$ simply because its historical gradients were large).
2. **Under AdamW ($\Delta \theta_{\text{reg}} = -\eta \lambda \theta $):**
   - Weight $A$ shrinkage: $-0.01 \times 0.1 \times 10.0 = -0.01$ (shrinks by $0.1\%$).
   - Weight $B$ shrinkage: $-0.01 \times 0.1 \times 10.0 = -0.01$ (shrinks by $0.1\%$).
   - Both weights receive the exact same proportional shrinkage $(1 - \eta\lambda) = 0.999$.

### Example 2: Computing Label-Smoothed Targets

Suppose a $k = 4$ class classification problem has a sample with true class $y = 1$ (zero-indexed), so its hard one-hot target is:

$$
y_{\text{hard}} = [0, \; 1, \; 0, \; 0]
$$

Applying label smoothing with $\epsilon = 0.15$:

- Correct class ($c = 1 $): $1 - \epsilon = 1 - 0.15 = 0.85$
- Incorrect classes ($c \in \{0, 2, 3\} $): $\frac{\epsilon}{k - 1} = \frac{0.15}{4 - 1} = \frac{0.15}{3} = 0.05$
- Resulting smoothed target vector:

$$
y_{\text{smooth}} = [0.05, \; 0.85, \; 0.05, \; 0.05]
$$

The entries sum to $0.05 + 0.85 + 0.05 + 0.05 = 1.00$, and the model only needs finite logit differences $\ln(0.85 / 0.05) \approx 2.833$ to achieve minimum loss rather than pushing logits to $\pm\infty$.

## Practice Questions

**Q1.** Why is adding an L2 penalty $\frac{\lambda}{2}\|\theta\|_2^2$ to the loss function equivalent to weight decay in vanilla SGD, but NOT equivalent to decoupled weight decay in Adam?

> **Answer:** In vanilla SGD, adding $\frac{\lambda}{2}\|\theta\|_2^2$ adds $\lambda \theta$ to the gradient, yielding $\theta_t = \theta_{t-1} - \eta(g_t + \lambda\theta_{t-1}) = (1 - \eta\lambda)\theta_{t-1} - \eta g_t$, which is identical to multiplying $\theta_{t-1}$ by $(1 - \eta\lambda)$. In Adam, anything added to the loss gradient is accumulated into $m_t$ and $v_t$ and divided by the per-parameter adaptive scale $\sqrt{\hat{v}_t} + \epsilon$. Consequently, the L2 penalty $\lambda \theta_{t-1}$ gets divided by $\sqrt{\hat{v}_t}$, meaning weights with large historical gradients ($\hat{v}_t \gg 0 $) receive almost no regularization shrinkage. AdamW fixes this by subtracting $\eta\lambda\theta_{t-1}$ directly from the weights outside the $\frac{1}{\sqrt{\hat{v}_t} + \epsilon}$ adaptive term.

**Q2.** Compare the mathematical loss penalties, gradients, and resulting weight distributions of L1 versus L2 regularization.

> **Answer:**
>
> - **L2 Regularization:** Adds $\frac{\lambda}{2}\|w\|_2^2$ to the loss; its gradient contribution is $\lambda w$ (proportional to the weight's magnitude). Large weights are penalized strongly while tiny weights receive negligible pull, producing dense networks with small, smoothly distributed weights.
> - **L1 Regularization:** Adds $\lambda \|w\|_1$ to the loss; its gradient contribution is $\lambda \, \text{sign}(w) = \pm \lambda$ (constant magnitude regardless of weight size). Because small weights continue to be pushed toward zero at constant force $\lambda$, many weights reach exact $0$, producing **sparse** weight matrices.

**Q3.** Explain why hard $0/1$ targets cause overconfidence and non-convergence under softmax cross-entropy loss, and how label smoothing solves this.

> **Answer:** Softmax computes $\hat{p}_c = \frac{e^{z_c}}{\sum_j e^{z_j}}$, which is strictly in $(0, 1)$ for any finite logits $z$. To match a hard target of $1$ on the true class and $0$ on all others, cross-entropy keeps pushing the true-class logit toward $+\infty$ and the other logits toward $-\infty$, so the logit magnitudes never converge and the model becomes overconfident and overfits. Label smoothing replaces the hard targets with finite probabilities inside $(0, 1)$: the true class gets $1 - \epsilon$ and each of the $k - 1$ other classes gets $\frac{\epsilon}{k - 1}$, so the target still sums to $1$. Cross-entropy then reaches its minimum at a finite logit gap, and the optimizer stops inflating the logits.

**Q4.** Contrast the intervention point of **weight decay (L2)** with that of **label smoothing**, and identify which broader regularization family label smoothing belongs to.

> **Answer:** Weight decay intervenes directly on the **model parameters (weights)** by penalizing large weight norms to enforce smoother input-output mappings. Label smoothing intervenes at the **output target labels** by replacing hard one-hot targets with softened probability distributions, preventing logit saturation and overconfident predictions. Label smoothing belongs to the **noise injection** family of regularization strategies (specifically, injecting noise at the output targets).

**Q5.** Why does switching from a weaker optimizer (like vanilla SGD) to a stronger optimizer (like Adam) not by itself solve a widening gap between training accuracy and validation accuracy? What simple procedural strategy should you always apply to capture optimal generalization?

> **Answer:** Optimization algorithms are designed to minimize **training loss** on the observed training set, whereas the gap between training and validation accuracy is a **generalization (overfitting)** problem caused by high model capacity memorizing training noise. Even with an effective training optimizer, continuing to drive training loss toward zero eventually increases validation error. The procedural strategy to always apply is **Early Stopping**: monitor validation performance across epochs and either halt training when validation accuracy starts to decline or retain the checkpoint snapshot that achieved the highest validation performance.

---

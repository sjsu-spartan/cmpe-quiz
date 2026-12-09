# Batch Gradient Descent (Logistic Regression)

## Overview

Batch gradient descent is the training procedure that minimizes binary cross-entropy loss by computing the gradient over the entire training set and taking a single step against that gradient, then repeating. It is the mathematical backbone underneath several of the attacks studied elsewhere in the threat intelligence curriculum: greedy poisoning attacks need to retrain a model (often via batch GD) after each candidate poison point is inserted, and model extraction attacks need to understand how a substitute model's weights move during training in order to mimic a target model's decision surface. Understanding batch GD precisely, not just as a formula to plug numbers into, means being able to trace the forward pass, the loss, the gradient, and the weight update across multiple iterations and verify that the loss is actually decreasing.

The procedure for a single logistic neuron follows the same forward pass used in FGSM: each example produces a pre-activation $z_i = w \cdot x_i + b$ and a prediction $p_i = \sigma(z_i)$. The batch gradient is the average, across all $n$ training examples, of $(p_i - y_i)$ times the example's own feature vector, not the weight vector. This is the same quantity that appears in FGSM's derivation of $\nabla_x J$, but with the roles of $w$ and $x$ reversed: for training, the gradient with respect to the weights is $(p-y)\cdot x$, while for crafting an adversarial input the gradient with respect to the input is $(p-y)\cdot w$. Confusing which vector plays which role is one of the most common sources of error across both algorithms.

Running the update means subtracting the learning rate times this averaged gradient from the current weights and bias, then recomputing the loss on the updated parameters. A well-chosen learning rate should produce a lower loss after the update than before it; if the loss increases instead, that signals the learning rate is too large and is overshooting the minimum. Tracing two full iterations by hand, as shown below, demonstrates both the mechanics of the update and the expected decreasing-loss behavior that confirms the algorithm is working correctly.

## Key Concepts

- **Initialization:** $w = w_0$, $b = b_0$ (often zeros or small random values).

- **Per-example forward pass**, for each training example $i$:
  - $z_i = w \cdot x_i + b$
  - $p_i = \sigma(z_i)$

- **Batch gradient** (averaged over all $n$ examples):
  - $\nabla_w J = \dfrac{1}{n}\sum_i (p_i - y_i)\cdot x_i$
  - $\nabla_b J = \dfrac{1}{n}\sum_i (p_i - y_i)$

- **Parameter update:**
  - $w \leftarrow w - \eta \cdot \nabla_w J$
  - $b \leftarrow b - \eta \cdot \nabla_b J$

- **Loss (batch average binary cross-entropy):**
  - $J = -\dfrac{1}{n}\sum_i \left[y_i \ln(p_i) + (1-y_i)\ln(1-p_i)\right]$

- **Expected behavior:** for a well-chosen $\eta$, the loss should decrease after each iteration. If it increases, $\eta$ is likely too large.

- **Common confusion:** the weight gradient is $(p-y)\cdot x$ (used for training), not $(p-y)\cdot w$ (that quantity, with $w$ instead of $x$, is the input gradient used in FGSM).

## Worked Examples

### Example 1: Two iterations, n=2 examples

Setup: $w = [1.0, 0.5]$, $b = 0.0$, $\eta = 0.1$. Data: $(x_1=[2,1], y_1=1)$, $(x_2=[1,-1], y_2=0)$.

**Iteration 1 forward pass:**
- $z_1 = 1.0(2) + 0.5(1) + 0.0 = 2.5$, $p_1 = \dfrac{1}{1+e^{-2.5}} = \dfrac{1}{1.0821} = 0.9241$
- $z_2 = 1.0(1) + 0.5(-1) + 0.0 = 0.5$, $p_2 = \dfrac{1}{1+e^{-0.5}} = \dfrac{1}{1.6065} = 0.6225$

**Iteration 1 loss:**
$$J = -\tfrac{1}{2}\left[1\cdot\ln(0.9241) + 0\cdot\ln(1-0.9241) + \big(0\cdot\ln(0.6225) + 1\cdot\ln(1-0.6225)\big)\right]$$
$$= -\tfrac{1}{2}\left[\ln(0.9241) + \ln(0.3775)\right] = -\tfrac{1}{2}\left[-0.0792 + (-0.9736)\right] = -\tfrac{1}{2}(-1.0528) = 0.5264$$

**Iteration 1 gradient:**
- $p_1 - y_1 = 0.9241 - 1 = -0.0759$
- $p_2 - y_2 = 0.6225 - 0 = 0.6225$
- $\nabla_w J = \tfrac{1}{2}\left[(-0.0759)\cdot[2,1] + 0.6225\cdot[1,-1]\right] = \tfrac{1}{2}\left[[-0.1518,-0.0759]+[0.6225,-0.6225]\right] = \tfrac{1}{2}[0.4707,-0.6984] = [0.2354,-0.3492]$
- $\nabla_b J = \tfrac{1}{2}\left[-0.0759 + 0.6225\right] = \tfrac{1}{2}(0.5466) = 0.2733$

**Iteration 1 update:**
- $w \leftarrow [1.0,0.5] - 0.1\cdot[0.2354,-0.3492] = [1.0-0.0235,\ 0.5+0.0349] = [0.9765, 0.5349]$
- $b \leftarrow 0.0 - 0.1(0.2733) = -0.0273$

**Iteration 2 forward pass:**
- $z_1 = 0.9765(2) + 0.5349(1) + (-0.0273) = 1.9530 + 0.5349 - 0.0273 = 2.4606$, $p_1 \approx 0.9212$
- $z_2 = 0.9765(1) + 0.5349(-1) - 0.0273 = 0.9765 - 0.5349 - 0.0273 = 0.4143$, $p_2 \approx 0.6020$

**Iteration 2 loss:** $J \approx 0.5095$, decreased from $0.5264$, confirming progress.

### Example 2: Single iteration, n=1 example

Setup: $w = [1]$, $b = 0$, $n=1$ example: $(x=2, y=1)$, $\eta = 0.1$.

- $z = 1(2) + 0 = 2$
- $p = \dfrac{1}{1+e^{-2}} = 0.881$
- $J = -\ln(0.881) = 0.126$
- $p - y = 0.881 - 1 = -0.119$
- $\nabla_w = -0.119 \cdot 2 = -0.238$
- $w \leftarrow 1 - 0.1(-0.238) = 1.0238$

## Practice Questions

**Q1.** $w = [0.5]$, $b = 0.1$, $n=1$ example: $(x=3, y=0)$, $\eta = 0.2$. Run one iteration: compute $z$, $p$, the loss, the gradient, and the updated $w$ and $b$.

> **Answer:**
> $z = 0.5(3) + 0.1 = 1.5 + 0.1 = 1.6$
> $p = \dfrac{1}{1+e^{-1.6}} = \dfrac{1}{1+0.2019} = \dfrac{1}{1.2019} = 0.8320$
> $J = -\left[0\cdot\ln(0.8320) + 1\cdot\ln(1-0.8320)\right] = -\ln(0.1680) = 1.7838$
> $p - y = 0.8320 - 0 = 0.8320$
> $\nabla_w J = 0.8320 \cdot 3 = 2.4960$
> $\nabla_b J = 0.8320$
> $w \leftarrow 0.5 - 0.2(2.4960) = 0.5 - 0.4992 = 0.0008$
> $b \leftarrow 0.1 - 0.2(0.8320) = 0.1 - 0.1664 = -0.0664$
>
> Since the true label is 0 but the model predicted $p=0.832$ (strongly wrong), the gradient is large and pushes $w$ down sharply toward zero, correctly reducing the model's confidence in class 1 for this feature.

**Q2.** $w = [2, -1]$, $b = 0$, $\eta = 0.05$, with two training examples: $(x_1=[1,1], y_1=0)$, $(x_2=[2,0], y_2=1)$. Compute the batch gradient $\nabla_w J$ and $\nabla_b J$, and give the updated weights.

> **Answer:**
> Forward pass:
> - $z_1 = 2(1) + (-1)(1) + 0 = 2 - 1 = 1$, $p_1 = \dfrac{1}{1+e^{-1}} = \dfrac{1}{1.3679} = 0.7311$
> - $z_2 = 2(2) + (-1)(0) + 0 = 4$, $p_2 = \dfrac{1}{1+e^{-4}} = \dfrac{1}{1.0183} = 0.9820$
>
> Gradient:
> - $p_1 - y_1 = 0.7311 - 0 = 0.7311$
> - $p_2 - y_2 = 0.9820 - 1 = -0.0180$
> - $\nabla_w J = \tfrac{1}{2}\left[0.7311\cdot[1,1] + (-0.0180)\cdot[2,0]\right] = \tfrac{1}{2}\left[[0.7311,0.7311] + [-0.0360,0]\right] = \tfrac{1}{2}[0.6951, 0.7311] = [0.3476, 0.3656]$
> - $\nabla_b J = \tfrac{1}{2}\left[0.7311 + (-0.0180)\right] = \tfrac{1}{2}(0.7131) = 0.3566$
>
> Update:
> - $w \leftarrow [2,-1] - 0.05\cdot[0.3476, 0.3656] = [2-0.0174,\ -1-0.0183] = [1.9826, -1.0183]$
> - $b \leftarrow 0 - 0.05(0.3566) = -0.0178$

**Q3.** Starting from $J = 0.42$ before an update, a student computes the new loss as $J = 0.47$ after the update. The learning rate used was $\eta = 5.0$. Diagnose the problem and state what evidence in the numbers supports your diagnosis.

> **Answer:**
> The loss increased (0.42 to 0.47) rather than decreasing, which violates the expected behavior of batch gradient descent with a well-chosen step size. A learning rate of $\eta = 5.0$ is unusually large for logistic regression (typical values are well below 1, often 0.01 to 0.5). The large $\eta$ causes the update to overshoot the minimum of the loss surface, landing at a point with higher loss than the starting point. The fix is to decrease $\eta$ (e.g., by one or more orders of magnitude) and rerun the iteration; the loss should then decrease rather than increase.

**Q4.** $w = [1, 1]$, $b = 0.5$, $\eta = 0.1$, with three training examples: $(x_1=[1,0], y_1=1)$, $(x_2=[0,1], y_2=0)$, $(x_3=[1,1], y_3=1)$. Compute the batch gradient $\nabla_w J$.

> **Answer:**
> Forward pass:
> - $z_1 = 1(1) + 1(0) + 0.5 = 1.5$, $p_1 = \dfrac{1}{1+e^{-1.5}} = \dfrac{1}{1.2231} = 0.8176$
> - $z_2 = 1(0) + 1(1) + 0.5 = 1.5$, $p_2 = \dfrac{1}{1+e^{-1.5}} = 0.8176$
> - $z_3 = 1(1) + 1(1) + 0.5 = 2.5$, $p_3 = \dfrac{1}{1+e^{-2.5}} = \dfrac{1}{1.0821} = 0.9241$
>
> Errors:
> - $p_1 - y_1 = 0.8176 - 1 = -0.1824$
> - $p_2 - y_2 = 0.8176 - 0 = 0.8176$
> - $p_3 - y_3 = 0.9241 - 1 = -0.0759$
>
> $\nabla_w J = \tfrac{1}{3}\left[(-0.1824)[1,0] + 0.8176[0,1] + (-0.0759)[1,1]\right]$
> $= \tfrac{1}{3}\left[[-0.1824, 0] + [0, 0.8176] + [-0.0759, -0.0759]\right]$
> $= \tfrac{1}{3}\left[-0.1824 - 0.0759,\ 0.8176 - 0.0759\right] = \tfrac{1}{3}[-0.2583, 0.7417] = [-0.0861, 0.2472]$

**Q5.** A batch of $n=4$ examples produces a summed (not yet averaged) gradient of $\Sigma_i(p_i-y_i)x_i = [8, -4]$. If the practitioner forgets to divide by $n$ before updating $w=[0.5, 0.5]$ with $\eta = 0.1$, what incorrect $w$ results, versus the correct $w$ using the properly averaged gradient?

> **Answer:**
> Correct (with averaging): $\nabla_w J = \dfrac{1}{4}[8,-4] = [2, -1]$
> $w_{\text{correct}} \leftarrow [0.5, 0.5] - 0.1\cdot[2,-1] = [0.5-0.2,\ 0.5+0.1] = [0.3, 0.6]$
>
> Incorrect (forgetting to divide by $n$, using the raw sum): $\nabla_w J_{\text{wrong}} = [8,-4]$
> $w_{\text{incorrect}} \leftarrow [0.5,0.5] - 0.1\cdot[8,-4] = [0.5-0.8,\ 0.5+0.4] = [-0.3, 0.9]$
>
> Skipping the division by $n$ inflates the effective step size by a factor of $n=4$ in this case, producing a much larger (and here, sign-flipped on the first coordinate) update than intended. This is exactly the "divide by n BEFORE update" trap: the gradient must be averaged over the batch size before being applied, otherwise larger batches silently act like much larger learning rates.

# Softmax, Cross-Entropy, and Logistic Regression

> **Final exam weight:** Module 1, Pre-Midterm Deep Learning Foundations: **25% of the exam** (pre-midterm), the instructor's figure. Topic: Optimization, regularization, and losses, about **8.3% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M1 | phase=pre | topic="Optimization, regularization, and losses" | weight=25.0% -->

## Overview

How do neural networks turn unbounded real-valued layer outputs (logits) into calibrated probability distributions over two or more classes, and how should we measure the error between predicted probabilities and ground-truth labels? This topic bridges statistical modeling and multi-layer neural classification. It establishes that a single binary classification neuron with a sigmoid output and binary cross-entropy loss is mathematically identical to classical Logistic Regression (a Generalized Linear Model derived from log-odds and Bernoulli MLE). It then generalizes this framework to $K$ classes via the Softmax function and information-theoretic Cross-Entropy loss, explaining why Mean Squared Error (MSE) fails for classification due to non-convexity and saturation.

## Key Concepts

### 1. Odds, Log-Odds (Logits), and the Logistic Function

- **Probability $p \in (0, 1)$:** The probability of the positive class ($y = 1 $).
- **Odds:** The ratio of the probability that the event occurs to the probability that it does not occur:

$$
\text{Odds} = \frac{p}{1 - p} \in (0, \infty)
$$

- **Log-Odds (Logit):** Modeling the natural logarithm of the odds as a linear function $z = w^T x + b \in (-\infty, +\infty)$:

$$
\text{logit}(p) = \ln\left(\frac{p}{1 - p}\right) = z
$$

- **Recovering the Logistic (Sigmoid) Function:** Solving $\ln\left(\frac{p}{1 - p}\right) = z$ for $p$:

$$
\frac{p}{1 - p} = e^z \implies p = e^z(1 - p) \implies p(1 + e^z) = e^z \implies p = \frac{e^z}{1 + e^z} = \frac{1}{1 + e^{-z}} = \sigma(z)
$$

- **Logistic Regression as a Generalized Linear Model (GLM):** Logistic regression is a Generalized Linear Model because it applies a **non-linear link/transformation** (the logistic sigmoid $\sigma(\cdot) $) on top of an underlying **linear combination of inputs** ($z = w^T x + b $).

### 2. Bernoulli Coin-Toss MLE and Binary Cross-Entropy (BCE)

- **Bernoulli Coin-Toss MLE Walkthrough:** Suppose a coin has unknown heads probability $p$, and across $N$ independent tosses $y_i \in \{0, 1\}$ we observe $k = \sum_{i=1}^N y_i$ heads.
  1. **Joint Likelihood:** $\mathcal{L}(p) = \prod_{i=1}^N p^{y_i} (1 - p)^{1 - y_i} = p^k (1 - p)^{N - k}$.
  2. **Log-Likelihood:** $\ln \mathcal{L}(p) = \sum_{i=1}^N \left[ y_i \ln p + (1 - y_i) \ln(1 - p) \right]$.
  3. **Maximize over $p$:** Setting $\frac{d}{dp}\ln \mathcal{L}(p) = \frac{k}{p} - \frac{N - k}{1 - p} = 0$ yields $\hat{p}_{\text{MLE}} = \frac{k}{N}$.
- **Equivalence of Logistic Regression and a Binary Neural Classifier:**
  In logistic regression, each sample $i$ has conditional probability $\hat{p}_i = \sigma(w^T x_i + b)$. Minimizing the **Negative Log-Likelihood (NLL)** over $N$ samples produces the **Binary Cross-Entropy (BCE) / Logistic Loss**:

$$
J_{\text{BCE}}(w, b) = -\frac{1}{N} \sum_{i=1}^N \left[ y_i \ln(\hat{p}_i) + (1 - y_i) \ln(1 - \hat{p}_i) \right]
$$

  Thus, a neural classifier with a sigmoid output computing cross-entropy loss is mathematically identical to logistic regression.

### 3. Multi-Class Classification: One-vs-All vs. Softmax

When classifying across $K > 2$ classes, two strategies exist:

| Strategy | Mechanism | Characteristics |
| :--- | :--- | :--- |
| **One-vs-All (One-vs-Rest)** | Trains **$K$ separate binary classifiers**, one per class $k$, where classifier $k$ treats class $k$ as positive ($1 $) and "all other classes" combined as negative ($0 $). | Outputs are independent sigmoid scores that do not automatically sum to $1.0$; class imbalance per binary sub-problem. |
| **Softmax (Joint Multi-Class)** | Single network outputs a vector of $K$ raw logits $z = [z_1, \dots, z_K]^T$ and applies the **Softmax** function to produce a joint probability distribution over all $K$ classes simultaneously. | Generalizes sigmoid to $K$ classes: $\hat{p}_k > 0$ and $\sum_{k=1}^K \hat{p}_k = 1.0$. |

**Softmax Formula:**

$$
\text{Softmax}(z)_k = \hat{p}_k = \frac{e^{z_k}}{\sum_{j=1}^K e^{z_j}} \quad \text{for } k = 1, \dots, K
$$

### 4. Why Not Use MSE for Logistic / Softmax Classification?

If we apply Mean Squared Error $J_{\text{MSE}} = \frac{1}{2}(\sigma(w^T x + b) - y)^2$ on top of a sigmoid or softmax output:

1. **Non-Convex Loss Landscape:** Composing the nonlinear sigmoid/softmax with a quadratic squared error produces a **non-convex loss surface** with flat plateaus and local optima that are difficult to optimize (even for a single-layer logistic model).
2. **Vanishing Gradient Under Saturation:** By the chain rule, $\frac{\partial J_{\text{MSE}}}{\partial z} = (\hat{p} - y)\,\sigma'(z) = (\hat{p} - y)\hat{p}(1 - \hat{p})$. When the model is confidently wrong (e.g., $y = 1$ but $z \ll 0$ so $\hat{p} \approx 0$), $\sigma'(z) \approx 0$ kills the gradient.
3. **Why Cross-Entropy Fixes Both:** For logistic regression, Cross-Entropy loss is **strictly convex** in $(w, b)$, and the $\sigma'(z) = \hat{p}(1 - \hat{p})$ factor **cancels algebraically** with the denominator of $\frac{\partial J_{\text{CE}}}{\partial \hat{p}}$, giving the clean linear gradient $\frac{\partial J_{\text{CE}}}{\partial z} = \hat{p} - y$.

### 5. Information Theory: Entropy and Cross-Entropy

- **Shannon Entropy $H(P)$:** Quantifies the intrinsic uncertainty or unpredictability of a true probability distribution $P$:

$$
H(P) = -\sum_{k=1}^K P(k) \log P(k)
$$

  - **High Entropy:** Outcomes are spread out / nearly uniform $\longrightarrow$ **less predictable** (high uncertainty).
  - **Low Entropy:** Probability mass is concentrated on one or a few outcomes $\longrightarrow$ **more predictable** (low uncertainty).
- **Cross-Entropy $H(P, Q)$:** Measures the average number of bits/nats needed to encode outcomes drawn from the true distribution $P$ using a code optimized for the predicted distribution $Q$:

$$
H(P, Q) = -\sum_{k=1}^K P(k) \log Q(k)
$$

- **When Cross-Entropy is Minimized ($Q = P $):** By Gibbs' inequality (since $H(P, Q) = H(P) + D_{\text{KL}}(P \parallel Q)$ and $D_{\text{KL}}(P \parallel Q) \ge 0$), cross-entropy satisfies:

$$
H(P, Q) \ge H(P)
$$

  with the global minimum achieved **if and only if $Q = P$** (the predicted distribution exactly matches the true distribution), at which point $H(P, P) = H(P)$.

### ELI5

- **Odds vs. Log-Odds vs. Sigmoid:** If a team has an $80\%$ chance of winning ($p = 0.8 $) and a $20\%$ chance of losing ($1 - p = 0.2 $), their **odds** are $\frac{0.8}{0.2} = 4\text{ to }1$. Taking the logarithm of the odds ($\ln 4 \approx +1.386 $) stretches the $(0, 1)$ probability scale out to $(-\infty, +\infty)$ so a straight line $w^T x + b$ can predict it without ever going below $0\%$ or above $100\%$. The **sigmoid** function reverses that math to turn the straight line back into a probability.
- **Why MSE Fails with Sigmoid:** Imagine a student who is $99.99\%$ sure the answer is "A" when the true answer is "B." With **MSE**, the sigmoid curve is nearly flat at $99.99\%$, so the gradient is practically zero and the model barely updates despite being completely wrong. With **Cross-Entropy** ($-\ln(0.0001) $), being confidently wrong produces a large penalty and a clean gradient ($\hat{p} - y = -0.9999 $) that immediately corrects the weights.
- **Entropy:** A fair 6-sided die where every side is equally likely has **high entropy** (maximum surprise/unpredictability). A loaded die that lands on 6 ninety-nine percent of the time has **low entropy** (highly predictable).

## Worked Examples

### Trace 1: Log-Odds to Sigmoid Probability and BCE Loss

Suppose a binary logistic classifier receives input $x = [1.0, 2.0]^T$ with weights $w = [0.5, 0.5]^T$, bias $b = -0.5$, and true label $y = 1$.

1. **Compute Log-Odds (Logit $z$):**

$$
z = w^T x + b = (0.5)(1.0) + (0.5)(2.0) - 0.5 = 0.5 + 1.0 - 0.5 = 1.0
$$

2. **Compute Odds ($e^z $) and Probability ($\hat{p} = \sigma(z) $):**

$$
\begin{aligned}
\text{Odds} &= \frac{\hat{p}}{1 - \hat{p}} = e^{1.0} \approx 2.7183 \\
\hat{p} &= \sigma(1.0) = \frac{1}{1 + e^{-1.0}} \approx \frac{1}{1 + 0.3679} \approx 0.7311
\end{aligned}
$$

3. **Compute Binary Cross-Entropy Loss for $y = 1$:**

$$
\mathcal{L}_{\text{BCE}} = -\left[ 1 \cdot \ln(0.7311) + 0 \cdot \ln(1 - 0.7311) \right] = -\ln(0.7311) \approx 0.3133
$$

4. **Compute Gradient $\frac{\partial \mathcal{L}_{\text{BCE}}}{\partial z}$:**

$$
\frac{\partial \mathcal{L}_{\text{BCE}}}{\partial z} = \hat{p} - y = 0.7311 - 1.0 = -0.2689
$$

### Trace 2: 3-Class Softmax and Multi-Class Cross-Entropy

Given raw logits $z = [2.0, 1.0, 0.1]^T$ and a one-hot ground-truth target $P = y = [1, 0, 0]^T$ (Class 1 is true):

1. **Exponentiate Logits:**

$$
\begin{aligned}
e^{2.0} &\approx 7.3891, \quad e^{1.0} \approx 2.7183, \quad e^{0.1} \approx 1.1052 \\
\sum_{j=1}^3 e^{z_j} &= 7.3891 + 2.7183 + 1.1052 = 11.2126
\end{aligned}
$$

2. **Softmax Probabilities $Q = \hat{p}$:**

$$
\hat{p}_1 = \frac{7.3891}{11.2126} \approx 0.6590, \quad \hat{p}_2 = \frac{2.7183}{11.2126} \approx 0.2424, \quad \hat{p}_3 = \frac{1.1052}{11.2126} \approx 0.0986
$$

   (Check: $0.6590 + 0.2424 + 0.0986 = 1.0000$.)

3. **Cross-Entropy Loss $H(P, Q)$:**

$$
H(P, Q) = -\sum_{k=1}^3 y_k \ln(\hat{p}_k) = -(1 \cdot \ln(0.6590) + 0 + 0) = -\ln(0.6590) \approx 0.4170
$$

## Practice Questions

**Q1.** Explain why a single neural network classification unit with a sigmoid output and cross-entropy loss is mathematically equivalent to logistic regression, and state why logistic regression is called a Generalized Linear Model (GLM).

> **Answer:** In logistic regression, the probability of the positive class is modeled as $\hat{p} = \sigma(w^T x + b)$, and parameters are estimated by maximizing the Bernoulli log-likelihood, which is identical to minimizing the negative log-likelihood (Binary Cross-Entropy loss). Therefore, a neural unit with sigmoid activation and BCE loss computes the exact same function and optimizes the exact same objective. It is called a Generalized Linear Model because it applies a non-linear link transformation (the logistic/sigmoid function) on top of an underlying linear combination of the inputs ($w^T x + b $).

**Q2.** Show how the logistic (sigmoid) function $\sigma(z) = \frac{1}{1 + e^{-z}}$ is derived starting from the definition of odds and log-odds.

> **Answer:** For an event with probability $p$, the odds are defined as $\frac{p}{1 - p}$. Setting the log-odds (logit) equal to the linear predictor $z$ gives $\ln\left(\frac{p}{1 - p}\right) = z$. Exponentiating both sides yields $\frac{p}{1 - p} = e^z \implies p = e^z - p e^z \implies p(1 + e^z) = e^z$. Dividing by $(1 + e^z)$ and multiplying numerator and denominator by $e^{-z}$ gives $p = \frac{e^z}{1 + e^z} = \frac{1}{1 + e^{-z}} = \sigma(z)$.

**Q3.** Contrast the "one-vs-all" (one-vs-rest) strategy with the Softmax strategy for $K$-class classification.

> **Answer:** **One-vs-all** trains $K$ separate binary classifiers, where the $k$-th classifier learns to distinguish class $k$ from all other $K - 1$ classes combined; its individual sigmoid outputs are uncalibrated with respect to each other and do not sum to $1$. **Softmax** uses a single model with $K$ output logits and normalizes $e^{z_k} / \sum_{j=1}^K e^{z_j}$ across all classes simultaneously, extending binary logistic regression to a valid multi-class probability distribution that sums to $1.0$.

**Q4.** Why is Mean Squared Error (MSE) avoided in favor of Cross-Entropy loss when training a logistic regression or softmax classifier?

> **Answer:** Combining a nonlinear sigmoid or softmax output with MSE produces a **non-convex loss surface** with flat saturation regions where gradients vanish ($\sigma'(z) \approx 0 $) even when the prediction is completely wrong. Using Cross-Entropy (negative log-likelihood) yields a **convex** loss landscape for logistic regression and cancels the sigmoid derivative term in the backward pass, giving a clean, non-saturating gradient $(\hat{p} - y)$.

**Q5.** What does Shannon entropy $H(P)$ measure in information theory, and under what exact condition is the cross-entropy $H(P, Q)$ between a true distribution $P$ and predicted distribution $Q$ minimized?

> **Answer:** Shannon entropy $H(P)$ measures the uncertainty or unpredictability of a distribution: **high entropy** means outcomes are spread out and less predictable, whereas **low entropy** means outcomes are concentrated and highly predictable. The cross-entropy $H(P, Q)$ satisfies $H(P, Q) \ge H(P)$ and is minimized **when $Q = P$** (the predicted distribution exactly matches the true distribution), at which point $H(P, Q)$ equals the entropy $H(P)$ of the true distribution itself.

---

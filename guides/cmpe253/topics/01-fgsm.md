# FGSM (Fast Gradient Sign Method)

## Overview

FGSM is a one-step evasion attack: it computes the gradient of the loss with respect to the input exactly once and applies a single perturbation to push the model toward a wrong prediction. Within the AI threat intelligence curriculum it is the entry point for the evasion family of attacks and a direct prerequisite for adversarial training, since defending a model against adversarial examples requires first being able to generate them cheaply and correctly.

The defining design choice in FGSM is that it perturbs along the SIGN of the input gradient, not the raw gradient itself. An attacker working under a fixed perturbation budget epsilon needs to move exactly epsilon units per coordinate, in whichever direction increases the loss. The raw gradient $\nabla_x J$ points in the correct direction but its components can have wildly different magnitudes (one coordinate might carry a gradient of 5, another of 5000). If the attacker scaled by the raw gradient, large-gradient coordinates would dominate the perturbation and the attack would no longer respect a clean, uniform budget. Taking the sign of each component collapses every coordinate to +1, -1, or 0, so multiplying by epsilon always moves precisely epsilon units in the correct direction on every coordinate, regardless of how large or small that coordinate's gradient happened to be.

For a single logistic neuron, this sign-based perturbation has a clean closed form because the chain rule collapses nicely: the gradient of binary cross-entropy loss with respect to the pre-activation $z$ is just $(p-y)$, and since $z = w \cdot x + b$, the gradient with respect to the input is $(p-y) \cdot w$. This means an attacker only needs the model's weights, the current prediction error $(p-y)$, and the sign of that product times each weight component, to know which direction to nudge every input feature.

A subtlety worth carrying forward: because the attack only nudges by a fixed epsilon in the sign direction, it does not guarantee a flipped prediction. If epsilon is too small relative to how far the decision boundary is from the current point, the perturbed input can still land on the correct side of the boundary. Finding the minimum epsilon required to flip a prediction requires working out how far the pre-activation $z$ needs to move to cross zero, given the fixed per-step rate at which the sign-based perturbation shifts $z$.

## Key Concepts

- **Forward pass (logistic regression):**
  - $z = w \cdot x + b$
  - $p = \sigma(z) = \dfrac{1}{1+e^{-z}}$
  - $J = -[y \ln(p) + (1-y)\ln(1-p)]$ (binary cross-entropy)

- **Input gradient (chain rule):**
  - $\dfrac{\partial J}{\partial z} = \dfrac{\partial J}{\partial p}\cdot\dfrac{\partial p}{\partial z}$, which simplifies to $(p-y)$
  - $\dfrac{\partial J}{\partial x} = \dfrac{\partial J}{\partial z}\cdot\dfrac{\partial z}{\partial x} = (p-y)\cdot w$
  - Note the contrast with the weight gradient used for training: $\nabla_w J = (p-y)\cdot x$. Swapping $w$ and $x$ between the input gradient and weight gradient is a common error.

- **Adversarial example:**
  - $x_{adv} = x + \varepsilon \cdot \text{sign}(\nabla_x J)$
  - Only the sign of each gradient component is used, scaled by the fixed budget $\varepsilon$, never the raw gradient magnitude.
  - If a gradient component is exactly 0, $\text{sign}(0) = 0$, so that input coordinate receives zero perturbation.

- **Class flip check:**
  - After perturbation: $z' = w \cdot x_{adv} + b$, $p' = \sigma(z')$
  - For $y=1$ (true label positive), the attack succeeds if $p' < 0.5$ (equivalently $z' \le 0$), flipping the prediction to the negative class.
  - FGSM does not guarantee a flip for any $\varepsilon > 0$; there is a minimum $\varepsilon$ required to push $z$ across 0.

- **Clipping:** After computing $x_{adv}$, it must be clipped back to the valid input range (e.g., $[0,1]$), since the addition of $\varepsilon \cdot \text{sign}(\cdot)$ can push a coordinate outside the domain the model was defined on.

## Worked Examples

### Example 1: Full derivation with a 2-D input

Setup: $w = [2, -3]$, $b = 0.5$, $x = [0.5, 0.2]$, $y = 1$, $\varepsilon = 0.1$.

1. Forward pass:
   - $z = 2(0.5) + (-3)(0.2) + 0.5 = 1 - 0.6 + 0.5 = 0.9$
   - $p = \dfrac{1}{1+e^{-0.9}} = \dfrac{1}{1+0.4066} = \dfrac{1}{1.4066} = 0.7109$
   - $J = -[1 \cdot \ln(0.7109) + 0 \cdot \ln(1-0.7109)] = -\ln(0.7109) = -(-0.3412) = 0.3412$

2. Gradient:
   - $p - y = 0.7109 - 1 = -0.2891$
   - $\nabla_x J = -0.2891 \cdot [2, -3] = [-0.5782, 0.8673]$
   - $\text{sign}(\nabla_x J) = [-1, +1]$

3. Adversarial example:
   - $x_{adv} = [0.5, 0.2] + 0.1 \cdot [-1, +1] = [0.5 - 0.1, 0.2 + 0.1] = [0.4, 0.3]$

4. Check whether the class flipped:
   - $z' = 2(0.4) + (-3)(0.3) + 0.5 = 0.8 - 0.9 + 0.5 = 0.4$
   - $p' = \dfrac{1}{1+e^{-0.4}} = \dfrac{1}{1+0.6703} = \dfrac{1}{1.6703} = 0.5988$
   - $p' = 0.5988 > 0.5$: the prediction is still positive, the class has not flipped at this $\varepsilon$.
   - To flip the class, $z'$ must reach 0 or below; this means solving for the minimum $\varepsilon$ needed, since $\varepsilon = 0.1$ here is not sufficient.

### Example 2: Full derivation with different weights and budget

Setup: $w = [0.5, -1.5]$, $b = 0.2$, $x = [2, 1]$, $y = 1$, $\varepsilon = 0.15$.

1. Forward pass:
   - $z = 0.5(2) + (-1.5)(1) + 0.2 = 1 - 1.5 + 0.2 = -0.3$
   - $p = \dfrac{1}{1+e^{0.3}} = \dfrac{1}{1.3499} = 0.741$

2. Gradient:
   - $p - y = 0.741 - 1 = -0.259$
   - $\nabla_x J = -0.259 \cdot [0.5, -1.5] = [-0.1295, 0.3885]$
   - $\text{sign}(\nabla_x J) = [-1, +1]$

3. Adversarial example:
   - $x_{adv} = [2, 1] + 0.15 \cdot [-1, +1] = [1.85, 1.15]$

4. Recheck prediction:
   - $z' = 0.5(1.85) + (-1.5)(1.15) + 0.2 = 0.925 - 1.725 + 0.2 = -0.6$
   - $p' = \dfrac{1}{1+e^{0.6}} = 0.354$

## Practice Questions

**Q1.** w = [1, -2], b = -0.3, x = [0.6, 0.1], y = 1, and the sign direction of the attack has already been established. Find the minimum $\varepsilon$ needed to flip this neuron's prediction (i.e., drive $z'$ to 0 or below).

> **Answer:**
> First establish the original state and gradient direction.
> $z = 1(0.6) + (-2)(0.1) - 0.3 = 0.6 - 0.2 - 0.3 = 0.1$
> $p = \dfrac{1}{1+e^{-0.1}} = \dfrac{1}{1.9048} = 0.5250$ (correctly predicts class 1, since $p > 0.5$ and $y=1$)
> $p - y = 0.5250 - 1 = -0.4750$
> $\nabla_x J = -0.4750 \cdot [1, -2] = [-0.475, 0.950]$
> $\text{sign}(\nabla_x J) = [-1, +1]$
>
> The perturbed pre-activation as a function of $\varepsilon$ is:
> $z'(\varepsilon) = w \cdot (x + \varepsilon \cdot \text{sign}) + b = z + \varepsilon \cdot (w \cdot \text{sign})$
> $w \cdot \text{sign} = 1(-1) + (-2)(1) = -1 - 2 = -3$
> $z'(\varepsilon) = 0.1 - 3\varepsilon$
>
> To flip the class ($y=1 \to$ predict 0), we need $z' \le 0$:
> $0.1 - 3\varepsilon \le 0 \implies \varepsilon \ge \dfrac{0.1}{3} = 0.0333$
>
> Minimum $\varepsilon \approx 0.0333$.

**Q2.** Suppose $\nabla_x J = [12, -0.001, 7]$ and $\varepsilon = 0.02$. What is the perturbation vector $x_{adv} - x$? Explain why the large difference in magnitude between the gradient components (12 vs. 0.001 vs. 7) has no effect on the size of the perturbation.

> **Answer:**
> $\text{sign}([12, -0.001, 7]) = [+1, -1, +1]$
> Perturbation $= \varepsilon \cdot \text{sign} = 0.02 \cdot [+1, -1, +1] = [0.02, -0.02, 0.02]$
>
> Explanation: FGSM discards the magnitude of the gradient and keeps only its sign. Whether a component's gradient is 12 or 0.001, both map to the same unit step, +1 or -1. This guarantees the perturbation's $L_\infty$ norm is always exactly $\varepsilon$ (the attacker's declared budget), unlike a raw-gradient attack where the coordinate with gradient 12 would dominate the perturbation and the coordinate with gradient 0.001 would barely move.

**Q3.** w = [2, 0, -1], b = 0.1, x = [0.4, 0.4, 0.4], y = 1, $\varepsilon = 0.1$. Compute $x_{adv}$ and explain what happens to the second coordinate.

> **Answer:**
> $z = 2(0.4) + 0(0.4) + (-1)(0.4) + 0.1 = 0.8 + 0 - 0.4 + 0.1 = 0.5$
> $p = \dfrac{1}{1+e^{-0.5}} = \dfrac{1}{1.6065} = 0.6225$
> $p - y = 0.6225 - 1 = -0.3775$
> $\nabla_x J = -0.3775 \cdot [2, 0, -1] = [-0.755, 0, 0.3775]$
> $\text{sign}(\nabla_x J) = [-1, 0, +1]$
> $x_{adv} = [0.4 - 0.1, 0.4 + 0, 0.4 + 0.1] = [0.3, 0.4, 0.5]$
>
> The second coordinate of $x$ receives zero perturbation. This is because $w_2 = 0$, so $\nabla_x J$'s second component is $(p-y)\cdot 0 = 0$ regardless of how confident or wrong the prediction is, and $\text{sign}(0) = 0$. A zero weight on a feature means that feature has no influence on $z$, so FGSM correctly leaves it untouched.

**Q4.** x = [0.95, 0.05], $\varepsilon = 0.1$, and $\text{sign}(\nabla_x J) = [+1, -1]$. Compute $x_{adv}$ before clipping and after clipping to the valid range $[0,1]$.

> **Answer:**
> Raw $x_{adv} = [0.95 + 0.1, 0.05 - 0.1] = [1.05, -0.05]$
> After clipping to $[0,1]$: $x_{adv} = [1.0, 0.0]$
>
> Both coordinates land outside the valid pixel range before clipping, since $x$ started near the boundary on both sides. This shows that clipping is needed any time an input coordinate sits close to the edge of the valid range, even for a small $\varepsilon$.

**Q5.** w = [1, -2], b = -0.5, x = [0.3, 0.6], y = 0, $\varepsilon = 0.05$. Compute $p$, the gradient, the sign vector, and $x_{adv}$. Then verify whether the perturbation pushes the prediction toward or away from the correct label.

> **Answer:**
> $z = 1(0.3) + (-2)(0.6) - 0.5 = 0.3 - 1.2 - 0.5 = -1.4$
> $p = \dfrac{1}{1+e^{1.4}} = \dfrac{1}{1+4.0552} = \dfrac{1}{5.0552} = 0.1978$
> $p - y = 0.1978 - 0 = 0.1978$
> $\nabla_x J = 0.1978 \cdot [1, -2] = [0.1978, -0.3956]$
> $\text{sign}(\nabla_x J) = [+1, -1]$
> $x_{adv} = [0.3 + 0.05, 0.6 - 0.05] = [0.35, 0.55]$
>
> Check direction: recompute $z'$ at $x_{adv}$: $z' = 1(0.35) + (-2)(0.55) - 0.5 = 0.35 - 1.1 - 0.5 = -1.25$, so $p' = \dfrac{1}{1+e^{1.25}} = \dfrac{1}{4.4903} = 0.2227$. Since $p' = 0.2227 > p = 0.1978$, the perturbation increases $p$ toward the decision boundary (even though the model still predicts class 0 correctly), confirming FGSM is moving the input away from the correct label $y=0$, exactly as intended for an untargeted attack.

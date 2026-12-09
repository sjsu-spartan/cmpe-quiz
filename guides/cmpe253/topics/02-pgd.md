# PGD (Projected Gradient Descent)

## Overview

PGD extends FGSM from a single perturbation step into an iterative attack: instead of taking one jump of size epsilon in the gradient-sign direction, it takes many smaller steps of size alpha (with alpha less than epsilon), and after each step it projects the current point back into a constraint region before continuing. This makes PGD substantially stronger than FGSM at finding adversarial examples, because it can follow the local gradient landscape across multiple small corrections rather than committing to one large jump that might overshoot or undershoot the decision boundary. In the threat intelligence curriculum, PGD is the standard inner-loop attack used to stress-test a model's robustness and is the attack typically used during adversarial training.

The one design detail that separates a correct PGD implementation from a broken one is where the constraint ball is anchored. The adversary's budget is defined relative to the original, unmodified input $x_0$: the attacker is only allowed to end up within epsilon of that original point, in any single coordinate. The ball is therefore fixed at $x_0$ for the entire attack, not recentered at whatever the current iterate happens to be. If the projection step incorrectly clips around the current iterate $x_t$ instead of the fixed $x_0$, each step's box simply follows the point wherever it drifts, so the clipping constraint never actually binds. Over many iterations, the adversarial example can wander arbitrarily far from the original input, silently violating the attacker's declared budget. The correct anchor keeps the box fixed at $[x_0 - \varepsilon, x_0 + \varepsilon]$ in every coordinate, so no matter how many steps the attack takes, the final point can never exceed the epsilon budget from the original input.

After the ball projection, a second, independent clip is applied to keep every coordinate inside the valid input range (typically $[0,1]$ for normalized pixel-style features). These two clips serve different purposes and must both be applied in sequence: the first enforces the adversary's perturbation budget relative to $x_0$, and the second enforces that the resulting point is still a physically valid input to the model, regardless of what the budget constraint alone would allow.

## Key Concepts

- **Constraint ball (anchored at $x_0$, not current $x$):**
  - For each coordinate $i$: $[x_0[i] - \varepsilon, x_0[i] + \varepsilon]$
  - Additional constraint: clip to $[0,1]$ (valid input range), applied after the ball projection.

- **Iterative update, for $k = 1$ to $K$:**
  - Compute gradient at the current iterate: $\nabla_x J(x_{k-1})$
  - Take a step of size $\alpha$ (with $\alpha < \varepsilon$): $x'_k = x_{k-1} + \alpha \cdot \text{sign}(\nabla_x J(x_{k-1}))$
  - Project back into the ball around $x_0$: $x_k = \Pi_\varepsilon[x'_k]$, where
    - $x_k[i] = \text{clip}(x'_k[i],\, x_0[i]-\varepsilon,\, x_0[i]+\varepsilon)$
    - $x_k[i] = \text{clip}(x_k[i],\, 0,\, 1)$

- **Termination:** after $K$ steps, typically $K = \lceil \varepsilon / \alpha \rceil$, the attack has had enough steps to reach the boundary of the epsilon-ball from any starting direction.

- **The trap:** project around $x_0$, never around the current iterate $x_t$. Anchoring the box at the current point defeats the entire purpose of the budget constraint, since the box then simply follows the iterate.

## Worked Examples

### Example 1: Three-iteration attack reaching the box boundary

Setup: $x_0 = [0.40, 0.70]$ (original input), $\varepsilon = 0.10$, $\alpha = 0.04$, sign of the gradient assumed consistently $[-1, +1]$ across all iterations for simplicity.

Constraint box: $[0.30, 0.50] \times [0.60, 0.80]$

**Iteration 1:**
- $x_0 = [0.40, 0.70]$
- $\text{sign}(\nabla_x J) = [-1, +1]$
- $x'_1 = [0.40 - 0.04,\ 0.70 + 0.04] = [0.36, 0.74]$
- Clip to box: $x_1 = [0.36, 0.74]$ (already within the box, no clipping needed)

**Iteration 2:**
- $x_1 = [0.36, 0.74]$
- $\text{sign}(\nabla_x J) = [-1, +1]$ (same direction)
- $x'_2 = [0.36 - 0.04,\ 0.74 + 0.04] = [0.32, 0.78]$
- Clip to box: $x_2 = [0.32, 0.78]$ (still within the box)

**Iteration 3:**
- $x_2 = [0.32, 0.78]$
- $x'_3 = [0.32 - 0.04,\ 0.78 + 0.04] = [0.28, 0.82]$
- Clip to box: $x_3 = [\text{clip}(0.28, 0.30, 0.50),\ \text{clip}(0.82, 0.60, 0.80)] = [0.30, 0.80]$
- Now the attack hits the box boundary on both coordinates: the lower bound (0.30) on $x$, the upper bound (0.80) on $y$.

After 3 steps, the attack sits at a corner of the box. This matches the typical step count $K = \lceil 0.10 / 0.04 \rceil = 3$.

### Example 2: Single-step projection with mixed-sign gradient direction

Setup: $x = [0.2, 0.8]$, $x_0 = [0.5, 0.5]$, $\varepsilon = 0.2$, $\alpha = 0.1$, $\text{sign}(\nabla_x J) = [-1, -1]$.

- Constraint box: $[0.3, 0.7] \times [0.3, 0.7]$
- $x' = [0.2, 0.8] + 0.1 \cdot [-1, -1] = [0.1, 0.7]$
- Clip to box: $[\text{clip}(0.1, 0.3, 0.7),\ \text{clip}(0.7, 0.3, 0.7)] = [0.3, 0.7]$

The first coordinate gets pulled up to the lower box boundary (0.3), while the second coordinate (0.7) lands exactly on the upper box boundary without needing adjustment.

## Practice Questions

**Q1.** $x_0 = [0.3, 0.6]$, $\varepsilon = 0.1$. A proposed (unprojected) step produces $x' = [0.1, 0.9]$. Compute the constraint box and the projected point.

> **Answer:**
> Box: $[0.3 - 0.1,\ 0.3 + 0.1] \times [0.6 - 0.1,\ 0.6 + 0.1] = [0.2, 0.4] \times [0.5, 0.7]$
>
> Project $x'$:
> - First coordinate: $\text{clip}(0.1,\ 0.2,\ 0.4) = 0.2$ (below the lower bound, pulled up)
> - Second coordinate: $\text{clip}(0.9,\ 0.5,\ 0.7) = 0.7$ (above the upper bound, pulled down)
>
> Projected point: $[0.2, 0.7]$

**Q2.** $x_0 = [0.05, 0.92]$, $\varepsilon = 0.1$, $\alpha = 0.06$, and the gradient sign is consistently $[-1, +1]$ for two iterations. Run both iterations, applying the ball projection (anchored at $x_0$) followed by the $[0,1]$ input-range clip at each step.

> **Answer:**
> Ball (before range clip): coordinate 1: $[0.05-0.1,\ 0.05+0.1] = [-0.05, 0.15]$; coordinate 2: $[0.92-0.1,\ 0.92+0.1] = [0.82, 1.02]$
>
> **Iteration 1:**
> - $x'_1 = [0.05 - 0.06,\ 0.92 + 0.06] = [-0.01, 0.98]$
> - Ball clip: coord 1: $\text{clip}(-0.01, -0.05, 0.15) = -0.01$ (inside the ball); coord 2: $\text{clip}(0.98, 0.82, 1.02) = 0.98$ (inside the ball)
> - Range clip to $[0,1]$: coord 1: $\text{clip}(-0.01, 0, 1) = 0.0$; coord 2: $0.98$ unchanged
> - $x_1 = [0.0, 0.98]$
>
> **Iteration 2:**
> - $x'_2 = [0.0 - 0.06,\ 0.98 + 0.06] = [-0.06, 1.04]$
> - Ball clip: coord 1: $\text{clip}(-0.06, -0.05, 0.15) = -0.05$ (hits the lower ball bound); coord 2: $\text{clip}(1.04, 0.82, 1.02) = 1.02$ (hits the upper ball bound)
> - Range clip to $[0,1]$: coord 1: $\text{clip}(-0.05, 0, 1) = 0.0$; coord 2: $\text{clip}(1.02, 0, 1) = 1.0$
> - $x_2 = [0.0, 1.0]$
>
> This example shows both clips firing in the same iteration: the ball clip enforces the epsilon budget relative to $x_0$, and the separate $[0,1]$ clip then enforces input validity.

**Q3.** For $\varepsilon = 0.25$ and $\alpha = 0.07$, how many PGD iterations $K$ are needed (using $K = \lceil \varepsilon/\alpha \rceil$) to guarantee the attack can reach the boundary of the epsilon-ball?

> **Answer:**
> $K = \lceil 0.25 / 0.07 \rceil = \lceil 3.571 \rceil = 4$
>
> Four iterations are required. Three iterations would only cover $3 \times 0.07 = 0.21 < 0.25$, falling short of the full budget; a fourth step is needed to close the remaining $0.25 - 0.21 = 0.04$ gap (after which the projection clips the overshoot back to the boundary).

**Q4.** $x_0 = [0.5]$, $\varepsilon = 0.1$, $\alpha = 0.05$, gradient sign is $+1$ for 3 consecutive iterations. Compare the result after 3 iterations under (a) the correct projection anchored at $x_0$, versus (b) the incorrect "trap" implementation that re-anchors the box at the current iterate each step. State the final distance from $x_0$ in each case and which one violates the budget.

> **Answer:**
> **(a) Correct (anchored at $x_0$):** box is fixed at $[0.4, 0.6]$ for all three iterations.
> - Iter 1: $x'_1 = 0.5 + 0.05 = 0.55$; clip to $[0.4,0.6]$: $x_1 = 0.55$
> - Iter 2: $x'_2 = 0.55 + 0.05 = 0.60$; clip to $[0.4,0.6]$: $x_2 = 0.60$
> - Iter 3: $x'_3 = 0.60 + 0.05 = 0.65$; clip to $[0.4,0.6]$: $x_3 = 0.60$ (clipped back down)
> - Final distance from $x_0$: $|0.60 - 0.5| = 0.10 = \varepsilon$. Exactly at the budget boundary, constraint respected.
>
> **(b) Incorrect (box re-anchored at current iterate each step):** box at step $t$ becomes $[x_{t-1}-\varepsilon, x_{t-1}+\varepsilon]$, which always contains $x_{t-1}+\alpha$ since $\alpha < \varepsilon$, so no clipping ever triggers.
> - Iter 1: $x_1 = 0.5 + 0.05 = 0.55$ (box $[0.45,0.65]$ contains it, unclipped)
> - Iter 2: $x_2 = 0.55 + 0.05 = 0.60$ (box $[0.50,0.70]$ contains it, unclipped)
> - Iter 3: $x_3 = 0.60 + 0.05 = 0.65$ (box $[0.55,0.75]$ contains it, unclipped)
> - Final distance from $x_0$: $|0.65 - 0.5| = 0.15 > \varepsilon = 0.1$. The budget is violated.
>
> This confirms the trap: anchoring the box at the current iterate lets the perturbation drift arbitrarily past the declared budget, while anchoring at $x_0$ correctly caps the drift at exactly $\varepsilon$.

**Q5.** $x_0 = [0.45, 0.2]$, $\varepsilon = 0.15$. A step produces $x' = [0.5, 0.1]$. Compute the box and the projection, and state whether any clipping actually changes the point.

> **Answer:**
> Box: $[0.45-0.15,\ 0.45+0.15] \times [0.2-0.15,\ 0.2+0.15] = [0.30, 0.60] \times [0.05, 0.35]$
>
> Project $x' = [0.5, 0.1]$:
> - First coordinate: $\text{clip}(0.5, 0.30, 0.60) = 0.5$ (already inside the box)
> - Second coordinate: $\text{clip}(0.1, 0.05, 0.35) = 0.1$ (already inside the box)
>
> Projected point: $[0.5, 0.1]$, unchanged. This illustrates that projection is a no-op whenever the unprojected step already lands inside the box; clipping only has an effect when a coordinate falls outside the $[x_0-\varepsilon, x_0+\varepsilon]$ range.

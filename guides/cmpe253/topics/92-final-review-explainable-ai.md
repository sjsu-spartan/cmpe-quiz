# Final Review Ch 2: Explainable AI (xAI)

## Overview

This chapter summarizes the final-exam formulas, worked calculations, and common pitfalls for Explainable AI from the CMPE 253 Final Study Guide (Chapter 2, Mock Final Q7 to Q12) and Homework 3 Part B (Q5 to Q8). It covers LIME kernels and weighted least-squares (WLS) surrogates, exact 3-feature Shapley values, linear SHAP and interaction games, explanation assurance (Stability, Deletion Faithfulness, Fidelity, and EAS), Attribution Drift Index (ADI) with Spearman rank correlation, PDP versus ALE under correlated features, and minimal versus actionable counterfactual recourse.

## Key Concepts

- **LIME kernel and WLS surrogate.**
  - Exponential kernel: `pi(d) = exp(-d^2 / omega^2)` with default width `omega = 0.75 * sqrt(p)` for `p` features. Small `omega` yields very local, noisy fits; large `omega` yields near-global fits.
  - One-feature WLS surrogate `f_hat(x) = beta_0 + beta_1 * x`:
    - `beta_1 = (sum(w)*sum(wxy) - sum(wx)*sum(wy)) / (sum(w)*sum(wx^2) - (sum(wx))^2)`
    - `beta_0 = (sum(wy) - beta_1 * sum(wx)) / sum(w)`
  - Surrogate Fidelity (deck definition): `Fidelity = 100 - |f_hat(x) - f(x)| / f(x) * 100`. Divide the gap by the black-box prediction `f(x)`, never by `f_hat(x)`.
- **Exact Shapley values and Linear SHAP.**
  - General formula: `phi_i = sum_{S subset N\{i}} [|S|! * (n - |S| - 1)! / n!] * [v(S union {i}) - v(S)]`.
  - For `n = 3` features, coalition weights are NOT equal: `|S| = 0 -> 1/3`, `|S| = 1 -> 1/6` (two coalitions), `|S| = 2 -> 1/3`. Notice `1/3 + 1/6 + 1/6 + 1/3 = 1`.
  - Linear SHAP: `phi_i = beta_i * (x_i - E[x_i])`. Always state the baseline and verify local accuracy (efficiency): `v(empty) + sum(phi_i) = f(x)`.
  - In interaction games (for example, `f = 2*x1*x2 + 3*x3`), symmetry splits the shared interaction equally (`phi_1 = phi_2 = 6`) while additivity assigns the purely additive term directly to `x3` (`phi_3 = 3`).
- **Explanation Assurance Score (EAS, deck definition).**
  - **Stability:** Mean pairwise Jaccard similarity `|A intersect B| / |A union B| * 100` across reruns. Bands: `>= 80` stable, `50 to 79` moderate, `< 50` unstable.
  - **Faithfulness (deletion test):** Compute trapezoid AUC `sum_k (c_k + c_{k+1}) / 2` for attribution-ordered vs. random-ordered deletion curves; `Faithfulness = (AUC_rand - AUC_attr) / AUC_rand * 100`. Bands: `>= 20` faithful, `10 to 19` weak, `< 10` not faithful.
  - **EAS composite:** `EAS = 0.35 * Stability + 0.40 * Faithfulness + 0.25 * Fidelity`. Bands: `>= 80` audit-grade, `60 to 79` supportive, `< 60` low-assurance (cannot be cited alone as evidence).
- **Attribution Drift Index (ADI) and Spearman rank agreement.**
  - `ADI = 0.5 * sum_i |p_i - q_i|` where `p_i, q_i` are percentage shares of total `|attribution|`. Remember the `0.5` factor! Bands: `< 10` stable, `10 to 25` monitor, `> 25` investigate (significant drift).
  - Spearman rank correlation: `rho = 1 - 6 * sum(d_i^2) / (n * (n^2 - 1))`. A high `rho` (such as `0.886`) can still hide a swap at rank 1, which changes the top adverse-action reason cited to a customer.
- **PDP vs. ALE under correlation (HW3 Q8).** Partial Dependence Plots (PDP) substitute `x1 = g` across all rows, querying impossible off-manifold combinations when features are correlated (`rho = 0.9`) and leaking `x2^2`'s effect into `x1` (slope degrades from 3.0 to 2.40, RMSE rises to 0.614). Accumulated Local Effects (ALE) evaluate small differences inside real quantile bins, staying close to the true slope (`2.91`, RMSE `0.097`). Even interventional Shapley shifts credit across correlated features because trees extrapolate off-manifold.
- **Minimal vs. actionable counterfactuals.**
  - Minimal-L2 perturbation to reach threshold `tau` in a logistic/linear model: `Delta* = (logit(tau) - w^T x - b) * w / ||w||^2`.
  - Single mutable feature `j`: `Delta x_j = -s(x) / w_j` (for threshold logit 0). Drop immutable features such as past delinquencies before optimizing; unconstrained L2 solutions often prescribe impossible changes.

### ELI5

Think of xAI auditing as checking both a translator and what they translated. Fidelity checks whether the simple local model matches the black box at one point, stability checks whether rerunning the explanation gives the same top reasons, and deletion faithfulness checks whether removing the supposedly top reasons actually drops the model's score faster than removing random features. High fidelity alone is useless if the explanation changes every time you click refresh.

## Worked Examples

**Example 1: LIME kernel and WLS surrogate (Mock Final Q7).**
With `p = 9`, `omega = 0.75 * sqrt(9) = 2.25`, `omega^2 = 5.0625`. Kernel weights: `pi(0.5) = exp(-0.25/5.0625) = 0.9518`, `pi(1.5) = 0.6412`, `pi(3.0) = 0.1690`.
For the four points `(0.20, 0.30, w=0.4)`, `(0.40, 0.45, w=1.0)`, `(0.60, 0.70, w=1.0)`, `(0.80, 0.80, w=0.6)`:
`sum(w) = 3.0`, `sum(wx) = 1.56`, `sum(wy) = 1.75`, `sum(wxy) = 1.008`, `sum(wx^2) = 0.92`.
`beta_1 = (3.0*1.008 - 1.56*1.75) / (3.0*0.92 - 1.56^2) = 0.294 / 0.3264 = 0.9007`.
`beta_0 = (1.75 - 0.9007*1.56) / 3.0 = 0.1150`.
At `DTI = 0.50`, `f_hat(0.50) = 0.5653`, gap `= 0.0347`, `Fidelity = 100 - (0.0347/0.60)*100 = 94.22`.

**Example 2: Exact 3-feature Shapley values (Mock Final Q8).**
Coalitions: `v(empty) = 0.40`, `v(A) = 0.55`, `v(B) = 0.46`, `v(C) = 0.36`, `v(AB) = 0.66`, `v(AC) = 0.50`, `v(BC) = 0.44`, `v(ABC) = 0.68`.
- `phi_A = (1/3)(0.15) + (1/6)(0.20) + (1/6)(0.14) + (1/3)(0.24) = 0.1867`.
- `phi_B = (1/3)(0.06) + (1/6)(0.11) + (1/6)(0.08) + (1/3)(0.18) = 0.1117`.
- `phi_C = (1/3)(-0.04) + (1/6)(-0.05) + (1/6)(-0.02) + (1/3)(0.02) = -0.0183`.
Efficiency check: `0.1867 + 0.1117 - 0.0183 = 0.2800 = 0.68 - 0.40`. Adverse-action reasons (positive deny drivers): (1) DTI, (2) delinquencies; income lowers deny score so it is not a denial reason.

**Example 3: EAS calculation (Mock Final Q10).**
Reruns give pairwise Jaccards `2/4 = 0.50`, `2/4 = 0.50`, `1/5 = 0.20`, so `Stability = 40.0%` (unstable).
Deletion curves give `AUC_attr = (0.80+0.58)/2 + (0.58+0.50)/2 + (0.50+0.46)/2 + (0.46+0.42)/2 = 2.15`, `AUC_rand = 0.77 + 0.70 + 0.605 + 0.485 = 2.56`.
`Faithfulness = (2.56 - 2.15) / 2.56 * 100 = 16.02%` (weak).
`Fidelity = 100 - |0.74 - 0.80|/0.80 * 100 = 92.50`.
`EAS = 0.35*40.0 + 0.40*16.02 + 0.25*92.50 = 14.00 + 6.41 + 23.13 = 43.53` (`< 60`, low-assurance, cannot be cited alone).

## Practice Questions

**Q1.** Why are the four marginal contributions for a feature in a 3-feature Shapley calculation weighted `(1/3, 1/6, 1/6, 1/3)` instead of `1/4` each?

> **Answer:** Shapley weights each subset `S` by `|S|! * (n - |S| - 1)! / n!`, which is the fraction of all `n! = 6` feature orderings in which `S` precedes feature `i`. There are 2 orderings where `i` arrives first (`|S| = 0`, weight `2/6 = 1/3`), 1 ordering for each singleton `S` (`|S| = 1`, weight `1/6` each), and 2 orderings where `i` arrives last (`|S| = 2`, weight `2/6 = 1/3`).

**Q2.** Two explanation methods achieve Spearman rank correlation `rho = 0.886` across 6 features, yet a compliance team still flags a discrepancy. How is that possible?

> **Answer:** Swapping ranks 1 and 2 (and ranks 4 and 5) gives `sum(d^2) = 4`, yielding `rho = 1 - 24/210 = 0.886`. Even though overall ranking looks highly correlated, the #1 feature changed, and adverse-action notices cite the top-ranked reason.

**Q3.** Monthly attribution shares shift from `(40%, 30%, 20%, 10%, 0%)` to `(33%, 20%, 15%, 5%, 27%)` where the fifth feature is ZipCode. Compute ADI and state the governance action.

> **Answer:** Absolute differences are `7, 10, 5, 5, 27`, summing to `54`. `ADI = 0.5 * 54 = 27.0 > 25` (significant drift). ZipCode accounts for `27/54 = 50%` of the total absolute shift and is a likely protected-attribute proxy, requiring an immediate fairness and pipeline audit.

**Q4.** A logistic deny-model has `w = (2.5, 0.8)` for `(DTI, delinquencies)` and `b = -1.5`. At `x = (0.70, 1)`, compare the unconstrained L2 counterfactual to the DTI-only recourse for logit `<= 0`.

> **Answer:** `w^T x + b = 1.05`, `||w||^2 = 6.89`. Unconstrained `Delta* = (-1.05/6.89)*(2.5, 0.8) = (-0.381, -0.122)`, which asks to reduce past delinquencies (immutable). Holding delinquencies at 1 gives `2.5*DTI + 0.8 - 1.5 = 0`, so `DTI = 0.28` and `Delta DTI = -0.42` (10% larger cut, but actionable).

**Q5.** Why does ALE outperform PDP when two predictors `x1` and `x2` have correlation `rho = 0.9`?

> **Answer:** PDP forces every row to take `x1 = g` regardless of its `x2`, creating unrealistic off-manifold points where tree models extrapolate poorly and attribute `x2`'s nonlinear effect to `x1`. ALE computes local differences only within narrow quantile bins containing real observations, avoiding off-manifold extrapolation.

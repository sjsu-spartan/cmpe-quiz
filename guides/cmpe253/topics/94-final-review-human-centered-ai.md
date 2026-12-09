# Final Review Ch 4: Human-Centered AI Design

## Overview

This chapter covers the final-exam formulas, decision bands, and worked examples for Human-Centered AI (HCAI) Design from the CMPE 253 Final Study Guide (Chapter 4, Mock Final Q19 to Q24). It includes 95% confidence bands and uncertainty routing, Trust Calibration Score (TCS) versus true human-AI team accuracy and discrimination, human control patterns and cost-based review thresholds, MAD-scaled linear recourse with retraining safety margins, monitoring false-alarm rates and check cadences, stakeholder impact tiers, show/hide/guard utility analysis, and RST maturity.

## Key Concepts

- **Confidence bands and uncertainty routing (deck rule).**
  - `95% CI = s +- 1.96 * SE`, width `W = 3.92 * SE = 3.92 * sqrt(p * (1 - p) / n)`.
  - Sample size for target width `W`: `n = ceil(3.92^2 * p * (1 - p) / W^2)`.
  - Routing order: **check width first!** If `width > 0.20 -> ABSTAIN`; else if `s < 0.35 -> AUTO`; else if `s > 0.65 -> FLAG`; else `REVIEW`.
- **Trust Calibration Score (TCS) vs. team accuracy.**
  - `override_rate = r * b + (1 - r) * a`, where `r` is AI accuracy, `a = P(override | AI wrong)`, and `b = P(override | AI right)`.
  - `trust = 1 - override_rate` (compliance rate, NOT accuracy!).
  - `TCS = 1 - |trust - r|`.
  - `Team accuracy = r * (1 - b) + (1 - r) * a`.
  - **Team beats AI alone iff** `(1 - r) * a > r * b`, equivalently `a / b > r / (1 - r)`.
  - **Exam trap:** A blind team (`a = b = 1 - r`) achieves `TCS = 1.000` while scoring worse than the AI alone! Always report discrimination `a - b` beside TCS.
- **Control pattern, workload, and cost-based review threshold (deck rules).**
  - `Control score = Impact * Uncertainty` (1 to 5 each). Bands: `>= 15` human-in-the-loop, `6 to 14` human-on-the-loop, `< 6` out-of-the-loop. Treat boundary scores as the higher tier.
  - Expected-cost review threshold: `review if s > c_review / c_harm`. Derived from unit costs, not habit.
- **Linear recourse and retraining safety margins.**
  - For linear score `s(x) = w^T x + b` with approval at `s >= 0`, single-feature change is `Delta x_j = -s(x) / w_j`. Exclude immutable features (such as past late payments).
  - MAD-scaled L1 cost: `|Delta x_j| / MAD_j` compares changes across features with different units.
  - Robust recourse under retraining score shift `N(0, sigma_s^2)`: `P(valid) = Phi(m / sigma_s)`. A zero margin gives a 50% coin flip; 95% validity requires margin `m_95 = 1.645 * sigma_s`.
- **Monitoring alarms, cadence harm, and input drift.**
  - Accuracy false-alarm probability when true accuracy `r > SLO`: `P = Phi((SLO - r) / sqrt(r * (1 - r) / n))`. Larger `n` shrinks SE and slashes false alarms.
  - Cadence harm before containment: `Excess errors = Delta_error * daily_volume * (interval / 2 + response_time)`. Average detection delay is half the check interval.
- **Stakeholder impact, show/hide/guard utility, and RST maturity.**
  - `Stakeholder impact = Severity * Likelihood` (`>= 15` High, `6 to 14` Medium, `< 6` Low; boundary values count as High).
  - `Net utility = benefit - anchoring_rate * harm - cost`. Guard wins while its cost `c` is smaller than the net gap over the best alternative.
  - RST maturity averages Reliable, Safe, and Trustworthy scores (0 to 4 scale) and measures gap to target (such as Defined = 3).

### ELI5

Putting a human in the loop does not automatically make an AI safer. If the human just rubber-stamps or randomly overrides 15% of predictions without knowing when the AI is wrong, team accuracy actually drops below the AI's solo accuracy even though average "trust" looks perfectly matched. Real human-centered design checks whether humans can tell good predictions from bad ones (`a - b`), routes uncertain cases to people before they cause harm, and leaves a safety cushion on recourse advice so the next model update does not break the promise.

## Worked Examples

**Example 1: Confidence bands and routing (Mock Final Q19).**
- Case A (`s = 0.68, SE = 0.05`): CI `[0.582, 0.778]`, width `0.196 <= 0.20`, `s > 0.65` -> **FLAG**.
- Case B (`s = 0.30, SE = 0.06`): CI `[0.182, 0.418]`, width `0.235 > 0.20` -> **ABSTAIN** (even though `s < 0.35`, width rule comes first!).
- Case C (`s = 0.50, SE = 0.03`): CI `[0.441, 0.559]`, width `0.118`, `0.35 <= s <= 0.65` -> **REVIEW**.
- Target width `<= 0.08` at `p = 0.70`: `n = ceil(3.92^2 * 0.70 * 0.30 / 0.08^2) = ceil(504.21) = 505`.

**Example 2: Blind team vs. discriminating team (Mock Final Q20).**
AI accuracy `r = 0.85`. Required ratio to beat AI: `a / b > 0.85 / 0.15 = 5.67`.
- Team 1 (`a = b = 0.15`): `override = 0.150`, `trust = 0.850`, `TCS = 1.000` (looks perfect!), yet `Acc = 0.85*0.85 + 0.15*0.15 = 74.5%` (worse than AI) and `a - b = 0`.
- Team 2 (`a = 0.60, b = 0.04`): `override = 0.85*0.04 + 0.15*0.60 = 0.124`, `trust = 0.876`, `TCS = 0.974`, `Acc = 0.85*0.96 + 0.15*0.60 = 90.6%`, `a - b = 0.56`, `a/b = 15 > 5.67`. TCS alone misleads.

**Example 3: Recourse with 95% retraining margin (Mock Final Q22).**
`s = 0.03*28 - 0.6*0.50 - 0.8*1 + 0.2 = -0.06` (denied).
- Income alone: `+0.06 / 0.03 = +$2.0k` (MAD cost `2/10 = 0.20`).
- Debt ratio alone: `-0.06 / 0.6 = -0.10` (MAD cost `0.10/0.20 = 0.50`). Income is cheaper; late payments are immutable.
- With retraining shift `sigma_s = 0.12`: at `m = 0.01`, `P(valid) = Phi(0.01/0.12) = Phi(0.0833) = 53.3%`. For 95% validity, `m_95 = 1.645 * 0.12 = 0.1974`, needing extra income `0.1974 / 0.03 = +$6.58k`, for a total income rise of `+$8.58k` (approx `+$8.6k`).

## Practice Questions

**Q1.** Why does the uncertainty-routing rule check CI width before checking the point score `s`?

> **Answer:** A low point score like `s = 0.30` can still have a wide uncertainty band (such as `[0.182, 0.418]`, width `0.235 > 0.20`) that crosses into the review region. Auto-clearing such a case hides high epistemic uncertainty, so abstaining to a human must take precedence.

**Q2.** Derive the threshold on `a / b` for a human-AI team to beat the AI alone at AI accuracy `r`.

> **Answer:** Team accuracy is `r(1 - b) + (1 - r)a = r - rb + (1 - r)a`. This exceeds `r` if and only if `(1 - r)a > rb`, which rearranges to `a / b > r / (1 - r)`. At `r = 0.85`, the human must be at least `5.67` times more likely to override wrong AI outputs than right ones.

**Q3.** A fraud model makes 2,000 decisions/day (15% AI error rate). Reviews take 3 minutes and catch 50% of errors seen. Top 20% risk holds 45% of errors. Compare errors caught per reviewer-hour for in-the-loop vs. on-the-loop.

> **Answer:** Total AI errors `= 300/day`. In-the-loop reviews 2,000 cases (`100 h/day`) and catches `150` errors (`1.50 errors/h`). On-the-loop reviews 400 cases (`20 h/day`) holding `135` errors and catches `67.5` errors (`3.375 errors/h`, 2.25x higher efficiency).

**Q4.** An accuracy SLO is 80% while true accuracy is 83%. How does increasing sample window `n` from 400 to 1,600 affect the false-alarm probability?

> **Answer:** At `n = 400`, `SE = sqrt(0.83*0.17/400) = 0.01878`, `z = -0.03/0.01878 = -1.60`, `P = 5.51%`. Quadrupling `n` to `1,600` halves `SE` to `0.00939`, doubles `|z|` to `-3.19`, and cuts false alarms to `0.07%`.

**Q5.** A "Show" UI gives net utility `12 - 0.25*24 = 6.0`, "Hide" gives `-1.5`, and "Guard" gives `11 - 0.08*24 - c = 9.08 - c`. For what range of cost `c` does Guard win?

> **Answer:** Guard beats Show whenever `9.08 - c > 6.0`, meaning `c < 3.08` (and it already beats Hide whenever `c < 10.58`).

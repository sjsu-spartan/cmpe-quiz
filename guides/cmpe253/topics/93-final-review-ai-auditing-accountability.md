# Final Review Ch 3: AI Auditing & Accountability

## Overview

This chapter covers the final-exam formulas, thresholds, and worked procedures for AI Auditing and Accountability from the CMPE 253 Final Study Guide (Chapter 3, Mock Final Q13 to Q18) and Homework 3 Part A (Q1 to Q4). It brings together risk registers (`L x I`), Population Stability Index (PSI) as symmetric KL divergence, disparate-impact significance tests and audit sample sizing, classical versus robust z-scores, heavy-tailed MTTD reporting, CUSUM versus EWMA sequential charts, Continuous Audit Score (CAS) with the floor rule, RACI Accountability Score (RAS), Documentation Debt Index (DDI), and Escalation Priority Score (EPS).

## Key Concepts

- **Risk register (`L x I`, deck bands).** Likelihood and Impact each range 1 to 5. Bands: `1 to 7` Low, `8 to 14` Medium, `15 to 25` High (blocks deployment). Controls can cut likelihood, impact, or both; lowering likelihood alone on a `5 x 5 = 25` risk leaves `2 x 5 = 10` (still Medium), so impact controls are also needed to cap harm.
- **Population Stability Index (PSI) and KL divergence.**
  - `PSI = sum_i (a_i - e_i) * ln(a_i / e_i) = KL(a || e) + KL(e || a)`.
  - Every term is `>= 0` (signs of `a_i - e_i` and `ln(a_i / e_i)` always match, so bins never cancel). Floor empty bins at small `epsilon`.
  - Deck bands: `< 0.10` no significant shift, `0.10 to 0.25` moderate shift, `> 0.25` major shift. For a normal mean shift of `delta` standard deviations, `PSI approx delta^2`, so `PSI = 0.25` corresponds to `delta approx 0.5 SD`.
- **Disparate Impact, two-proportion z-test, and sample sizing.**
  - Pooled proportion `p_hat = (x_1 + x_2) / (n_1 + n_2)`, `SE = sqrt(p_hat * (1 - p_hat) * (1/n_1 + 1/n_2))`, `z = (p_1 - p_2) / SE`. Report BOTH the DI ratio and statistical significance because they can disagree at small or huge sample sizes.
  - Audit sample size: `n = z^2 * p * (1 - p) / m^2` (round UP to a whole sample), then apply finite-population correction `n' = n / (1 + (n - 1) / N)`.
  - Rule of three: If 0 errors appear in `n` independent samples, the approximate 95% upper bound on true error rate is `3 / n`.
- **Classical vs. robust z-scores and heavy-tailed MTTD.**
  - Classical z-score (deck uses population `sigma`): `z = (x - mu) / sigma`. Alert at `|z| > 3` (two-sided: catches both spikes like scraping and drops like outages).
  - Robust z-score: `z_rob = (x - median) / (1.4826 * MAD)`. One past attack in the baseline inflates classical `sigma` dramatically and masks new attacks, whereas MAD resists outliers.
  - Heavy-tailed MTTD (`detect - start`) and MTTR (`resolve - detect`): report median (typical performance) and p90 (tail risk), not just the mean. Linear interpolation for p90 uses index `0.9 * (n - 1)`.
- **CUSUM vs. EWMA for slow creep.**
  - One-sided CUSUM: `C_t = max(0, C_{t-1} + x_t - target - k)`; alarm when `C_t > h` (typical `k approx 0.5 * sigma`, `h approx 4 to 5 * sigma`). Accumulates small daily shifts that single-day `|z| > 3` misses.
  - EWMA: `z_t = lambda * x_t + (1 - lambda) * z_{t-1}` with `z_0 = mu_0` and `UCL = mu_0 + L * sigma * sqrt(lambda / (2 - lambda))`. Smaller `lambda` gives longer memory for slow drift.
- **Continuous Audit Score (CAS), RAS, DDI, and EPS (deck definitions).**
  - `CAS = 0.30*P + 0.25*F + 0.25*D + 0.20*G`. Bands: `>= 85` audit-ready, `65 to 84` conditional, `< 65` not ready. **Floor rule:** any single dimension `< 50` forces Not Ready regardless of composite score.
  - `RAS = sum(w_i * c_i) * 100` where `c_i in {0, 0.5, 1}` (no owner = 0, owner only = 0.5, owner + documented workflow/ticket/template = 1). Bands: `>= 85` strong, `60 to 84` adequate, `< 60` weak.
  - `DDI = (sum missing field weights / sum all weights) * 100`. Bands: `< 10%` low, `10 to 30%` moderate, `> 30%` high (block).
  - `EPS = 100 * [0.35*min(PSI/0.25, 1) + 0.35*min(|z|/6, 1) + 0.15*(100 - RAS)/100 + 0.15*DDI/100]`. Tiers: `>= 70` P1, `40 to 69` P2 (24 h), `< 40` P3.

### ELI5

A single alarm cannot catch every kind of trouble. PSI watches whether the shape of incoming data is sliding sideways, a z-score shouts when today's traffic spikes or crashes, and CUSUM or EWMA acts like a leaky bucket that fills up when errors creep upward by a tiny amount every day. On the governance side, CAS grades the model across four pillars with a strict minimum passing grade of 50 so a great score in one area cannot hide a failing grade in fairness or drift.

## Worked Examples

**Example 1: Robust z-score vs. classical z-score (Mock Final Q15).**
Baseline volumes `[40, 44, 38, 46, 42, 36, 48, 150]` (day 8 was an attack); today `x = 85`.
- Classical: `mu = 444/8 = 55.5`, population `sigma = 35.913`, `z = (85 - 55.5) / 35.913 = 0.82` (missed!).
- Robust: sorted baseline `[36, 38, 40, 42, 44, 46, 48, 150]`, `median = 43.0`. Absolute deviations sorted: `[1, 1, 3, 3, 5, 5, 7, 107]`, so `MAD = (3 + 5)/2 = 4.0`. Robust `sigma = 1.4826 * 4.0 = 5.9304`, `z_rob = (85 - 43) / 5.9304 = 7.08` (ALERT!).

**Example 2: CUSUM vs. EWMA (Mock Final Q16).**
Daily FP% over days 1 to 7: `2.0, 2.2, 2.5, 2.9, 3.2, 3.6, 4.0`; `target = 2.0`, `sigma = 0.5`.
- CUSUM (`k = 0.5, h = 3.0`): increments `x_t - 2.5` are `-0.5, -0.3, 0, +0.4, +0.7, +1.1, +1.5`; `C_t = 0, 0, 0, 0.4, 1.1, 2.2, 3.7` -> alarms on **day 7**.
- EWMA (`lambda = 0.25, L = 3`): `UCL = 2.0 + 3*0.5*sqrt(0.25/1.75) = 2.5669`. Series `z_t = 2.000, 2.050, 2.1625, 2.3469, 2.5602, 2.8201, 3.1151` -> alarms on **day 6** (one day earlier).

**Example 3: CAS floor rule and EPS (Mock Final Q17 & Q18).**
- Model M2 has `(P=92, F=45, D=88, G=85)` -> `CAS = 77.85` (higher than M1's `74.70`), yet M2 is **blocked** because `F = 45 < 50`.
- For `PSI = 0.18`, `z = 4.5`, `RAS = 62.5`, `DDI = 8/24 = 33.33%`: `EPS = 100 * (0.35*0.72 + 0.35*0.75 + 0.15*0.375 + 0.15*0.3333) = 100 * (0.2520 + 0.2625 + 0.05625 + 0.0500) = 62.08` -> **P2 (24 h)**.

**Example 4: HW3 Q1(c) & Q2(c) verification note.**
- In HW3 Q1(c), `SR_ref = 180/450 = 0.4000`, `SR_prot = 75/250 = 0.3000`, `DI = 0.75`. To pass `DI >= 0.80`, we need `SR_prot >= 0.3200`, which is `0.3200 * 250 = 80` approvals exactly (5 more than 75, giving `DI = 0.8000`; the HW3 slide wrote 81 due to strict rounding while also saying "5 more").
- In HW3 Q2(c), Wednesday's volume `352` with `mu = 300, sigma = sqrt(150) = 12.2474` has exact `z = +4.2458` (matching the slide's table, whereas the slide banner had a `+4.29` typo).

## Practice Questions

**Q1.** Why can PSI never be negative, and how does it relate to Kullback-Leibler divergence?

> **Answer:** `PSI = sum_i (a_i - e_i) * ln(a_i / e_i) = KL(a || e) + KL(e || a)`. Whenever `a_i > e_i`, both `(a_i - e_i)` and `ln(a_i / e_i)` are positive; whenever `a_i < e_i`, both are negative, so every bin's product is `>= 0`. Thus opposing shifts in different bins never cancel out.

**Q2.** Why did the classical z-score miss today's query volume of 85 in Mock Final Q15 while the robust z-score fired at `7.08`?

> **Answer:** Day 8 in the baseline had an earlier attack of 150 queries, which inflated the classical population standard deviation to `35.91` and pushed the classical z-score down to `0.82`. The median (`43`) and MAD (`4.0`, robust `sigma = 5.93`) ignore that single extreme outlier.

**Q3.** An auditor expects an 8% error rate and wants a `+-2.5%` margin of error at 95% confidence (`z = 1.96`) from a finite population of `N = 4,000`. Compute `n` and the finite-corrected `n'`.

> **Answer:** `n = 1.96^2 * 0.08 * 0.92 / 0.025^2 = 452.39`, rounded up to `453`. Applying finite-population correction: `n' = 453 / (1 + 452 / 4000) = 407.01` (407, or 408 if rounding strictly up).

**Q4.** Explain the operational role of each detector in a three-detector continuous audit monitor (PSI, volume z-score, and FP-rate CUSUM).

> **Answer:** PSI detects distributional drift in inputs or scores across histogram bins (blind to total volume); two-sided z-scores detect single-day volume spikes (scraping/extraction) or sudden drops (outages) with no memory; CUSUM accumulates small sustained error-rate creeps day over day and alarms days earlier than a single-day `|z| > 3` rule.

**Q5.** Model A has `CAS = 74.7` with all four pillars `>= 60`. Model B has `CAS = 77.85` with Fairness `= 45`. Which model may be deployed under the deck's CAS rules?

> **Answer:** Only Model A (under conditional deployment with active monitoring). Model B violates the mandatory floor of 50 on Fairness (`45 < 50`), which overrides its higher composite score and blocks deployment as Not Ready.

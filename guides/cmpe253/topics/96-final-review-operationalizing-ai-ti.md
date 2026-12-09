# Final Review Ch 6: Operationalizing AI Threat Intelligence

## Overview

This chapter covers the final-exam formulas, thresholds, and worked procedures for Operationalizing AI Threat Intelligence from the CMPE 253 Final Study Guide (Chapter 6, Mock Final Q31 to Q36). It covers signal-to-incident funnels, priority scoring with a recency floor, SLA critical-path buffers and triage severity grids, minimum-cost containment and break-even inequalities, operational KPI dashboards (sample standard deviation, TTC/TTD ratio, override rate, evidence coverage), TEVV composite gates, Finding Severity Score (FSS) and residual-risk blocking, Production Model Readiness Index (PMRI), and ATLAS-Weighted Threat Coverage Score (AWTCS) with investment headroom.

## Key Concepts

- **Signal funnel and priority scoring (deck definitions).**
  - Funnel: `incidents = signals * prod(pass_rates)`. Express conversion also as "1 in `(signals / incidents)` signals".
  - `Priority = Reliability * Relevance * Recency`, where `Recency = max(0.5, 1 - 0.05 * age_days)`.
  - **Exam trap:** Because recency has a `0.5` floor (reached at 10 days), ageing can at most halve a signal's raw score and can never overturn a 2x raw gap.
- **SLA critical path and triage severity.**
  - `Buffer = SLA - sum(role_latencies)`. Fixed owner sign-off time consumes a much larger fraction of a low-severity SLA than a high-severity SLA.
  - `Severity = Impact * Likelihood` (1 to 5 each). Deck bands: `1 to 6` monitor (12 of 25 cells, 48%), `7 to 14` review (7 cells, 28%), `15 to 25` escalate + sign-off (6 cells, 24%). Note that Impact 5 x Likelihood 2 = 10 falls in "review", so safety-critical deployments may add an impact-only escalation rule.
- **Containment economics and break-evens.**
  - `Total cost = downtime_cost + residual_risk_cost`. Select the cheapest safe containment. Solve break-even duration `h` or continuation probability `p` as strict inequalities against the runner-up option.
- **KPI dashboard and evidence coverage.**
  - **Exam trap:** Sample standard deviation `s` divides by `n - 1` (unlike Chapter 3's population `sigma`).
  - `TTC / TTD` ratio diagnoses whether detection or containment dominates incident time.
  - `Override rate = overrides / triaged_alerts`.
  - `Evidence coverage = complete_bundles / confirmed_incidents`. Whole bundles are required, so always round `0.95 * confirmed` UP (`ceil`).
- **TEVV composite, Finding Severity Score (FSS), and residual risk (deck definitions).**
  - `TEVV = mean(Testing, Evaluation, Verification, Validation)` on a 0 to 100 scale. Gate: `>= 80` go, `60 to 79` conditional, `< 60` no-go. Any pillar `< 70` triggers mandatory remediation.
  - `FSS = Impact * Exploitability * Blast_radius` (blast radius 1.0 to 2.0). Rank findings by FSS, not impact alone.
  - `Residual risk = FSS * (1 - efficacy)`. Release blocks if `residual > 7.0`. Minimum required efficacy: `e_needed >= max(0, 1 - 7.0 / FSS)`.
- **PMRI release gate and AWTCS headroom (deck definitions).**
  - `RiskNorm = (residual / 50) * 100`, `Safety = 100 - RiskNorm`.
  - `PMRI = 0.40 * TEVV + 0.35 * (100 - RiskNorm) + 0.25 * KPI`. Gates: `>= 80` commercial, `>= 90` government.
  - `AWTCS = sum(c_i * p_i * s_i) / sum(p_i * s_i)`.
  - Category investment headroom: `headroom_i = (1 - c_i) * p_i * s_i / sum(p_i * s_i)`. Invest first in the category with the largest headroom.

### ELI5

Running an AI security program in production is an operations problem as much as a machine-learning problem. Thousands of noisy alerts funnel down to a couple dozen real incidents; you rank them with a recency factor that never drops below half, pick the containment lever with the lowest combined downtime and residual risk, track how fast you detect versus contain, and only green-light a release when testing (TEVV), red-team residual risk (`<= 7.0`), and operational health clear the PMRI gate.

## Worked Examples

**Example 1: Signal funnel and recency crossover (Mock Final Q31).**
`15,000` signals/mo -> `2.4%` alerts (`360`) -> `30%` triaged (`108`) -> `20%` confirmed (`21.6` incidents, or 1 in `694.4` signals).
Priorities: Internal (`4*5*max(0.5, 1-0.30) = 20*0.70 = 14.0`), ISAC (`3*5*1.0 = 15.0`), Vendor (`5*3*max(0.5, 0.40) = 15*0.50 = 7.5`), Anon (`2*2*0.95 = 3.8`). Internal falls below fresh ISAC when `20*(1 - 0.05*d) < 15`, i.e., `d > 5` days.

**Example 2: Containment cost and break-evens (Mock Final Q33).**
- Full rollback: `1.5 * $24,000 + $800 = $36,800`.
- Feature flag: `$6,000 + $2,500 = $8,500` (cheapest).
- Rate-limit: `$600 + 0.6 * $50,000 = $30,600`.
Break-evens vs. feature flag (`$8,500`): Rollback wins iff `24,000*h + 800 < 8,500 -> h < 0.3208 h = 19.25 min`. Rate-limit wins iff `600 + 50,000*p < 8,500 -> p < 0.158` (15.8%).

**Example 3: TEVV, FSS, PMRI, and AWTCS (Mock Final Q35 & Q36).**
- TEVV pillars: `18/20 = 90`, `41/50 = 82`, `17/20 = 85`, `14/20 = 70` -> composite `327/4 = 81.75` (Go; weakest is Validation at 70, right on the remediation line).
- FSS: `F1 = 4*3*1.5 = 18.0` (needs `e >= 61.1%`), `F2 = 5*4*1.6 = 32.0` (needs `e >= 78.1%`), `F3 = 3*2*1.0 = 6.0` (needs `0%`). At 85% efficacy, F2 residual `= 32.0 * 0.15 = 4.8 <= 7.0` (proceed).
- PMRI (`KPI = 78`): `RiskNorm = 4.8/50*100 = 9.6`, `Safety = 90.4`, `PMRI = 0.40*81.75 + 0.35*90.4 + 0.25*78 = 32.70 + 31.64 + 19.50 = 83.84` (clears commercial 80, fails government 90). Reaching 90 via TEVV alone needs `(90 - 31.64 - 19.50)/0.40 = 97.15` (unrealistic alone).
- AWTCS (`sum(p*s) = 20+9+10+16+20 = 75`, `sum(c*p*s) = 14+4.5+4+9.6+4 = 36.1`): `AWTCS = 36.1/75 = 0.4813`. Supply chain headroom `= (1 - 0.2)*20/75 = 0.2133` (largest). Raising supply-chain coverage from `0.2` to `0.6` adds `0.4*20 = 8.0` to the numerator: `44.1/75 = 0.5880`.

## Practice Questions

**Q1.** Why can ageing under `Recency = max(0.5, 1 - 0.05 * days)` never cause a signal with raw score 30 to rank below a fresh signal with raw score 14?

> **Answer:** Recency bottoms out at `0.5` after 10 days, so the older signal's priority can never drop below `30 * 0.5 = 15.0`, which stays strictly above the fresh signal's maximum possible priority of `14 * 1.0 = 14.0`.

**Q2.** Five incidents have TTD `[10, 14, 18, 22, 36]` min and TTC `[28, 40, 50, 62, 45]` min. Compute mean, median, and sample standard deviation `s` of each, plus `mean TTC / mean TTD`.

> **Answer:** TTD: mean `20.0`, median `18`, `s = sqrt((100+36+4+4+256)/4) = 10.0` min. TTC: mean `45.0`, median `45`, `s = sqrt((289+25+25+289+0)/4) = sqrt(157) = 12.53` min. Ratio `45 / 20 = 2.25x`. Containment is slower and has larger absolute spread (`12.53` vs. `10.0`).

**Q3.** Nineteen of 21 confirmed incidents have complete evidence bundles. What is current coverage, and how many complete bundles are needed to hit the 95% target?

> **Answer:** Current coverage is `19 / 21 = 90.48%`. Reaching 95% requires `ceil(0.95 * 21) = ceil(19.95) = 20` complete bundles, yielding `20 / 21 = 95.24%`.

**Q4.** A red-team finding has Impact 5, Exploitability 4, and Blast radius 1.6. Compute FSS, minimum efficacy to clear the `<= 7.0` residual gate, and residual risk at 85% efficacy.

> **Answer:** `FSS = 5 * 4 * 1.6 = 32.0`. Minimum efficacy `= 1 - 7.0 / 32.0 = 78.125%`. At 85% efficacy, residual risk `= 32.0 * (1 - 0.85) = 4.8 <= 7.0`, so the finding does not block release.

**Q5.** Given `Safety = 90.4`, `KPI = 78`, and `TEVV = 81.75`, why is trying to meet the government PMRI gate of 90 by improving TEVV alone impractical?

> **Answer:** Holding Safety and KPI fixed requires `TEVV = (90 - 0.35*90.4 - 0.25*78) / 0.40 = 97.15`, which is nearly perfect across all four TEVV pillars. Meeting the government gate practically requires joint improvements across TEVV, KPI health, and residual-risk reduction.

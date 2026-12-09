# Final Review Ch 1: Algorithmic Fairness

## Overview

This chapter consolidates the final-exam formulas, worked calculations, and exam traps for Algorithmic Fairness from the CMPE 253 Final Study Guide (Chapter 1, Mock Final Q1 to Q6) and Homework 3 Part C (Q9 to Q12). It covers per-group confusion-matrix rates, fairness gap definitions (Equal Opportunity, Equalized Odds, Demographic Parity, and Disparate Impact), Expected Calibration Error (ECE), Chouldechova's impossibility identity, Kamiran-Calders pre-processing reweighing, post-processing randomized thresholds, and the accuracy-fairness frontier.

## Key Concepts

- **Group rates from confusion matrices.** Compute every metric per group before comparing across groups:
  - True Positive Rate: `TPR = TP / (TP + FN)`
  - False Positive Rate: `FPR = FP / (FP + TN)`
  - Positive Predictive Value (precision): `PPV = TP / (TP + FP)`
  - Selection Rate: `SR = (TP + FP) / N`
  - Base Rate: `p = (TP + FN) / N`
- **Fairness gap definitions (deck definitions).**
  - **Equal Opportunity (EOpp):** `|TPR_A - TPR_B|`. Use when missed benefits (false negatives) dominate harm.
  - **Equalized Odds (EOdds):** `max(|TPR_A - TPR_B|, |FPR_A - FPR_B|)`. Always the larger of the two gaps, never their sum.
  - **Demographic Parity (DP) difference:** `|SR_A - SR_B|`.
  - **Disparate Impact (DI) ratio:** `SR_low / SR_high` (or `SR_prot / SR_ref`). Under the four-fifths rule, `DI < 0.80` flags adverse impact.
  - **Difference vs. ratio framing:** The same absolute gap (for example, 4 percentage points) fails the 80% rule at low base selection rates (12% vs. 8%, `DI = 0.6667`) but passes at high selection rates (70% vs. 66%, `DI = 0.9429`). Report both.
- **Expected Calibration Error (ECE).** `ECE = sum_b (n_b / N) * |observed_b - mean_score_b|`. A bin is over-confident when `mean_score > observed` and under-confident when `mean_score < observed`.
- **Chouldechova's identity and the impossibility theorem.** `FPR = [p / (1 - p)] * [(1 - PPV) / PPV] * TPR`. When base rates `p` differ across groups and the classifier is imperfect, calibrating within groups (equal PPV) and matching TPR mathematically forces unequal FPRs. Calibration within groups does not imply equal error rates.
- **Kamiran-Calders reweighing (pre-processing).** Cell weight `w(a, y) = P(A = a) * P(Y = y) / P(A = a, Y = y)`. Reweighing changes sample weights in the loss, never the labels. In the weighted dataset, total weight stays `N`, group sizes stay intact, every group's weighted base rate equals the global `P(Y = 1)`, and `Y` becomes statistically independent of `A`.
- **Randomized thresholds (post-processing).** When no single threshold hits target `TPR*` for group B, mix `tau_1` (higher `TPR_1`) with probability `q` and `tau_2` (lower `TPR_2`) with probability `1 - q`:
  - `q = (TPR* - TPR_2) / (TPR_1 - TPR_2)`
  - `FPR_mix = q * FPR_1 + (1 - q) * FPR_2`
  - **Ethical cost:** Two identical applicants near the cutoff can receive opposite outcomes by a coin flip, violating individual fairness and complicating contestability.
- **Fairness through unawareness fails (HW3 Q12).** Dropping a proxy variable (`x3`) only partially reduces gaps (DI improves from 0.500 to 0.574, EOdds from 0.249 to 0.189) because remaining features still correlate with group membership and historical labels carry bias. Group-specific constrained thresholds achieve the tightest EOdds (`0.0292`) at a modest accuracy cost (`0.7472` vs. `0.7558` max accuracy).

### ELI5

Think of fairness metrics as different cameras pointing at the same loan decision desk. Selection rate checks how many people walk out with a loan overall, equal opportunity checks whether qualified people from both groups get approved at the same rate, and calibration checks whether a 70% score actually means 70% repayment in both groups. When two groups start with different historical base rates, math prevents all three cameras from showing perfect symmetry at once unless the model makes zero mistakes.

## Worked Examples

**Example 1: Group metrics and passing DI while failing EOpp (Mock Final Q1).**
Group A (`TP = 150, FN = 50, FP = 40, TN = 260, N = 500`): `TPR_A = 150/200 = 0.750`, `FPR_A = 40/300 = 0.1333`, `PPV_A = 150/190 = 0.7895`, `SR_A = 190/500 = 0.380`.
Group B (`TP = 72, FN = 48, FP = 36, TN = 144, N = 300`): `TPR_B = 72/120 = 0.600`, `FPR_B = 36/180 = 0.200`, `PPV_B = 72/108 = 0.6667`, `SR_B = 108/300 = 0.360`.
Gaps: `EOpp = |0.750 - 0.600| = 0.150`, `FPR gap = |0.1333 - 0.200| = 0.0667`, `EOdds = max(0.150, 0.0667) = 0.150`, `DP diff = 0.020`, `DI = 0.360 / 0.380 = 0.9474` (passes `>= 0.80`). Despite passing DI, qualified B applicants are approved 15 percentage points less often because DP ignores true labels.

**Example 2: Chouldechova's identity (Mock Final Q3).**
Given `TPR = 0.75`, `PPV = 0.60`, `p_A = 0.40`, `p_B = 0.25`. Common factor `(1 - PPV)/PPV = 0.40/0.60 = 0.6667`.
- `FPR_A = (0.40/0.60) * 0.6667 * 0.75 = 0.3333`.
- `FPR_B = (0.25/0.75) * 0.6667 * 0.75 = 0.1667`.
- Ratio `FPR_A / FPR_B = 2.0`. To force `FPR_B = 0.3333` at `TPR_B = 0.75`, solve `0.3333 = (1/3) * [(1 - PPV_B)/PPV_B] * 0.75`, giving `(1 - PPV_B)/PPV_B = 4/3` and `PPV_B = 3/7 = 0.4286`. Equalizing FPR breaks predictive parity.

**Example 3: Kamiran-Calders reweighing (Mock Final Q4).**
Counts out of `N = 1,000`: `(A,1) = 300`, `(A,0) = 300`, `(B,1) = 100`, `(B,0) = 300`. Marginals: `P(A) = 0.60`, `P(B) = 0.40`, `P(Y=1) = 0.40`, `P(Y=0) = 0.60`. Raw base rates: A is `0.50`, B is `0.25`.
Weights: `w(A,1) = 0.6*0.4/0.3 = 0.80`, `w(A,0) = 0.6*0.6/0.3 = 1.20`, `w(B,1) = 0.4*0.4/0.1 = 1.60`, `w(B,0) = 0.4*0.6/0.3 = 0.80`.
Weighted counts: `240, 360, 160, 240` (sum `= 1,000`). Weighted base rates: A `= 240/600 = 0.40`, B `= 160/400 = 0.40 = P(Y=1)`.

**Example 4: HW3 Q9(b) verification note.**
In HW3 Q9, Group A has `SR_A = 0.5700` and Group B has `SR_B = 0.4500`, giving `DI = 0.4500 / 0.5700 = 0.7895`. Because `0.7895 < 0.80`, it strictly fails the four-fifths rule (the HW3 solution slide contained a reversed inequality typo stating `>= 0.80 PASSES`). Always check the numerical inequality directly.

## Practice Questions

**Q1.** Why is Equalized Odds defined as `max(|TPR gap|, |FPR gap|)` rather than the sum of the two gaps, and when would Equal Opportunity be preferred over Equalized Odds?

> **Answer:** Taking the maximum bounds the worst single error-rate disparity between groups on the same 0-to-1 scale as the individual rates, whereas summing could exceed 1 and conflate two different error types. Equal Opportunity (`|TPR gap|`) is preferred when false negatives (denying a qualified person a loan, job, or treatment) are the primary harm and false-positive disparities are secondary.

**Q2.** A risk model has 5 validation bins (`N = 800`): `(160, score 0.10, obs 0.15)`, `(240, 0.30, 0.22)`, `(200, 0.50, 0.48)`, `(120, 0.70, 0.80)`, `(80, 0.90, 0.85)`. Compute ECE and identify which bins are over-confident.

> **Answer:** Bin contributions are `0.20*0.05 = 0.0100`, `0.30*0.08 = 0.0240`, `0.25*0.02 = 0.0050`, `0.15*0.10 = 0.0150`, and `0.10*0.05 = 0.0050`. Total `ECE = 0.0590`. Bins where `score > obs` are over-confident: bins 2 (0.2 to 0.4), 3 (0.4 to 0.6), and 5 (0.8 to 1.0). Bins 1 and 4 are under-confident.

**Q3.** Under Chouldechova's identity, what are the only two mathematical conditions under which equal PPV, equal TPR, and equal FPR can all hold simultaneously across two groups?

> **Answer:** Either both groups have identical base rates (`p_A = p_B`), or the classifier is perfect (`TPR = 1`, `FPR = 0`, `PPV = 1` in both groups). Whenever base rates differ and errors exist, enforcing equal PPV and equal TPR forces different FPRs.

**Q4.** How does Kamiran-Calders reweighing eliminate group-label dependence without modifying any ground-truth labels?

> **Answer:** It multiplies each training instance in cell `(a, y)` by `w(a, y) = P(A=a) * P(Y=y) / P(A=a, Y=y)`. Every label `y` remains untouched, total sample weight stays `N`, and each group's weighted positive rate becomes `P(Y=1)`, making `Y` independent of `A` in the weighted empirical distribution used to train the classifier.

**Q5.** Group B has two candidate thresholds: `tau = 0.40` (`TPR = 0.84, FPR = 0.30`) and `tau = 0.45` (`TPR = 0.76, FPR = 0.22`). What mixing probability `q` matches Group A's `TPR = 0.80`, and what is the main governance concern?

> **Answer:** `q = (0.80 - 0.76) / (0.84 - 0.76) = 0.04 / 0.08 = 0.50`, giving `FPR_mix = 0.50*0.30 + 0.50*0.22 = 0.26`. The governance concern is that two identical applicants near the threshold can receive different decisions purely from randomization, violating individual consistency and requiring explicit documentation.

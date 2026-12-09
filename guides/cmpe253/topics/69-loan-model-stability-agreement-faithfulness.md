# Stability, Method Agreement, and Deletion Faithfulness on the Loan Model

## Overview

Topic 22 defines two checks on an explanation: stability across seeds (top-k Jaccard) and faithfulness by deletion (area under the deletion curve compared with a random order). Those definitions come from the original Week 10 deck. The companion deck (slides 16 to 20) applies the same ideas to the four-feature loan model at applicant x0, and adds three things that topic 22 does not cover: how stability depends on the sample count, how near-ties decide the top-1 answer, and whether two explainers agree on the ranking. Slide 29 adds two published case studies on explanations that look reasonable and mislead.

This topic uses the loan model from topic 68 and the exact SHAP values from topic 70. Numbers below were recomputed with the deck's code. The deck's printed values reproduce except where noted.

## Key Concepts

- **Top-1 stability.** With k = 1, the Jaccard similarity of two top-1 sets is 1 when the seeds pick the same feature and 0 otherwise. The mean over all seed pairs is the agreement rate. Thirty seeds give 435 pairs.
- **Sample count drives seed agreement.** The coefficient noise falls about as 1 / sqrt(n). Recomputed standard deviations of the DTI coefficient across 30 seeds are 0.0131 at n = 25, 0.0090 at n = 50, 0.0044 at n = 200, 0.0025 at n = 1,000, and 0.0009 at n = 5,000. Multiplied by sqrt(n), the values are 0.064 to 0.066 at n = 25, 50, 200, and 5,000, and 0.079 at n = 1,000, where the printed sd has only two significant figures.
- **Near-ties.** The top-1 answer is decided by the gap between the two largest coefficients relative to their seed-to-seed spread. At n = 1,000 the mean DTI coefficient over 30 seeds is 0.168 and the mean Delinquencies coefficient is 0.173, a gap of about 0.005. The per-seed standard deviation is about 0.0025 for each. The gap is about two standard deviations, so the top feature is not settled. The deck writes 0.170 versus 0.172 on slide 17, which is close to but not equal to the seed-0 output of 0.170 versus 0.174 printed on slide 5. A near-tie should be reported as a tie.
- **Method agreement.** Rank correlation (Spearman rho, Kendall tau) compares full rankings. Top-k overlap (Jaccard) compares the sets that a notice would cite. The deck's point (slide 20) is that rho can be high while the top feature differs. Under the deck's own rule, the top-k set is the quantity to report.
- **Scale caveat for LIME against SHAP.** LIME coefficients are per 1 SD of each feature (topic 68). Exact SHAP values are contributions to the output change from the baseline, in probability units. The two are not on the same scale, so rank agreement between them compares different quantities. The comparison is useful only when both are reported on a stated scale.
- **Deletion test.** Start from the full instance and set features to the background mean one at a time, in a chosen order. Area under the curve (AUC) uses the trapezoid rule over the five points. Lower AUC means the output drops faster, so the order is more faithful. Topic 22 defines faithfulness as (AUC_random - AUC_order) / AUC_random * 100 with the bands 20 or above (faithful), 10 to 19 (weakly faithful), and below 10 (not faithful).
- **Three orders.** The deck's test uses three orders on the same 150 denied applicants: SHAP order (features sorted by signed SHAP, most positive first), a random order (one fresh permutation per applicant), and the reverse of the SHAP order. The reverse order is a useful control, since a faithful ranking should be the fastest and the reverse the slowest.
- **Random curve noise.** A single random permutation per applicant gives a noisy reference. Topic 22 (Q5) covers averaging over permutations.
- **Discrepancy in the deck's faithfulness value.** The deck's printed table (slide 18) gives AUC_random = 2.341. Slide 19 then uses AUC_random = 2.433 to report 25.2 percent. With the printed 2.341, faithfulness is 22.3 percent. The 2.433 value does not appear in the lab output. Averaging the random order over 200 permutations per applicant gives AUC_random = 2.382 and faithfulness 23.6 percent. All three values fall in the faithful band, but only the averaged version is supported by the deck's own procedure. The supported range for this test is 22 to 24 percent.
- **Case study: shortcut learning (husky versus wolf, Ribeiro, Singh, and Guestrin, KDD 2016).** A classifier separated wolves from huskies mainly by snow in the background. LIME super-pixels highlighted the snow, which exposed the shortcut before deployment. The lesson is that an explanation can reveal a shortcut when the explainer is run on the model under audit.
- **Case study: scaffolded attacks (Slack, Hilgard, Jia, Singh, and Lakkaraju, AIES 2020).** The deck describes a scaffolded model that detects the off-manifold perturbations LIME and SHAP create. On real inputs it uses a sensitive feature. On perturbed inputs it uses an innocuous one, so the explanations name the innocuous feature. The lesson is that explanations are not an audit of a model the reviewer does not control, and the perturbation distribution is part of the attack surface. Check the venue and page details against the paper before citing [VERIFY].
- **Pitfall: the deletion test depends on the replacement value.** The deck uses the background mean. Mean replacement creates points that may be off-manifold when features are correlated (DTI and Util have correlation 0.83 in this background). Topic 70 covers the baseline issue.

### ELI5

Ask the explainer the same question twice with different random seeds. If the answers match, the explanation is stable. Then remove the features it ranked first and see whether the score drops faster than when removing features at random. Stability and faithfulness can fail separately, and a close call between two features is a tie, not a ranking.

## Worked Examples

**Stability by sample count (recomputed, 30 seeds per row).**

| n | J (top-1 agreement) | sd(DTI) | sd(Delinq) |
|---|---|---|---|
| 25 | 0.520 | 0.0131 | 0.0138 |
| 50 | 0.540 | 0.0090 | 0.0077 |
| 200 | 0.713 | 0.0044 | 0.0041 |
| 1,000 | 0.933 | 0.0025 | 0.0022 |
| 5,000 | 1.000 | 0.0009 | 0.0009 |

The value at n = 25 is 226 agreeing pairs out of 435 (226 / 435 = 0.520). The deck states 52 percent (slide 17). The n = 50 row matches the lab output on slide 16. At n = 1,000 the recomputed sd is 0.0025, which the deck prints as 0.003.

**Near-tie decision.** Take the n = 1,000 means above: DTI 0.168 and Delinquencies 0.173. The gap is 0.005. If the two per-seed standard deviations are each about 0.0025 and the seeds are independent, the spread of the difference is about sqrt(2) * 0.0025 = 0.0035. The two coefficients are fit on the same sample within each seed and are correlated, so this is a rough guide. The gap is about 1.4 of those units, so a seed can still flip the ranking often. That is consistent with the 29 of 30 Delinquencies results at omega = 1.5 and the 20 of 30 DTI results at omega = 0.3 in topic 68. The report should show both coefficients and call the top-1 claim a tie.

**Deletion AUC (recomputed, 150 denied applicants).**

- SHAP order: AUC = 1.820
- Random order (one permutation per applicant): AUC = 2.341
- Reverse SHAP order: AUC = 2.927

Faithfulness using the printed random AUC: (2.341 - 1.820) / 2.341 = 0.521 / 2.341 = 22.3 percent.

Faithfulness using the deck's 2.433: (2.433 - 1.820) / 2.433 = 25.2 percent. This is the value on slide 19, and it does not match the printed table.

Faithfulness using the random order averaged over 200 permutations per applicant (AUC = 2.382): (2.382 - 1.820) / 2.382 = 23.6 percent.

The ordering SHAP < random < reverse holds in every variant, so the ranking is faithful in direction. The magnitude is the part that depends on the reference curve.

**Rank agreement on the four model features (recomputed, seed 0, absolute values).** LIME ranks: Delinquencies 1, DTI 2, Income 3, Util 4. SHAP ranks: Delinquencies 1, DTI 2, Util 3, Income 4. The disagreements are the Util and Income swap. Sum of squared rank differences is 2.

Spearman rho = 1 - 6 * 2 / (4 * (16 - 1)) = 1 - 12 / 60 = 0.80.

Kendall tau: 6 pairs, 1 discordant (Util and Income), so tau = (5 - 1) / 6 = 0.67.

The deck's slide 20 table reports rho = 0.80 and tau = 0.60 on five features. Its arithmetic is correct for the table as printed, but the table includes "Tenure", which is not one of the four features in the loan model. Treat the slide 20 table as an illustration of the calculation, not as a result on this model.

## Practice Questions

**Q1.** Using the deletion AUCs above, compute the faithfulness of the SHAP order against the averaged random order. Then say which band topic 22 assigns and whether the deck's 25.2 percent changes that band.

> **Answer:** (2.382 - 1.820) / 2.382 = 0.562 / 2.382 = 23.6 percent. Under topic 22's bands this is faithful (20 or above). The deck's 25.2 percent is in the same band, so the band does not change. The number itself should be reported as 23.6 percent, or as 22.3 percent using the printed random curve, because 25.2 percent does not follow from the printed table.

**Q2.** At n = 200 the top-1 agreement is 0.713 and sd(DTI) is 0.0044. Estimate the sample count needed to bring the coefficient sd down to 0.0022. Say whether the agreement rate would reach 0.9.

> **Answer:** The sd falls as 1 / sqrt(n). Halving the sd needs four times the samples, so 4 * 200 = 800 gives about 0.0022. The recomputed agreement is 0.713 at n = 200 and 0.933 at n = 1,000, so interpolation suggests the 0.9 level is reached somewhere around 800 to 1,000 samples in this run. The agreement rate is estimated from 30 seeds, and this topic does not quantify its uncertainty, so the crossing point should be checked with more seeds before it is cited.

**Q3.** Two seeds report DTI at 0.1712 and Delinquencies at 0.1698 at n = 1,000. Explain why a report should not say DTI is the top driver, and write the sentence the report should use.

> **Answer:** The gap is 0.0014, far smaller than the seed-to-seed sd of about 0.0025 for each coefficient. A single seed pair cannot settle the ranking. The report should say that DTI and Delinquencies are tied as the top local contributors at this sample count, with the 30-seed mean and spread reported for both coefficients.

**Q4.** Explain the purpose of the reverse-order curve in the deletion test. What result would make you doubt the faithfulness claim even if the SHAP order beat the random order?

> **Answer:** The reverse order ranks the features in the opposite direction from the attribution. If the attribution ranking is informative, the reverse curve should decay slowest. If the reverse order is close to the random order, the attribution carries little information about which features move the output. A small gap between the SHAP and reverse curves would also weaken the claim, even if SHAP beats random.

**Q5.** Propose a reporting protocol for a LIME or SHAP explanation of a single denial that must be defended to a reviewer. Include the stability test, the agreement check, and the deletion test, and state what result would change the wording of the reason.

> **Answer:** Report the sample count, seed count, and the top-1 agreement across seeds, with the coefficient spread. Report the top-k set agreement between LIME and exact SHAP on the same scale stated in the report. Run the deletion test with SHAP, random (averaged over several permutations), and reverse orders, and report the faithfulness with its band. If the top-1 agreement is below the threshold set in advance, or the top two features are within the seed spread, the reason must say the top two are tied. If the reverse order decays as fast as the SHAP order, the reason should not be cited as a ranking.

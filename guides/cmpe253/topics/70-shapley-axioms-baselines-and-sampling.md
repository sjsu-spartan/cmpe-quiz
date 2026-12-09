# Shapley Axioms, Baseline Choice, and Sampled SHAP

## Overview

Topic 21 computes exact Shapley values for a three-feature game and checks local accuracy. The companion deck (slides 8 to 14) extends that in four directions. It states the four Shapley axioms and checks them on a small interaction game (slides 9 and 10). It gives the closed form for a linear model (slide 8). It runs exact SHAP on the four-feature loan model with a background dataset, so the value function is interventional (slide 11). It shows that the reference set changes the answer (slide 14). It then shows that a sampled permutation estimator converges at about 1 / sqrt(M) (slides 12 and 13).

The main point, which the deck states on slide 14, is that the baseline defines the question. A Shapley value is an average over coalitions, and the coalition value depends on what absent features are replaced with. That choice must be reported with the attribution.

## Key Concepts

- **Four axioms (deck slide 10, standard Shapley 1953 definitions).**
  - Efficiency: the values sum to v(N) - v(empty).
  - Symmetry: if two features add the same amount to every coalition that excludes them, they receive equal values.
  - Dummy: a feature that adds nothing to any coalition receives zero.
  - Additivity: for two games, the value of the sum game is the sum of the values.
  The Shapley value is the unique rule that satisfies all four.
- **Interaction game (slide 9).** f(x) = 3 x1 x2 + x3 at x = (1, 2, 4). Absent features are set to 0, so v(S) = f(x_S, 0). The coalition values are v(empty) = 0, v({1}) = 0, v({2}) = 0, v({3}) = 4, v({1,2}) = 6, v({1,3}) = 4, v({2,3}) = 4, v(N) = 10. The Shapley values are (3, 3, 4). The pure interaction 3 x1 x2 = 6 is split equally, because features 1 and 2 are symmetric in the game. Feature 3 is additive and gets its own term.
- **Linear closed form (slide 8).** For f(x) = beta0 + sum of beta_i x_i, the interventional Shapley value is phi_i = beta_i (x_i - E[x_i]). This holds for any feature distribution, including correlated features, because v(S) is linear in the features in S. Correlation matters for other value functions, such as conditional-expectation SHAP. The deck's E[x] values (0.33, 0.35, 0.6, 64) are illustrative inputs for its linear example. The sample means of this deck's background are 0.339 (DTI), 0.339 (Util), 0.571 (Delinquencies), and 63.9 (Income). The two sets are not the same.
- **Interventional value with a background (slide 11).** v(S) = average over background rows b of f(x_S, b_{not S}). Each coalition replaces the features outside S with values from real background rows. The deck's code uses the 2,000-row background from its setup (slide 3). The code calls the value function 64 times (4 features, 8 subsets per feature, 2 calls each), so it evaluates the model 128,000 times. There are only 16 distinct coalition values, so caching would cut this to 32,000 row evaluations.
- **Reference set (slide 14).** The deck compares three reference sets: all applicants, approved applicants only (rows with f < 0.5), and a single all-zero row. The base value and the attributions change with each set. The all-zero row includes Income = 0, which is outside the background support, so it is off-manifold.
- **Sampled SHAP (slides 12 and 13).** Each draw picks a random permutation of the features and a random background row. The features are switched from the background value to x one at a time, and each switch contributes a marginal change. The average over M draws estimates the interventional Shapley value. The deck's error is max over features of |sampled - exact|. The error falls about as 1 / sqrt(M), and the cost depends on M, not on the number of coalitions.
- **Scaling.** Exact enumeration needs 2^p coalition values. Enumerating all orderings needs p! orderings. Both grow fast. Slide 13 gives the counts for p = 4, 10, 20, and 30.
- **Pitfall: one run of M draws is one estimate.** A single seed can make a larger M look worse than a smaller one. Slide 12's table shows exactly this: the seed-0 error at M = 100 (0.042) is larger than at M = 10 (0.025). Averaging over seeds fixes the comparison (see worked example 4).
- **Pitfall: the baseline is part of the explanation.** A ranking can change when the background changes. The report must state the background, the value function, and the sample count.

### ELI5

A Shapley value is a fair share of the difference between a reference score and the score for this applicant. Fairness is defined by four rules. The reference is a choice: if you compare with a different group of people, you get a different split of the same difference. Sampling is a way to estimate the split when there are too many combinations to list, and the error shrinks with the number of samples.

## Worked Examples

**1. Axioms on the interaction game (slides 9 and 10).**

- Efficiency: 3 + 3 + 4 = 10 = v(N) - v(empty) = 10 - 0.
- Symmetry: features 1 and 2 add the same amount to every coalition that excludes them. Check S = empty: v({1}) - v(empty) = 0 and v({2}) - v(empty) = 0. For S = {3}: v({1,3}) - v({3}) = 0 and v({2,3}) - v({3}) = 0. Both features get 3.
- Dummy: adding a fourth feature with no effect gives every marginal contribution 0, so its value is 0.
- Additivity: 3 x1 x2 has values (3, 3, 0) and x3 has values (0, 0, 4). The sum is (3, 3, 4), which matches the direct computation.

The direct computation of feature 3 (slide 9) is (1/3)(4 - 0) + (1/6)(4 - 0) + (1/6)(4 - 0) + (1/3)(10 - 6) = 4/3 + 2/3 + 2/3 + 4/3 = 4.

**2. Linear closed form (slide 8).** The deck's linear example has f(x) - E[f] = 0.12 - 0.18 + 0.44 + 0.08 = 0.46. Each term is beta_i (x_i - E[x_i]):

- DTI: 0.80 * (0.48 - 0.33) = +0.120
- Income: -0.03 * (70 - 64) = -0.180
- Delinquencies: 1.10 * (1 - 0.6) = +0.440
- Util: 0.40 * (0.55 - 0.35) = +0.080

The sum is 0.460, which equals f(x) - E[f]. The check passes.

**3. Reference set on the loan model (recomputed, exact interventional SHAP).**

| Reference | DTI | Util | Delinq | Income | Base | Base + sum |
|---|---|---|---|---|---|---|
| All applicants (2,000 rows) | +0.131 | +0.066 | +0.133 | -0.017 | 0.419 | 0.732 |
| Approved only (1,312 rows) | +0.200 | +0.090 | +0.198 | -0.011 | 0.255 | 0.732 |
| All-zero row | +0.307 | +0.167 | +0.228 | -0.185 | 0.214 | 0.732 |

The base plus the attributions equals f(x0) = 0.732 in all three rows, so local accuracy holds. The order of the top two features flips between the first two rows: Delinquencies is first against all applicants (0.133 against 0.131), and DTI is first against approved applicants (0.200 against 0.198). The gap is about 0.002 in both cases, so the top-two order is a tie. Income is negative in every row. Slide 30 of the deck uses the first row for its notice, while its own practice note calls for the approved-applicant reference. Topic 72 covers that issue.

**4. Sampled SHAP convergence (recomputed, 20 seeds per row).** Errors are max over features of |sampled - exact| against the exact values for x0.

| M | Seed 0 (deck) | Mean over 20 seeds | SD over 20 seeds |
|---|---|---|---|
| 10 | 0.0245 | 0.064 | 0.039 |
| 100 | 0.0418 | 0.021 | 0.011 |
| 1,000 | 0.0068 | 0.0074 | 0.0042 |
| 10,000 | 0.0010 | 0.0023 | 0.0011 |

The seed-0 column reproduces the deck's printed values. Seed 0 is not representative: its M = 100 error is larger than its M = 10 error, while the 20-seed means fall at every step. The mean error falls from 0.064 to 0.0023 over a 1,000-fold increase in M, which is about a factor of 28. The 1 / sqrt(M) rate predicts a factor of 31.6.

**5. Cost of exact enumeration (slide 13).**

| p | Coalitions 2^p | Orderings p! |
|---|---|---|
| 4 | 16 | 24 |
| 10 | 1,024 | 3,628,800 |
| 20 | 1,048,576 | 2.43 x 10^18 |
| 30 | 1.07 x 10^9 | 2.65 x 10^32 |

Exact coalition enumeration is feasible at p = 10 and becomes impractical near p = 30. Sampling keeps the cost at M draws of p + 1 model calls each.

## Practice Questions

**Q1.** In the interaction game, change x3 from 4 to 2 and keep x1 = 1 and x2 = 2. Compute the coalition values and the Shapley values, and check efficiency.

> **Answer:** The game is f = 3 x1 x2 + x3 with x = (1, 2, 2). Coalition values: v(empty) = 0, v({1}) = 0, v({2}) = 0, v({3}) = 2, v({1,2}) = 6, v({1,3}) = 2, v({2,3}) = 2, v(N) = 8. Features 1 and 2 still give 3 each by the same argument as slide 9: the interaction 6 splits equally. Feature 3 is additive and gets 2. The values are (3, 3, 2), which sum to 8 = v(N) - v(empty). Efficiency holds.

**Q2.** In the linear example, suppose the mean DTI in the background is 0.30 instead of 0.33. Recompute the DTI attribution and the sum of all attributions. State whether efficiency still holds.

> **Answer:** The DTI attribution is 0.80 * (0.48 - 0.30) = 0.144, up from 0.120. The other three attributions are unchanged, because their means are unchanged. The sum is 0.144 - 0.180 + 0.440 + 0.080 = 0.484. The output difference f(x) - E[f] is now 0.484, because E[f] falls by 0.8 * 0.03 = 0.024 when the mean DTI falls. Efficiency still holds. The change in the background mean moves the base value, not the attribution rule.

**Q3.** A reviewer says the sampled SHAP error at M = 100 (0.042) is worse than at M = 10 (0.025), so sampling does not converge. Explain why this claim is not supported, and state the check that settles it.

> **Answer:** The comparison uses one seed for each M. Across 20 seeds the mean error is 0.064 at M = 10 and 0.021 at M = 100, so the expected error falls with M. A single run has high variance at small M, and the seed-0 pattern is one draw. The check is to report the mean and spread of the error over several seeds for each M, as in worked example 4.

**Q4.** The all-zero reference row gives Income an attribution of -0.185. Explain why this number is not a credible reason for an applicant, and state the test that would show the row is off-manifold.

> **Answer:** An all-zero row sets Income to 0 (in $k), which is outside the background support. The model's output at that point is not a value the population produces, so the attribution measures a move to an unrealistic point. The test is to compare the row with the background support (for example, the minimum and maximum per feature, or the distance to the nearest background row) and to report that the reference is outside it.

**Q5.** A team wants exact SHAP for a model with p = 25 features. Give the number of coalition values and orderings, and state why the team would use a sampled estimator instead.

> **Answer:** There are 2^25 = 33,554,432 coalition values and 25! ≈ 1.55 x 10^25 orderings. Exact enumeration over coalitions with a 2,000-row background needs about 33.5 million coalition values, each averaged over 2,000 rows, which is about 6.7 x 10^10 row evaluations. Each sampled draw makes p + 1 model calls on a single background row, so the cost is set by M and not by the number of coalitions. The team should report M, the number of seeds, and the error spread.

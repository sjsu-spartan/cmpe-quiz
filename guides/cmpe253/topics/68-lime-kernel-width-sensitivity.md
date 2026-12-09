# LIME Kernel Width and Sensitivity of the Explanation

## Overview

Topic 20 fits a LIME surrogate for one feature using five hand-picked neighbors. The companion deck (slides 4 to 7) runs the same idea on the four-feature loan model at applicant x0 = (DTI 0.48, Util 0.55, Delinquencies 1, Income $70k). The new element is the proximity kernel. Its width omega decides how far from x a sampled point can be and still carry weight. The deck varies omega, and its table (slide 7) implies that the top-ranked feature changes between omega = 0.75 and omega = 1.5. The recomputed sweep confirms this. Its audit rule (slide 7) is to report omega with every LIME explanation and to label the explanation unstable if the top feature or a sign flips across reasonable omega values.

This topic covers the kernel, the omega sweep, and the reporting rule. It assumes the LIME fit from topic 20 and the stability language from topic 22.

## Key Concepts

- **Standardized perturbations.** The deck draws z = x + s * sd, where s is a standard normal vector and sd is the per-feature standard deviation of the 2,000-row background. Coefficients are therefore per 1 SD of each feature. Background SDs in this deck are DTI 0.175, Util 0.203, Delinquencies 0.749, and Income 23.39 ($k).
- **Kernel.** The proximity weight is pi(z) = exp(-d^2 / omega^2), where d is the Euclidean norm of the standardized displacement s. The deck's default is omega = 0.75 * sqrt(p), which is 1.5 for p = 4 (slide 4). The deck calls this the LIME tabular default. Check it against the LIME package source before citing it as a library fact [VERIFY].
- **Half-weight radius.** For a kernel with width omega, pi(z) = 0.5 at d = omega * sqrt(ln 2). At omega = 1.5 that is d = 1.25. A standard normal draw in four dimensions has median norm near 1.84. At d = 1.84 the default kernel gives weight exp(-3.37 / 2.25) = 0.22. At omega = 0.75 the same draw gets weight about exp(-3.37 / 0.5625) = 0.002. The kernel width therefore sets how many of the 1,000 samples carry usable weight. In one recomputed draw (1,000 standard normal points, fixed seed), the effective sample size (sum of weights squared over sum of squared weights) is about 632 at omega = 1.5, 148 at omega = 0.75, and 10 at omega = 0.3.
- **Fit.** The surrogate is the weighted least-squares fit of f(z) on (1, s), with weights pi(z). The deck's code takes square roots of the weights and solves an ordinary least-squares problem. The reported R-squared is the weighted R-squared.
- **Effect of omega.** A narrow kernel concentrates weight on points close to x. Few points carry most of the weight, so the fit is noisy. A wide kernel gives almost equal weight to all sampled points. The fit then approximates a global linear trend, and the coefficients move toward the average slope of f over the region. The deck's table (slide 7) shows R-squared falling as omega grows, because a straight line fits a curved surface worse over a wider region.
- **Top-1 reading.** The deck ranks features by the absolute coefficient, excluding the intercept. A top-1 change between omega values is a change in the answer the explanation gives, even when the coefficients themselves move only a little.
- **Audit rule (deck slide 7).** Report omega with every LIME explanation. If the top feature or a sign flips across reasonable omega values, label the explanation unstable.
- **Pitfall: a single omega is a choice, not a fact.** The explanation is a function of omega, the sample count, and the seed. Topic 69 covers the sample count and seed.
- **Pitfall: the deck's version has no feature selection.** Standard LIME uses a sparsity step (K-Lasso in the original implementation) that the deck's one-feature and four-feature examples do not use [VERIFY against Ribeiro, Singh, and Guestrin, KDD 2016].

### ELI5

LIME asks, "how does the model behave near this applicant?" The kernel decides what "near" means. A small kernel listens only to the nearest copies of the applicant. A large kernel listens to almost everyone. If the answer changes with the size of "near," the answer was never a single fact about the applicant.

## Worked Examples

**Kernel values by hand (deck slide 4, recomputed).** For d = 1.0 the weight is exp(-1 / omega^2):

| omega | exp(-1 / omega^2) |
|---|---|
| 0.5 | exp(-4) = 0.0183 |
| 1.5 | exp(-0.4444) = 0.6412 |
| 5.0 | exp(-0.04) = 0.9608 |

A sampled point at distance 1.0 gets about 35 times more weight at omega = 1.5 than at omega = 0.5 (0.6412 / 0.0183 = 35.0). At omega = 0.5 the kernel nearly drops that point.

**Omega sweep (seed 0, 1,000 samples, recomputed with the deck's code).** The deck's table on slide 7 reports values for the same five widths. The deck's values for DTI and Delinquencies are shown for comparison.

| omega | DTI | Util | Delinq | Income | weighted R2 | Top-1 | Deck DTI / Delinq |
|---|---|---|---|---|---|---|---|
| 0.3 | +0.198 | +0.058 | +0.195 | -0.064 | 0.994 | DTI | +0.203 / +0.203 |
| 0.75 | +0.190 | +0.058 | +0.187 | -0.064 | 0.973 | DTI | +0.189 / +0.186 |
| 1.5 (default) | +0.170 | +0.054 | +0.174 | -0.061 | 0.950 | Delinq | +0.170 / +0.172 |
| 3.0 | +0.157 | +0.053 | +0.163 | -0.059 | 0.936 | Delinq | +0.158 / +0.164 |
| 6.0 | +0.152 | +0.052 | +0.158 | -0.058 | 0.932 | Delinq | +0.153 / +0.160 |

Reading the table: no sign changes across omega. The top-1 feature changes from DTI to Delinquencies between omega = 0.75 and omega = 1.5. The gap between the two coefficients is 0.007 or less at every omega. The deck's own rule therefore labels this explanation unstable, or at least reports DTI and Delinquencies as tied. The deck's values at omega = 0.3 differ from the recomputed values by about 0.005 for DTI and 0.008 for Delinquencies. The deck's source of those numbers is not given, so the recomputed column is the one to trust for this seed.

**Top-1 across seeds.** At omega = 1.5 and 1,000 samples, Delinquencies is the top feature in 29 of 30 seeds. At omega = 0.3 DTI is the top feature in 20 of 30 seeds. The top-1 answer depends on omega and on the seed together. Topic 69 covers the seed effect in detail.

**Per-unit reading.** The DTI coefficient at omega = 1.5 is +0.170 per SD. With SD 0.175, that is 0.170 / 0.175 = 0.97 per unit of DTI in the local linear fit. A 0.10 change in DTI near x corresponds to about 0.097 change in the surrogate output. The surrogate output is not the black-box output, so this is a local linear reading only.

## Practice Questions

**Q1.** At d = 0.5, compute the kernel weight for omega = 0.5 and for omega = 1.5. Give the ratio of the two weights.

> **Answer:** For omega = 0.5, exp(-0.25 / 0.25) = exp(-1) = 0.368. For omega = 1.5, exp(-0.25 / 2.25) = exp(-0.1111) = 0.895. The ratio is 0.895 / 0.368 = 2.43. A point at this distance keeps about 2.4 times more of its weight at the wider kernel.

**Q2.** Compute the half-weight radius of the default kernel. Explain why a typical four-dimensional draw gets a small weight under this kernel.

> **Answer:** The half-weight radius is omega * sqrt(ln 2) = 1.5 * 0.8326 = 1.25. A standard normal draw in four dimensions has median norm near 1.84, which is beyond 1.25. At d = 1.84 the weight is exp(-3.37 / 2.25) = 0.22, and the median sampled weight in the recomputed draw is about 0.25. The effective sample size is about 632 of 1,000 at the default width, so the fit uses about two thirds of the nominal sample. The effective sample size is the number to report alongside the sample count.

**Q3.** Apply the deck's audit rule to the table above. Does the explanation pass?

> **Answer:** No sign flips for any feature (DTI, Util, and Delinquencies are positive, Income is negative at every omega). The top feature flips from DTI to Delinquencies between omega = 0.75 and omega = 1.5. Under the deck's rule, the explanation is labeled unstable for the top-1 claim. The honest report is that DTI and Delinquencies are tied at this sample size and that Util and Income are stable in sign.

**Q4.** A reader sees "DTI +0.170 (LIME, omega = 1.5)" in a report. List the statements the report must make for the number to be interpretable.

> **Answer:** The report must state the kernel form and width (exp(-d^2 / omega^2), omega = 1.5 = 0.75 * sqrt(4)), the perturbation distribution (standard normal in SD units around x, using the background SDs), the sample count (1,000), the seed, and that the coefficient is per 1 SD of DTI. It should also give the Delinquencies coefficient (+0.174) next to it, because the two are within the seed-to-seed noise.

**Q5.** The deck standardizes features before sampling. Explain why the magnitude ranking of coefficients depends on that choice, and give one reason standardization is still the usual default for a distance-based kernel.

> **Answer:** A raw coefficient is per unit of the feature. Income is measured in $k with SD 23.4, and DTI has SD 0.175, so raw coefficients for these features are not comparable in size. Standardizing expresses each coefficient per SD, which puts features on a common scale for the kernel distance d. The ranking still depends on the SD values taken from the background, so a report should state the background used. Standardization does not make the ranking unit-free for comparisons with other methods such as SHAP, which is covered in topic 69.

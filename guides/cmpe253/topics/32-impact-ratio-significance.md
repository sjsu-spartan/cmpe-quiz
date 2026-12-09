# Algorithm 32: Impact Ratio with Two-Proportion Test, Fisher Exact Test, and Log-Scale CI

## Overview

An impact ratio (also called a disparate impact ratio, DI) compares the selection rate of a protected group with the selection rate of a reference group. A low ratio is a signal for review. The companion deck uses the four-fifths rule, a ratio of 0.8, as the screening threshold (slide 13, referencing 29 C.F.R. Part 1607 on slide 30). A ratio alone does not say whether the gap is real, so the deck pairs DI with a significance test and a confidence interval (slides 11 to 13).

This algorithm sits between the drift methods and the scoring methods. It is the fairness check that Lab 4 implements, and it feeds the adverse-impact review decision on slide 11.

## Key Concepts

- **Impact ratio:** DI = p_protected / p_reference, where each p is a selection count divided by a group total.
- **Four-fifths rule:** DI < 0.8 fails the screen. The rule is a screening convention and does not establish discrimination by itself.
- **Pooled two-proportion z-test:** pooled p = (s_ref + s_pro) / (n_ref + n_pro). Standard error SE = sqrt(p (1 - p) (1 / n_ref + 1 / n_pro)). Test z = (p_ref - p_pro) / SE, with a two-sided p-value.
- **Fisher exact test:** an exact test on the 2 x 2 table that does not depend on the normal approximation. It is preferred for small counts. The deck's Lab 4 calls `fisher_exact` from `scipy.stats`. The listing on slide 12 spells it `fissher_exact`, which is a typo in the deck.
- **Log-scale confidence interval:** se = sqrt(1 / s_pro - 1 / n_pro + 1 / s_ref - 1 / n_ref). The interval is exp(ln(DI) plus or minus 1.96 se). The interval is built on the log scale because a ratio is not symmetric around 1.
- **Decision logic (slide 13):** a ratio that fails with weak evidence calls for more data. A ratio that passes with a large, certain gap calls for judgment about practical impact.

### ELI5

The ratio says "the protected group is selected at 75% of the rate of the reference group." The test asks whether 75% could be chance with this sample size. The interval says how far the true ratio could plausibly sit. All three are needed before a screen result means anything.

## Worked Examples

**Example 1, the Week 12 hiring model (slide 11).** Reference group: 240 selected of 600. Protected group: 60 selected of 200.

- Rates: p_ref = 240 / 600 = 0.40, p_pro = 60 / 200 = 0.30.
- DI = 0.30 / 0.40 = 0.75. This fails the four-fifths screen.
- Pooled p = (240 + 60) / 800 = 0.375.
- SE = sqrt(0.375 x 0.625 x (1/600 + 1/200)) = sqrt(0.2344 x 0.006667) = 0.0395.
- z = (0.40 - 0.30) / 0.0395 = 2.53, two-sided p = 0.0114.
- Log-scale 95% CI: se = sqrt(1/60 - 1/200 + 1/240 - 1/600) = 0.119. ln(0.75) = -0.2877. Interval = exp(-0.2877 plus or minus 0.2333), which gives [0.59, 0.95].
- Fisher exact p = 0.0115 (the deck's table on slide 13 prints 0.0115, and Lab 4 prints 0.012 at two significant figures).

Reading: the screen fails, the z-test and Fisher test both reject at 0.05, and the interval stays below 1. This supports escalation to a full adverse-impact review.

**Example 2, a small pilot (slides 12 and 13).** Counts 8 of 20 and 3 of 10. DI is again 0.75, so the screen fails. The log-scale interval is [0.25, 2.23] and the Fisher p-value is 0.70. The interval includes values far above 1, so the data cannot distinguish a large disparity from a favorable one. The correct action is to collect more data.

**Example 3, a large rollout (slide 13).** Counts 5000 of 10000 and 4200 of 10000. DI = 0.84 passes the screen. The log-scale interval is [0.81, 0.87], which excludes 0.8 by only a small margin at the lower end and excludes 1. The deck reports the Fisher p-value as 8.1e-30. The lesson in the deck is that a large sample can make a small gap certain while the screen still passes, so the decision should rest on practical impact.

## Practice Questions

**Q1.** Using counts 120 of 400 (reference) and 45 of 300 (protected), compute DI, the pooled p, and the z statistic. Does the screen fail?

> **Answer:** p_ref = 0.30, p_pro = 0.15, DI = 0.15 / 0.30 = 0.50, which fails. Pooled p = (120 + 45) / 700 = 0.2357. SE = sqrt(0.2357 x 0.7643 x (1/400 + 1/300)) = sqrt(0.18017 x 0.005833) = 0.03243. z = (0.30 - 0.15) / 0.03243 = 4.63, which is strongly significant.

**Q2.** Explain why the deck says the Week 12 hiring result and the pilot result have the same DI of 0.75 but different decisions.

> **Answer:** DI is a point estimate. The pilot has counts of 8 of 20 and 3 of 10, so its standard error is large, its interval runs from 0.25 to 2.23, and its Fisher p-value is 0.70. The hiring data has counts of 240 of 600 and 60 of 200, a narrow interval, and p = 0.0115. The same point estimate carries different evidence. The decision rule (collect more data versus escalate) depends on the interval and p-value, not on DI alone.

**Q3.** Why does the deck compute the confidence interval on the log scale rather than as DI plus or minus 1.96 times a standard error on the ratio scale?

> **Answer:** A ratio has a skewed sampling distribution. Its natural symmetric scale is the log, where ln(DI) is approximately normal with a standard error that depends on the four counts. Working on the log scale and exponentiating keeps the interval positive and places it asymmetrically around DI, as the pilot interval [0.25, 2.23] shows.

**Q4.** A reviewer proposes replacing the four-fifths screen with a significance test only. Give one argument for keeping the screen and one argument against it, using the deck's three scenarios.

> **Answer:** For keeping it: the screen produces a fixed, auditable threshold that can trigger review, and it is the convention cited in the deck. Against relying on it alone: at n = 10,000 per group a DI of 0.84 passes the screen while the gap is certain, and at n = 30 a DI of 0.75 fails while the evidence is weak. The screen and the test answer different questions, so the deck recommends reading both with the interval.

**Q5.** The code listing on slide 12 contains a spelling error in the function name. Identify the error, state the correct name, and explain why a silent typo of this kind is a reproducibility risk.

> **Answer:** The listing uses `fissher_exact`. The `scipy.stats` function is `fisher_exact`. An import with the wrong name fails loudly, so the immediate risk is low. A risk appears when the lab is copied into a report with the wrong name and the numbers are typed in by hand, because the printed values are then no longer tied to a runnable script. Versioned, tested code avoids this.

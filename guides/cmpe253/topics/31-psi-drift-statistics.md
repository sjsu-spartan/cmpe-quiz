# Algorithm 31: Population Stability Index (PSI) and Drift Statistics

## Overview

Drift monitoring compares the score or feature distribution seen in production with a reference distribution, usually the training sample. The Population Stability Index (PSI) is a binned comparison that returns one number, which a monitoring panel can track over time. The companion deck presents PSI as a symmetric Kullback-Leibler divergence (slide 6), tests how it responds to mean shifts and bin choices (slides 7 and 8), and compares it with the KS test, Wasserstein distance, Jensen-Shannon divergence, and chi-square (slides 9 and 10).

PSI is the first drift statistic in the companion. The later labs on robust z-scores and CUSUM assume that a drift measure already exists, and the monitoring panel on slide 26 uses PSI as one of its two signals.

## Key Concepts

- **Binning:** the bin edges are quantiles of the reference (training) sample, with the outer edges set to minus and plus infinity. The deck uses B = 10 bins.
- **Definition:** PSI = sum over bins i of (a_i - e_i) ln(a_i / e_i), where e_i is the reference proportion in bin i and a_i is the production proportion in bin i.
- **Symmetric KL:** the sum of a_i ln(a_i / e_i) is KL(a || e), and the sum of e_i ln(e_i / a_i) is KL(e || a). PSI is their sum. Each bin term is non-negative because (a_i - e_i) and ln(a_i / e_i) have the same sign, so no bin can cancel another (slide 6).
- **Empty bins:** ln(a_i / e_i) is undefined when a_i = 0. The deck floors each proportion at a small epsilon (Lab 2 uses 1e-4).
- **Thresholds:** the deck lists 0.1 and 0.25 as rules of thumb (slide 10). These are conventions for alert levels, not hypothesis tests, and PSI has no p-value.
- **Continuous limit:** for a reference N(0, 1) and a production N(delta, 1), each direction of the KL divergence equals delta^2 / 2, so the symmetric sum is delta^2. The deck writes PSI ~ delta^2 (slide 7). Binning gives slightly smaller values in Lab 2.
- **Bin count:** more bins give slightly larger PSI for the same shift (slide 8), so the bin rule belongs in the monitoring specification.
- **Sample size:** PSI has a noise floor that falls with n. Section "Worked Examples" derives it.
- **Comparison (slide 10):** the KS statistic max |F_a - F_e| is bin-free and has a p-value, but it flags tiny shifts at large n. Wasserstein-1 is in feature units and is scale-dependent. Jensen-Shannon is bounded by ln 2 and is less sensitive in the tails. Chi-square has a p-value but is unstable with sparse bins.
- **Deck practice:** monitor an effect size (PSI or Wasserstein) for materiality, and a test (KS) for statistical evidence. Alert when both agree (slide 10).

### ELI5

PSI asks how much probability mass moved between buckets. Each bucket contributes a little, and a bucket that gained or lost mass in either direction adds a positive amount. The number says how big the move is, but not how sure we are that the move is real. A significance test answers that second question.

## Worked Examples

**Example 1, five-bin PSI (slide 6).** Reference e = (0.10, 0.20, 0.30, 0.25, 0.15). Production a = (0.18, 0.27, 0.25, 0.18, 0.12). Both sum to 1.00.

- Bin 1: a - e = 0.08, ln(0.18 / 0.10) = 0.5878, term = 0.08 x 0.5878 = 0.0470.
- Bin 2: a - e = 0.07, ln(0.27 / 0.20) = 0.3001, term = 0.0210.
- Bin 3: a - e = -0.05, ln(0.25 / 0.30) = -0.1823, term = 0.0091.
- Bin 4: a - e = -0.07, ln(0.18 / 0.25) = -0.3285, term = 0.0230.
- Bin 5: a - e = -0.03, ln(0.12 / 0.15) = -0.2231, term = 0.0067.
- Total PSI = 0.1068. The split is sum a ln(a/e) = 0.0553 and sum e ln(e/a) = 0.0515. Each bin term is positive, as the definition requires.

Against the deck's rule of thumb, 0.1068 sits between 0.10 and 0.25.

**Example 2, from PSI to a mean shift (slides 7 and 8).** Under the continuous limit, PSI = delta^2. PSI = 0.10 corresponds to delta = sqrt(0.10) = 0.316 SD. The deck rounds this to "about 0.33," which reflects the binned estimate, not the continuous identity. PSI = 0.25 corresponds to delta = 0.5 SD. Lab 2 at delta = 0.5 gives PSI between 0.222 and 0.244 across 5, 10, and 20 bins, slightly below 0.25.

**Example 3, the noise floor under no drift (slide 9).** If production matches the reference, each production proportion a_i has variance e_i (1 - e_i) / n. The expected term is E[(a_i - e_i)^2 / e_i] = (1 - e_i) / n, and the sum over bins is (B - 1) / n. This is a second-order approximation derived in this guide, not a value printed in the deck. With B = 10 and equal reference bins:

- n = 100: (B - 1) / n = 0.090; deck mean PSI with no drift = 0.102.
- n = 500: (B - 1) / n = 0.018; deck mean PSI with no drift = 0.018.
- n = 2000: (B - 1) / n = 0.0045; deck mean PSI with no drift = 0.005.
- n = 10000: (B - 1) / n = 0.0009; deck mean PSI with no drift = 0.001.

The table shows that a PSI of 0.10 at n = 100 can occur with no drift at all. The deck's values are means over 200 simulated runs, so each carries sampling error.

## Practice Questions

**Q1.** One bin has reference e = 0.05 and production a = 0.12. Compute its PSI term, and state whether this bin alone would move the total past 0.10 when the other bins sum to 0.02.

> **Answer:** Term = (0.12 - 0.05) x ln(0.12 / 0.05) = 0.07 x ln(2.4) = 0.07 x 0.8755 = 0.0613. Adding the other bins gives 0.0613 + 0.02 = 0.0813, which is below 0.10. The bin alone does not cross the threshold, but it is the largest contributor.

**Q2.** Show that the two KL-type partial sums in PSI can each be negative, and explain why PSI itself cannot be negative.

> **Answer:** In Example 1 the sum of a ln(a / e) is +0.0553, but a bin with a < e contributes a negative a ln(a / e) term, and the sum of e ln(e / a) can be negative as well for bins with a > e. Each combined bin term (a - e) ln(a / e) is non-negative, so the total is non-negative. The partial sums are not individually guaranteed to be positive, and the bin-level form is what makes PSI safe to sum.

**Q3.** A monitor uses B = 20 quantile bins on n = 1000 production records. Using the approximation in Example 3, estimate the expected PSI with no drift. Is a value of 0.10 a drift signal at this sample size?

> **Answer:** Expected PSI is about (20 - 1) / 1000 = 0.019. A value of 0.10 is about five times the expected noise floor, so it is unlikely to be pure noise under this approximation. The approximation ignores higher-order terms and sampling variance, so the result should be checked with a simulation when the threshold is set.

**Q4.** At n = 10,000 with no drift, the deck reports KS rejecting in 6% of tests (slide 9), and PSI averaging 0.001. Explain what this shows about using PSI and KS as a pair.

> **Answer:** Both tests run at their nominal false-alarm rate under the null, and PSI sits near zero. At large n the KS test detects shifts too small to matter for a model, so a KS alert alone can be an alarm about an immaterial change. Pairing it with an effect-size threshold, as slide 10 recommends, separates detectable changes from material ones.

**Q5.** Write a monitoring rule that uses both PSI and KS. State what it is designed to catch and what it misses.

> **Answer:** One possible rule: raise an alert when PSI exceeds a materiality threshold chosen in advance and the KS p-value is below 0.05 on the same window. This catches shifts that are both material and statistically supported. It misses slow drift that stays under the PSI threshold for a long time, which is the case the EWMA and CUSUM charts in Algorithm 34 are meant to cover. The threshold values are policy choices and should be recorded with the monitoring specification.

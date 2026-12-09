# Watermark Detection: The z-Test, Sample Size, and Power

## Overview

The detector in the Week 15 Deep Dive counts how many tokens fall in the green list implied by the previous token and tests that count against chance. The Numerical Companion (cited below as "slide N") runs the detector on token streams (slide 7), converts z-scores to p-values and false-alarm rates (slide 8), shows how the expected z grows with text length (slide 9), and gives exact binomial false-positive and true-positive rates for a z > 4 rule (slide 10).

This topic follows topic 83, which gives the green fraction that a watermarked generator produces. Topic 85 covers what an attacker does to that fraction and a sequential alternative to the fixed-length test.

## Key Concepts

- **Detector statistic (slide 7).** With T scored positions, s green hits, and green fraction gamma under the null: z = (s - gamma x T) / sqrt(T x gamma x (1 - gamma)). The code scores positions 2 to n, so T = n - 1 because the first token has no predecessor.
- **Null model (slide 8).** For human text, s follows Binomial(T, gamma). At T = 200 and gamma = 0.5 the null mean is 100 and the null standard deviation is sqrt(50) = 7.07.
- **p-values (slide 8, recomputed).** One-sided p = 1 - Phi(z). z = 2 gives 2.28e-2 (22,750 false alarms per million human texts), z = 3 gives 1.35e-3 (1,350), z = 4 gives 3.17e-5 (31.7), z = 5 gives 2.87e-7 (0.29), and z = 7.64 gives 1.09e-14.
- **Expected z (slide 9).** If watermarked text has true green fraction g, the expected z is (g - gamma) x sqrt(T) / sqrt(gamma x (1 - gamma)). It grows with the square root of T, so doubling the length multiplies the expected z by 1.41.
- **Tokens needed for z = 4 (slide 9, recomputed).** T* = 16 x gamma x (1 - gamma) / (g - gamma)^2, which is 4 / (g - 0.5)^2 at gamma = 0.5. This gives 400 for g = 0.60, 100 for g = 0.70, and 54.9 (the slide rounds to 55) for g = 0.77.
- **Exact binomial rule (slide 10).** For each T, flag if s is at least the smallest count with z > 4. Recomputed: T = 25 flags at s >= 23, T = 50 at s >= 40, T = 100 at s >= 71, T = 200 at s >= 129. The exact false-positive rates (9.7e-6, 1.2e-5, 1.6e-5, 2.5e-5) are below the normal-tail 3.17e-5 because the count is discrete and the smallest passing count sits above z = 4.
- **Power (slide 10, recomputed).** True-positive rate at g = 0.77 is 5.1%, 37.9%, 93.6%, and 99.998% for T = 25, 50, 100, 200. At g = 0.65 it is 0.2%, 1.6%, 12.4%, and 59.1%.
- **Expected z is not detection probability.** At g = 0.65 and T = 200 the expected z is 4.24, above the threshold, yet only 59.1% of watermarked texts are flagged because the green count varies around its mean.
- **Stated by the deck, not rerun here.** The detect() timing of 17.7 ms per 200 tokens (slide 7) depends on the machine and was not reproduced.

### ELI5

If nobody is cheating, about half the checked words land in the secret list, give or take a small amount. The z-score says how many "give or takes" above half a text sits. A very high z cannot happen by luck, and a longer text makes the same lean easier to see, because the luck averages out faster than the lean does.

## Worked Examples

**Example 1: The three runs on slide 7.** Watermarked: s = 175, T = 200. z = (175 - 100) / 7.071 = 10.61. Human: s = 99. z = -1 / 7.071 = -0.14. After swapping 20% of tokens: s = 146. z = 46 / 7.071 = 6.51. The swap lowered z by 4.10 and it stays above 4.

**Example 2: From z to false alarms.** At z = 3 the one-sided p is 1.35e-3, so 1,350 of 1,000,000 human texts are flagged. At z = 4 the rate is 31.7 per million. Moving the threshold from 3 to 4 cuts false alarms by a factor of about 43.

**Example 3: Tokens needed.** For g = 0.70 the expected z at T = 100 is 0.20 x 10 / 0.5 = 4.0. For g = 0.60 the same z needs T = 400, four times as many tokens for half the lean. Halving the lean (0.20 to 0.10) multiplies the required length by 4.

**Example 4: The exact rule at T = 100.** The null mean is 50 and the standard deviation is 5. s = 70 gives z = 4.0, which does not exceed 4, so the rule flags at s >= 71 (z = 4.2). The exact false-positive rate is P(s >= 71) = 1.6e-5.

**Example 5: Power at T = 50 with g = 0.77.** The expected green count is 38.5. The rule flags at s >= 40 (z = 4.24 at s = 40, and 3.96 at s = 39). Only 37.9% of watermarked texts reach 40, although the expected z is 3.82, which is just under 4.

**Example 6: A power-versus-length reading.** For g = 0.77, the TPR moves from 37.9% at T = 50 to 93.6% at T = 100. The text length needed for 95% power therefore lies between 100 and 200 tokens at this g and threshold. The deck does not give the exact length.

## Practice Questions

**Q1.** A 400-position text has 245 green hits. Compute z at gamma = 0.5 and state whether it passes the z > 4 rule.

> **Answer:** The null mean is 200 and the null standard deviation is sqrt(400 x 0.25) = 10. z = (245 - 200) / 10 = 4.5. It passes z > 4. The one-sided p for z = 4.5 is about 3.4e-6.

**Q2.** For g = 0.80 and gamma = 0.5, find the number of tokens needed for an expected z of 4.

> **Answer:** T* = 4 / (0.80 - 0.50)^2 = 4 / 0.09 = 44.4, so about 45 tokens. The expected z only equals 4 at that length, so a detection probability near 50% rather than near 100% is expected, as the g = 0.65 row of slide 10 illustrates.

**Q3.** The detector flags at z > 4. State the false alarms per million human texts under the normal approximation, and explain why the exact rate at T = 200 is lower.

> **Answer:** The normal approximation gives 31.7 per million (p = 3.17e-5). At T = 200 the smallest count with z > 4 is 129 (z = 4.03), so the exact rate P(s >= 129) is 2.5e-5, which is lower. The count is discrete, so the passing region begins above z = 4 exactly.

**Q4.** A program flags a text when z > 3 and reviews every flag. It receives 2,000,000 human texts per year. How many false flags should it expect, and what does moving the threshold to 4 change?

> **Answer:** At z = 3 the rate is 1.35e-3, so 2,000,000 x 0.00135 = 2,700 false flags. At z = 4 the rate is 3.17e-5, giving about 63 false flags. The cost is lower power at short lengths: at T = 100 and g = 0.77 the z > 4 rule detects 93.6% of watermarked texts, and a z > 3 rule would detect more.

**Q5.** A reviewer says "the expected z at T = 200 and g = 0.65 is 4.24, so the detector catches essentially every such text." Correct the statement using the deck's exact table.

> **Answer:** The expected z is a mean, not a guarantee. The green count varies around its mean, and the exact binomial calculation on slide 10 gives a true-positive rate of 59.1% for g = 0.65 at T = 200 and the z > 4 rule. About 41% of such texts would be missed.

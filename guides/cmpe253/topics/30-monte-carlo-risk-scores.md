# Algorithm 30: Monte-Carlo Residual Risk Scores

## Overview

A risk register usually stores one number per risk: a likelihood L and an impact I, each on a 1 to 5 scale, multiplied into a score from 1 to 25. The companion deck bands the score as LOW (1 to 7), MEDIUM (8 to 14), and HIGH (15 to 25) on slide 3. A single cell hides the uncertainty behind L and I. Experts usually give ranges, not points. This algorithm replaces each point with a distribution and reports the probability that the score falls in the HIGH band, which the deck calls the number a deployment gate should read (slide 4).

The method comes first in the companion because every later lab treats an audit number as a random quantity with its own spread.

## Key Concepts

- **Risk score:** S = L x I, with L and I integers from 1 to 5. Under the deck bands, S >= 15 is HIGH.
- **Triangular input:** each of L and I is drawn from a triangular distribution given as (min, mode, max). Lab 1 calls `rng.triangular(min, mode, max, M)`.
- **Discretization:** the continuous draw is rounded with `np.rint` and clipped to [1, 5], so each draw is an integer score.
- **P(HIGH):** the fraction of the M draws with S >= 15. The deck uses M = 10,000.
- **Monte Carlo error:** for a proportion p estimated from M independent draws, the standard error is sqrt(p (1 - p) / M). At p = 0.29 and M = 10,000 it is about 0.014, so a 95% interval is about plus or minus 0.03. Two-decimal printed values carry this error.
- **Mean versus tail:** a mean score can sit in the MEDIUM band while P(HIGH) stays large. R1 post has a mean of 11.1 and P(HIGH) of 0.29.
- **Assumption dependence:** P(HIGH) depends on the chosen ranges. A wider range with the same mode changes the answer. The ranges are a judgment and should be stored with the register entry.

### ELI5

Instead of writing "4 by 5, so 20," the register says "this risk is probably high, and about 1 time in 3 it lands in the HIGH band." The second statement tells a reviewer how much weight the number can carry.

## Worked Examples

Setup: the three risks from Lab 1.

- R1 pre: L ~ tri(3, 4, 5), I ~ tri(4, 5, 5)
- R1 post: L ~ tri(1, 2, 4), I ~ tri(4, 5, 5)
- R3 post: L ~ tri(1, 2, 3), I ~ tri(3, 4, 5)

**Step 1, scores at the mode.** R1 pre: 4 x 5 = 20, HIGH. R1 post: 2 x 5 = 10, MEDIUM. R3 post: 2 x 4 = 8, MEDIUM. A register built only from modes gives these bands and nothing else.

**Step 2, exact HIGH probability under the Lab 1 rounding.** This is a derivation in this guide, not a value printed in the deck. For a triangular variable X with mode c, minimum a, and maximum b, the CDF is F(x) = (x - a)^2 / ((b - a)(c - a)) for a <= x <= c, and F(x) = 1 - (b - x)^2 / ((b - a)(b - c)) for c <= x <= b. The rounded value equals k when X falls in [k - 0.5, k + 0.5).

- R1 pre, impact: I ~ tri(4, 5, 5). P(I < 4.5) = (0.5)^2 / (1 x 1) = 0.25, so P(I = 5) = 0.75 and P(I = 4) = 0.25.
- R1 pre, likelihood: L ~ tri(3, 4, 5). P(L < 3.5) = (0.5)^2 / (2 x 1) = 0.125, so P(L >= 4) = 0.875.
- If I = 5, any L >= 3 gives S >= 15. If I = 4, S >= 15 needs L >= 4 (4 x 4 = 16, while 3 x 4 = 12).
- P(HIGH) = 0.75 x 1 + 0.25 x 0.875 = 0.96875, which prints as 0.97. This matches slide 4.

- R1 post, likelihood: L ~ tri(1, 2, 4). P(L >= 3) = P(X >= 2.5) = (4 - 2.5)^2 / (3 x 2) = 0.375. P(L = 4) = P(X >= 3.5) = 0.5^2 / 6 = 0.0417.
- P(HIGH) = 0.75 x 0.375 + 0.25 x 0.0417 = 0.2917 = 7/24, which prints as 0.29. This matches slide 5.

- R3 post: L ~ tri(1, 2, 3) and I ~ tri(3, 4, 5). Rounding to 3 needs X >= 2.5, which has probability (3 - 2.5)^2 / (2 x 1) = 0.125. Rounding to 5 needs X >= 4.5, which has probability (5 - 4.5)^2 / (2 x 1) = 0.125. The only HIGH pair is (3, 5), since 3 x 4 = 12.
- P(HIGH) = 0.125 x 0.125 = 1/64 = 0.0156, which prints as 0.02. This is consistent with slide 4.

**Step 3, reading the deck output.** The deck values come from one run with seed 1 and M = 10,000. The closed forms above agree with them to the printed precision. Any other seed produces slightly different printed values.

## Practice Questions

**Q1.** R1 post has a mode score of 10 (MEDIUM), a mean of 11.1 (MEDIUM), and P(HIGH) of 0.29. Explain what a deployment gate that reads only the mode would miss, and state the decision a gate reading P(HIGH) would make.

> **Answer:** A mode-only gate sees MEDIUM and approves. The distribution puts about 29% of the modeled outcomes in the HIGH band, which is a large share of a risk with a 1 to 5 scale. A gate that reads P(HIGH) against a stated limit (for example, block if P(HIGH) > 0.10) would escalate R1 post. The limit itself is a policy choice and must be written down before the scores are computed.

**Q2.** For I ~ tri(3, 4, 5), derive P(rounded I = 5).

> **Answer:** Rounding gives 5 when X >= 4.5. The mode is 4, so the upper tail uses the second CDF branch: P(X >= 4.5) = (5 - 4.5)^2 / ((5 - 3)(5 - 4)) = 0.25 / 2 = 0.125 = 1/8.

**Q3.** With M = 10,000, compute the Monte Carlo standard error of P(HIGH) at p = 0.97 and at p = 0.02. Why does the error matter when comparing a result of 0.02 with a threshold of 0.05?

> **Answer:** At p = 0.97, SE = sqrt(0.97 x 0.03 / 10000) = 0.0017. At p = 0.02, SE = sqrt(0.02 x 0.98 / 10000) = 0.0014. The 95% half-width at p = 0.02 is about 0.003, so an estimate of 0.02 is well below 0.05 with this M. Near a threshold, the same width can decide the outcome, so the gate should report M and the interval, not only the point value.

**Q4.** Lab 1 rounds each draw and then clips it to [1, 5]. Describe a set of ranges for which the clip changes a value, and explain what the clip protects against.

> **Answer:** The clip changes a value when a range extends beyond 1 or 5, for example tri(0, 2, 6). A draw of 6 would then be an impossible score on the 1 to 5 scale, and a draw of 0 would fall below the scale. For the Lab 1 ranges, every min is at least 1 and every max is at most 5, so the clip never changes a draw. It is a guard for other inputs.

**Q5.** Suppose R1 post's likelihood range is widened from tri(1, 2, 4) to tri(1, 2, 5), with the mode and the impact range unchanged. Without computing the new value, state the direction of change in P(HIGH) and justify it from the CDF.

> **Answer:** P(HIGH) increases. For a fixed mode, raising the maximum b changes the upper tail as (b - x)^2 / ((b - a)(b - c)) for x above the mode. Both the numerator and the denominator change, and the tail probability at any threshold above the mode rises. The point score (mode x mode) does not change, which shows why a point score alone cannot reveal this effect.

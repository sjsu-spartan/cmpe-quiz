# Paraphrase Dilution and the Sequential Probability Ratio Test

## Overview

Topic 84 gives the detector's z-test on intact text. Slides 11 and 12 of the Numerical Companion (cited as "slide N") ask two follow-up questions. How much of the signal survives when someone replaces tokens (slide 11)? And can a sequential test reach a decision with fewer tokens than a fixed-length test at the same error rates (slide 12)?

The slide 11 attack model is a stated simplification. This topic recomputes its numbers and records where the derivation is the deck's and where it is this guide's.

## Key Concepts

- **Dilution model (slide 11).** Replace a fraction r of tokens in a 200-token text whose green fraction is 0.77 (context width h = 1). The slide reports an expected z of 7.64 at r = 0, then 6.11, 4.58, 3.05, 1.53, and 0.00 at r = 0.1 to 0.5. Each value equals 7.64 x (1 - 2r).
- **Why 2r (slide 11).** With h = 1 the green list for position i is seeded by token i - 1. Replacing token i changes its own green status and the list for token i + 1, so one edit can spoil two positions. The slide calls this twice as fast as one might expect.
- **Linear versus exact (this guide).** If each token is swapped independently with probability r, a position keeps its watermark only when neither it nor its predecessor was swapped, with probability (1 - r)^2 = 1 - 2r + r^2. The deck's factor 1 - 2r is the first-order approximation. At r = 0.2 the two give 0.60 and 0.64.
- **Tokens swapped to defeat detection (slide 11 and takeaways).** Setting 7.64 x (1 - 2r) = 4 gives r = 0.238, which is the deck's r = 0.24 for T = 200. With (1 - r)^2 the same equation gives r = 0.276. The deck's figure follows the linear model.
- **Code check (slide 11).** At r = 0.2 the model gives 0.6 x 0.875 + 0.4 x 0.5 = 0.725 green. The measured run on slide 7 is 146 / 200 = 0.730. The 0.875 is the measured green fraction of that run (175 / 200), different from the 0.77 used for the z values above.
- **Fixed-length test (slide 12).** With alpha = beta = 0.001, the smallest T whose exact binomial rule has false-positive rate at most 0.1% and power at least 99.9% (taking g = 0.77, which this guide infers from the earlier slides) is T = 119. The recomputed flag count is s >= 77.
- **SPRT (slide 12).** Wald's test adds the log-likelihood ratio of each token and stops when the sum crosses a boundary. The slide reports averages of 46.0 tokens on watermarked text and 42.2 on human text, from 20,000 simulated texts per hypothesis, with 61% fewer tokens than 119.
- **SPRT arithmetic (recomputed).** For H0: green with probability 0.5 and H1: green with probability 0.77, a green token adds ln(0.77 / 0.5) = 0.432 and a red token adds ln(0.23 / 0.5) = -0.777. The boundaries for alpha = beta = 0.001 are +6.907 and -6.907. Wald's approximation gives 44.8 expected tokens under H1 and 40.0 under H0. The deck's simulated 46.0 and 42.2 are a little higher, as expected because Wald's approximation ignores overshoot past the boundary.
- **Trade-off (this guide).** The SPRT's length varies by text and it requires choosing the alternative green fraction in advance. The fixed test has a known length and a single threshold.

### ELI5

An editor who swaps every fifth word does more damage than it looks, because each swap also scrambles the secret list used for the next word, so two checks go bad per swap. For reading a text, a fixed test always reads the same number of words before judging. The sequential test reads one word at a time and stops as soon as the evidence is strong either way, which on average saves reading.

## Worked Examples

**Example 1: Dilution table.** z(r) = 7.64 x (1 - 2r): r = 0.1 gives 6.11, r = 0.2 gives 4.58, r = 0.3 gives 3.06 (slide 3.05, rounding of 7.637), r = 0.4 gives 1.53, r = 0.5 gives 0. Detection at z > 4 holds for r <= 0.2 and is lost at r = 0.3.

**Example 2: Linear versus independent-swap model.** At r = 0.2 and g = 0.875: linear gives 0.5 + 0.375 x 0.60 = 0.725, independent-swap gives 0.5 + 0.375 x 0.64 = 0.740. The measured 0.730 lies between them. A single run of 200 tokens cannot separate the two models, since the standard deviation of the green fraction at T = 200 is about 0.035.

**Example 3: Length that restores the threshold.** At r = 0.2 (linear model, g = 0.77) the expected z is 0.54 x 0.60 x sqrt(T) = 0.324 sqrt(T). Setting this to 4 gives T = 152.4, so about 153 tokens. The attacker's edit rate sets a minimum length for the detector to work at the expected-z level.

**Example 4: SPRT log-likelihood ratios.** A green token adds 0.432, a red token adds -0.777, and the boundaries are +/-6.907. A text that is all green crosses the upper boundary after 16 tokens (16 x 0.432 = 6.91). Human-like text with half green drifts at (0.432 - 0.777) / 2 = -0.172 per token and crosses the lower boundary in about 40 tokens.

**Example 5: Saving against the fixed test.** 1 - 46.0 / 119 = 0.613, which is the 61% on slide 12. Using the Wald values the saving is 1 - 44.8 / 119 = 0.62.

## Practice Questions

**Q1.** Using the deck's linear dilution model, compute the expected z for T = 200 and g = 0.77 when 35% of tokens are replaced, and state whether the z > 4 rule detects it.

> **Answer:** z = 7.64 x (1 - 0.70) = 2.29. This is below 4, so the rule misses it on average. Detection fails from about r = 0.24 upward.

**Q2.** State why replacing one token can lower the green count by two, and write the fraction of positions that remain watermarked under the independent-swap model.

> **Answer:** With context width 1, the green list for position i depends on token i - 1. Replacing token i makes its own status random and changes the list for position i + 1. Under independent swaps with probability r, a position stays watermarked if neither it nor its predecessor is replaced, so the fraction is (1 - r)^2. The deck uses the first-order form 1 - 2r.

**Q3.** For H0 (green probability 0.5) and H1 (0.77), compute the log-likelihood ratio increments and the boundaries for alpha = beta = 0.01.

> **Answer:** A green token adds ln(0.77 / 0.5) = 0.432 and a red token adds ln(0.23 / 0.5) = -0.777. The boundaries are ln((1 - 0.01) / 0.01) = ln 99 = 4.595 and -4.595. A sequence of all green tokens crosses after 11 tokens (11 x 0.432 = 4.75, while 10 x 0.432 = 4.32 falls short).

**Q4.** The deck reports 46.0 tokens for the SPRT on watermarked text and 119 for the fixed test. A program owner asks what they give up by switching. List two costs, tied to the numbers here.

> **Answer:** First, the SPRT needs the alternative green fraction chosen in advance (0.77 in this guide's reading), and the error rates hold for that alternative. If the real green fraction is lower, for example after dilution, the expected length rises and the stated power no longer applies. Second, the number of tokens read varies by text, so processing time is not fixed. The saving is real on the deck's simulation (61%), but the deck does not test the SPRT on diluted text.

**Q5.** Explain why a single run with 146 green hits in 200 tokens at r = 0.2 cannot decide between the linear and independent-swap models.

> **Answer:** The two models predict green fractions of 0.725 and 0.740, a difference of 0.015. The standard deviation of the green fraction over 200 positions is about sqrt(0.25 / 200) = 0.035, more than twice the difference. A single run (0.730) is consistent with both. Many runs, or a longer text, would be needed.

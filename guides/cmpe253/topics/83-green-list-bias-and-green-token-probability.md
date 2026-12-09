# Green-List Bias: From Logit Shift to Green-Token Probability

## Overview

The Week 15 Deep Dive introduces a green-list text watermark: before each token is sampled, a keyed hash of the previous token picks a "green" subset of the vocabulary, and the generator adds a bias delta to the logits of green tokens. The Numerical Companion (cited below as "slide N") works out what that bias does to the sampling probabilities. Slides 3 to 6 derive a closed form for the green-token probability, run the deck's three-token example through softmax, and simulate how the effect weakens when the model's own distribution is sharply peaked.

This topic supplies the generator-side numbers. Topic 84 uses the resulting green fraction in the detector's z-test. The scheme is from Kirchenbauer et al. 2023, as the deck cites.

## Key Concepts

- **Green-list bias (slide 3).** With green fraction gamma and bias delta added to green logits, each green token's weight is multiplied by e^delta. The odds of a green token against a red token rise by the factor e^delta.
- **Closed form (slide 3, assumes equal logits).** P(green) = gamma x e^delta / (gamma x e^delta + 1 - gamma). The deck states that this form assumes all logits are equal (the maximum-entropy case).
- **Reference values (slide 3, recomputed).** For gamma = 0.5: delta 0 gives 0.500, delta 1 gives 0.731, delta 2 gives 0.881, delta 3 gives 0.953, delta 4 gives 0.982. For gamma = 0.25: 0.250, 0.475, 0.711, 0.870, 0.948.
- **Diminishing returns (slide 4).** At gamma = 0.5, going from delta 0 to 2 raises the green share by 0.381, and going from 2 to 3 adds 0.072. Larger delta strengthens the signal and distorts the text more. The deck calls delta near 2 a reasonable point, which is a judgment, not a measured optimum.
- **Three-token example (slide 5).** Candidates "report" (logit 3.10, green), "analysis" (2.95, red), "summary" (2.80, green). Probabilities are computed over these three candidates only.
- **Share, not logit (slide 5).** "analysis" keeps its logit of 2.95, but its probability falls because the green weights grew by e^2 = 7.39 and the normalizer grew.
- **Low-entropy limit (slide 6).** The deck simulates 200 sampled tokens with Gaussian logits of spread sigma. When one token dominates (large sigma), adding 2 to green logits rarely changes the winner, and the green share falls toward the unwatermarked 0.5. The slide reports 0.882, 0.886, 0.869, 0.816, 0.707 for sigma = 0.5, 1, 2, 4, 8. These simulated values were not rerun for this guide.

### ELI5

The generator quietly makes some words (the green ones) a bit more attractive before it picks. If many words fit the sentence about equally well, it will pick a green one most of the time. If one word is overwhelmingly the right choice, the nudge cannot change the pick, so no signal is left in that spot.

## Worked Examples

**Example 1: Closed form at gamma = 0.5, delta = 2.** e^2 = 7.389. P(green) = 0.5 x 7.389 / (0.5 x 7.389 + 0.5) = 3.695 / 4.195 = 0.881. The odds are 7.389 : 1.

**Example 2: Closed form at gamma = 0.25, delta = 2.** P(green) = 0.25 x 7.389 / (0.25 x 7.389 + 0.75) = 1.847 / 2.597 = 0.711. A smaller green list gives a lower green share at the same delta, though the detection signal is measured against gamma (topic 84).

**Example 3: The three-token example, before.** e^3.10 = 22.20, e^2.95 = 19.11, e^2.80 = 16.44. Sum = 57.75. Probabilities: 0.384, 0.331, 0.285. Green mass (report plus summary) = 0.669.

**Example 4: The three-token example, after (delta = 2).** Biased logits are 5.10, 2.95, 4.80. Weights are 164.0, 19.11, 121.5. Sum = 304.6. Probabilities: 0.538, 0.063, 0.399. They sum to 1.000. Green mass = 0.937.

**Example 5: How far "analysis" falls.** 0.331 / 0.063 = 5.3. The probability dropped to about one fifth although its logit did not move.

**Example 6: The two examples are different quantities.** The closed form (0.881) assumes equal logits across the whole vocabulary. The three-token example has unequal logits and only three candidates, and its green mass is 0.937. The two numbers answer different questions and should not be compared as a check on each other.

## Practice Questions

**Q1.** Compute P(green) for gamma = 0.25 and delta = 3, and state the odds multiplier.

> **Answer:** e^3 = 20.09. P(green) = 0.25 x 20.09 / (0.25 x 20.09 + 0.75) = 5.021 / 5.771 = 0.870. The odds of a green token against a red token are multiplied by 20.09.

**Q2.** For gamma = 0.5, compute the gain in green share from delta = 2 to delta = 4, and compare it with the gain from delta = 0 to delta = 2. What does the comparison say about choosing delta?

> **Answer:** The gain from 2 to 4 is 0.982 - 0.881 = 0.101. The gain from 0 to 2 is 0.881 - 0.500 = 0.381. Each added unit of delta buys less signal, while distortion of the text continues to grow. The values support choosing a moderate delta, but the best value depends on a text-quality measure that the deck does not report.

**Q3.** A candidate set has three tokens with logits 2.0 (green), 2.0 (red), and 1.0 (red). Compute the probability of the green token before and after delta = 2.

> **Answer:** Before: weights e^2 = 7.389, 7.389, e^1 = 2.718. Sum = 17.496. Green probability = 7.389 / 17.496 = 0.422. After: the green logit becomes 4.0, weight e^4 = 54.60. Sum = 54.60 + 7.389 + 2.718 = 64.71. Green probability = 54.60 / 64.71 = 0.844.

**Q4.** Explain why the closed form P(green) = 0.881 overstates the green share for a model whose next-token distribution is sharply peaked.

> **Answer:** The closed form assumes equal logits. When one token has a much larger logit, adding delta to green logits does not change which token wins unless that token is itself red and the bias closes the gap. The deck's simulation reports a green share of 0.707 at sigma = 8, against 0.881 for flat logits. The reduced share means fewer green tokens in the text and a weaker detector statistic for the same length.

**Q5.** The three-token example shows "analysis" falling from 33.1% to 6.3%. A reader says this proves the watermark made the text worse. Using only the numbers here, state what the example does and does not show.

> **Answer:** It shows that a red token can lose most of its probability even though its logit is unchanged, and that the sampled word is still one of the two high-logit candidates ("report" or "summary"). It does not measure text quality: the example uses three candidates and one sampling step. A quality claim needs an evaluation over many generated texts, which the deck does not report.

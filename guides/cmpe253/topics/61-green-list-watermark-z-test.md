# Green-List Text Watermark and the z-Test Detector

## Overview

The green-list method is a text watermark. It changes which tokens a language model samples so that the output carries a statistical pattern a detector can test for later. The deck cites Kirchenbauer et al. (2023) as the widely used scheme on which SynthID-style text watermarks build conceptually. (I have not verified that paper against its source in this session. The formulas and numbers in this topic come from the deck.)

The method has two halves. The generator biases sampling toward a pseudorandom subset of the vocabulary. The detector counts how many tokens fall in that subset and asks whether the count is too high to be chance. The deck presents this as the quantitative counterpart to the qualitative provenance and watermark signals from the previous topic. The z-test gives an analyst a number that can be compared against a threshold, rather than a yes or no label.

## Key Concepts

**Generation (deck algorithm, four steps):**

1. At each step, hash the previous token (or tokens) with a secret key to seed a pseudorandom generator.
2. Use the seed to split the vocabulary into a green list (fraction γ) and a red list (the rest).
3. Add a bias δ to the logit of every green token before sampling the next token.
4. Re-seed and repeat for every token. The split changes at each step because it depends on the preceding context.

**Detection (z-test):**

z = (s − γT) / √(T·γ·(1 − γ))

- T is the number of scored tokens.
- s is the observed count of green tokens.
- Under the null hypothesis (no watermark), the expected green count is γT and the standard deviation is √(T·γ·(1 − γ)).
- A large positive z means the green count is higher than chance would produce.

The deck's code computes T as `len(tokens) - 1`. The first token has no preceding token to seed the green list, so it is not scored. The code flags a sample when z exceeds about 4.0.

**Parameters:** γ sets the green fraction (the deck uses 0.5). δ sets the bias strength (the deck uses 2.0). A larger δ moves more sampling mass to green tokens, which increases the expected green rate in watermarked text. The deck does not give a quality cost for a given δ.

**Key dependence:** the detector needs the secret key and the same vocabulary and γ as the generator. The green set is reconstructed from the key. Without the key, the detector cannot recompute the split.

**Caveats that the deck does not state (my analysis):**

- The z-test treats each green or red indicator as an independent Bernoulli trial with success probability γ under the null. Repeated phrases, repeated bigrams, and low-entropy text (for example, lists or boilerplate) create correlated indicators. Correlation inflates the apparent z-score, so the nominal threshold can be exceeded by ordinary text.
- The threshold of about 4.0 is the deck's code choice. The deck does not derive it from a false positive rate.
- Human text that quotes or paraphrases watermarked output can carry a partial green signal.

### ELI5

Imagine a coin that the generator is allowed to flip in a secret way. Each word is either "green" or "red" based on the word before it and a secret key. The generator quietly prefers green words. A detector who knows the key counts the green words. If the count is far above half, the text probably came from the generator. Short passages give fewer words to count, so the evidence is weaker.

## Worked Examples

**Example 1: Biasing the green list (γ = 0.5, δ = 2.0)**

Biased logit = raw logit + δ if the token is green, otherwise the raw logit.

| Token | Raw logit | Green? | Biased logit |
|:-|:-|:-|:-|
| "report" | 3.10 | Yes | 3.10 + 2.00 = 5.10 |
| "analysis" | 2.95 | No | 2.95 |
| "summary" | 2.80 | Yes | 2.80 + 2.00 = 4.80 |

The ranking changes. "report" was 0.15 below "analysis" before the bias and is 2.15 above it after. The deck says the bias pushes generated text toward roughly 70 to 85 percent green tokens. As a check of that range, assume a uniform base distribution over the vocabulary. Then the share of sampling mass on green tokens is γe^δ / (γe^δ + (1 − γ)) = 0.5 × 7.389 / (0.5 × 7.389 + 0.5) ≈ 88.1 percent. The deck's range therefore depends on the base distribution, which this example does not model.

**Example 2: Detecting the watermark (T = 200, γ = 0.5)**

- Expected green count under the null: γT = 0.5 × 200 = 100.
- Standard deviation: √(200 × 0.5 × 0.5) = √50 ≈ 7.07.

| Sample | s | Green rate | z | Verdict |
|:-|:-|:-|:-|:-|
| Suspected AI text | 154 | 77% | (154 − 100) / 7.07 ≈ 7.64 | Watermarked |
| Human-written text | 98 | 49% | (98 − 100) / 7.07 ≈ −0.28 | Not watermarked |

The one-sided tail probability for z ≈ 7.64 under the normal approximation is about 1.1 × 10⁻¹⁴, which is well below the deck's "1-in-a-billion" comparison. The tail probability for z ≈ −0.28 is about 0.61, so the human sample is consistent with no watermark.

**Example 3: Minimum count to be flagged at threshold z > 4 (T = 200)**

s must satisfy (s − 100) / 7.07 > 4, so s > 128.3. The smallest flagged count is s = 129 (z ≈ 4.10). A count of 128 gives z ≈ 3.96 and is not flagged. The flagged rate is 64.5 percent.

**Example 4: Same rate, different length (γ = 0.5, green rate 77%)**

- T = 50, s = 38 or 39: expected 25, standard deviation 3.54. z = 3.68 or 3.96. Neither is flagged at threshold 4.
- T = 100, s = 77: expected 50, standard deviation 5.00. z = 5.40. Flagged.

The green rate is identical in both cases. The detector's evidence depends on the number of scored tokens, not on the rate alone.

## Practice Questions

**Q1.** A sample has T = 400 scored tokens and s = 260 green tokens, with γ = 0.5. Compute the expected count, the standard deviation, the z-score, and state whether it is flagged at threshold 4.

> **Answer:** Expected count = 0.5 × 400 = 200. Standard deviation = √(400 × 0.5 × 0.5) = √100 = 10. z = (260 − 200) / 10 = 6.0. Since 6.0 > 4.0, the sample is flagged. The green rate is 260 / 400 = 65 percent.

**Q2.** For T = 200 and γ = 0.5, find the smallest green count that the code's threshold of z > 4.0 would flag. Show the calculation.

> **Answer:** The condition is (s − 100) / 7.071 > 4.0, so s > 100 + 28.28 = 128.28. The smallest integer that satisfies this is s = 129. Check: s = 129 gives z = 29 / 7.071 ≈ 4.10 (flagged). s = 128 gives z = 28 / 7.071 ≈ 3.96 (not flagged).

**Q3.** Using the same biasing formula with γ = 0.25 and δ = 2.0, compute the share of sampling mass on green tokens under a uniform base distribution. Explain in one or two sentences why this value differs from the γ = 0.5 case.

> **Answer:** Share = γe^δ / (γe^δ + (1 − γ)) = 0.25 × 7.389 / (0.25 × 7.389 + 0.75) = 1.847 / 2.597 ≈ 71.1 percent. With γ = 0.5 the share was about 88.1 percent. A smaller green fraction means fewer tokens receive the bias, so the green share of the sampling mass is lower for the same δ. The uniform base distribution is an assumption made for this check, not a value from the deck.

**Q4.** Explain why the detector needs the secret key, and state what the z-score looks like for text that was not generated with the watermark when the detector uses the wrong key.

> **Answer:** The green list for each position is derived from a hash of the key and the previous token. Without the key, the detector cannot reconstruct which tokens were green at each position. With a wrong key, the detector's green sets are unrelated to the generator's. Under the null, the green count is then close to γT, so the z-score is close to 0 in expectation and the watermark cannot be confirmed. A key leak lets a third party both detect and attempt to remove or forge the watermark, which is a threat-model point for the TI analysis.

**Q5.** Identify two assumptions behind the z-test, and describe a kind of text for which a false positive is likely. Label which parts of your answer come from the deck and which are your own analysis.

> **Answer:** The test assumes that each green or red indicator is an independent Bernoulli trial with success probability γ under the null. It also assumes that the tokens being scored are not dominated by repetition. Repetitive text, such as repeated bigrams in lists, boilerplate, or copied passages, produces correlated indicators. The variance of the green count is then larger than the binomial formula predicts, so the z-score is inflated and ordinary text can cross the threshold. The deck gives the formula and the threshold of about 4.0 but does not discuss these assumptions. The discussion here is my analysis, and a team should measure the false positive rate on known human text before adopting a threshold.

# Stability and Faithfulness Tests for Explanations

## Overview

An attribution plot can look convincing and still be unreliable. Two separate checks address this. Stability asks whether the explanation holds still when the explainer is rerun with different random seeds. Faithfulness asks whether the features the explanation ranks highest actually drive the model's output. The companion deck (slides 11 to 16) defines one operational metric for each. Both metrics are the deck's own constructions built from standard ideas (Jaccard similarity and area under a curve). Neither is an established benchmark score, so a report should describe them as deck-defined tests with stated thresholds.

These tests feed the Explanation Assurance Score (topic 23 of this set). The deck's central warning is that a clean plot does not guarantee a correct explanation. Stability and faithfulness fail independently, so both need to be checked.

## Key Concepts

- **Jaccard similarity.** For two sets A and B, J(A, B) = |A intersect B| / |A union B|. A value of 1 means identical sets, and 0 means no overlap.
- **Stability.** Rerun the explainer r times with different seeds. For each run, record the top-k attributed features. Stability is the average of J over all pairs of runs, expressed as a percentage. With r runs there are r(r - 1) / 2 pairs. Three runs give three pairs, and two runs give one pair.
- **Stability bands (deck).** 80 or above is stable. 50 to 79 is moderate, and the deck says to monitor it. Below 50 is unstable, and the explanation is flagged as low-assurance.
- **Deletion test.** Start from the full instance and remove features one at a time. Compare two orders: the attribution order (highest attributed feature first) and a random order. Record the model output at each removal step.
- **Area under the deletion curve.** The deck computes the area with the trapezoid rule over the removal steps k = 0 to 4. The step width is the same for both curves, so it cancels in the ratio.
- **Faithfulness.** Faithfulness = (AUC_random - AUC_attribution) / AUC_random * 100. A faithful ranking drops the output faster when its top features are removed, which makes AUC_attribution smaller than AUC_random.
- **Faithfulness bands (deck).** 20 or above is faithful. 10 to 19 is weakly faithful, and the deck says to corroborate. Below 10 is not faithful, and the ranking should not be trusted.
- **Pitfall: top-k membership hides order.** Stability counts set overlap only. Two runs that rank the same three features in different orders score 1.0.
- **Pitfall: small k makes J jumpy.** With k = 3, one swapped feature changes J by a large amount. The deck's own practice case gives a boundary score of 50 from a single swap.
- **Pitfall: one random permutation.** The deck's random curve appears to use one permutation. A single shuffle can be unrepresentative, so the denominator carries sampling noise. Averaging over several permutations is the usual fix (see Q5).
- **Pitfall: negative values.** If the attribution order drops the output more slowly than random, the faithfulness value is negative. The deck's bands cover only 0 and above and do not address this case.
- **Pitfall: removal baseline.** The deck does not say what value replaces a removed feature. The curves depend on that choice.

### ELI5

Stability asks whether you get the same top features when you ask the explainer again. Faithfulness asks whether removing those top features hurts the model more than removing features at random. An explanation can pass one and fail the other.

## Worked Examples

**Stability (slides 11 to 13).** Same instance, three random seeds, top-3 features per run:

| Run | Top-3 features |
|---|---|
| 1 | DTI, Delinquencies, Income |
| 2 | Delinquencies, ZipCode, EmploymentLength |
| 3 | Income, DTI, ZipCode |

| Pair | Intersection | Union | J |
|---|---|---|---|
| Run 1, Run 2 | {Delinquencies} (1) | 5 features | 1/5 = 0.20 |
| Run 1, Run 3 | {DTI, Income} (2) | 4 features | 2/4 = 0.50 |
| Run 2, Run 3 | {ZipCode} (1) | 5 features | 1/5 = 0.20 |

Stability = (0.20 + 0.50 + 0.20) / 3 = 0.30, or 30 percent. This is below 50, so the explanation is flagged as unstable and low-assurance. The deck's code (slide 13) prints the same value.

**Deletion test (slides 14 to 16).** Model output as features are removed, for k = 0 to 4:

| k removed | Attribution order | Random order |
|---|---|---|
| 0 | 0.78 | 0.78 |
| 1 | 0.60 (DTI removed) | 0.74 |
| 2 | 0.52 | 0.68 |
| 3 | 0.49 | 0.60 |
| 4 | 0.45 | 0.45 |

Trapezoid areas for the attribution order: (0.78 + 0.60)/2 = 0.69, (0.60 + 0.52)/2 = 0.56, (0.52 + 0.49)/2 = 0.505, (0.49 + 0.45)/2 = 0.47. AUC_attribution = 2.225.

Trapezoid areas for the random order: (0.78 + 0.74)/2 = 0.76, (0.74 + 0.68)/2 = 0.71, (0.68 + 0.60)/2 = 0.64, (0.60 + 0.45)/2 = 0.525. AUC_random = 2.635.

Faithfulness = (2.635 - 2.225) / 2.635 * 100 = 15.6 percent. This is in the weakly faithful band. The attribution ranking drops the output faster than random, but not by enough to rely on alone.

## Practice Questions

**Q1.** Three reruns give top-3 sets: Run 1 {A, B, C}, Run 2 {A, B, D}, and Run 3 {A, B, C}. Compute the three pairwise Jaccard values and the stability score. Which band does the score fall in?

> **Answer:** Run 1 and Run 2 share {A, B} and their union is {A, B, C, D}, so J = 2/4 = 0.50. Run 1 and Run 3 are identical, so J = 3/3 = 1.00. Run 2 and Run 3 share {A, B} with union {A, B, C, D}, so J = 0.50. Stability = (0.50 + 1.00 + 0.50) / 3 = 0.667, or 66.7 percent. This falls in the moderate band (50 to 79), which the deck says to monitor.

**Q2.** Use the deletion curves below (k = 0 to 4). Compute AUC_attribution, AUC_random, and the faithfulness score. Which band applies?
- Attribution order: 0.90, 0.70, 0.55, 0.40, 0.30
- Random order: 0.90, 0.85, 0.75, 0.55, 0.30

> **Answer:** Attribution areas: (0.90 + 0.70)/2 = 0.80, (0.70 + 0.55)/2 = 0.625, (0.55 + 0.40)/2 = 0.475, (0.40 + 0.30)/2 = 0.35. AUC_attribution = 2.25. Random areas: (0.90 + 0.85)/2 = 0.875, (0.85 + 0.75)/2 = 0.80, (0.75 + 0.55)/2 = 0.65, (0.55 + 0.30)/2 = 0.425. AUC_random = 2.75. Faithfulness = (2.75 - 2.25) / 2.75 * 100 = 18.2 percent. This is in the weakly faithful band (10 to 19), so the ranking needs corroboration.

**Q3.** A colleague computes faithfulness and gets -8 percent. Explain what this value means under the deck's formula, which band it falls in, and what the report should say.

> **Answer:** A negative value means AUC_attribution is larger than AUC_random. The attribution order removes the output more slowly than a random order, so the top-ranked features are less influential than an arbitrary feature. The value is below 10 and falls in the not-faithful band. The deck's bands do not cover negative values explicitly, so the report should state the sign, the band it implies, and that the attribution ranking should not be used as evidence.

**Q4.** An explanation has stability 30 percent and faithfulness 15.6 percent. Using only the deck's bands, state the assurance level and list two additional checks that would be needed before citing it.

> **Answer:** Both checks are in the lower bands. The stability is unstable (below 50) and the faithfulness is weakly faithful (10 to 19), so the explanation is low-assurance under the deck's rules and should not be cited alone. Useful next steps include more reruns with more seeds to estimate stability with a spread, and a second attribution method on the same instance (for example, exact SHAP from topic 21) to see whether it agrees on the top features. A reported spread across seeds would make the stability estimate more informative than a single average.

**Q5.** The random-order curve may come from one permutation. Describe how averaging over several random permutations changes the faithfulness estimate, and state the trade-off in compute and in interpretation.

> **Answer:** Each random permutation gives a different AUC_random. A single unlucky permutation can make the denominator too large or too small, which shifts the faithfulness score. Averaging the curves (or the AUCs) over m permutations reduces this variance and gives a more stable denominator. The cost is m times as many model evaluations per removal step. A report should state m and the spread of AUC_random across permutations, so the reader can judge whether the faithfulness band is robust to the choice of shuffle.

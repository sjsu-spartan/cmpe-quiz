# Algorithm 36: Composite Scores with Published Weights, Floors, and Dirichlet Robustness

## Overview

A composite score combines several dimensions of a model into one number used to rank candidates. The composite is only as credible as its weights. The companion deck shows that a weighted sum can change the ranking when the weights change (slide 22), and proposes two safeguards: publish the weights before scoring, and add a floor that a model must clear on each dimension regardless of its total (slides 22 and 23). It then samples 20,000 random weightings from a Dirichlet distribution centred on the default weights to test how robust the ranking is (slide 23).

This algorithm is the scoring step of the companion. It depends on the risk and drift methods only indirectly, through the requirement that the weights and thresholds be fixed in advance.

## Key Concepts

- **Composite score:** CAS = sum over dimensions j of w_j s_j, with the weights summing to 1. The deck's default weights are (P, F, D, G) = (0.3, 0.25, 0.25, 0.2). Slide 22 does not define the four letters. Reading them as performance, fairness, documentation, and governance is an inference from the surrounding slides. Slide 22 gives totals for models A, B, and C, and the four component scores for C only.
- **Floor rule:** a model is blocked when any dimension falls below its floor, whatever its total. In the deck, C has F = 40 against a floor of 50, so it is blocked under every weighting shown.
- **Weight sensitivity:** changing the weights changes the totals and sometimes the order. The deck's comparison of B and C is the example: C leads B by 8.9 points under the default weights, 11.3 points under performance-heavy weights, and 1.6 points under fairness-heavy weights (slide 22).
- **Dirichlet sampling:** W ~ Dirichlet(alpha), with alpha = 20 x w_default. The mean of W equals w_default, and the components are non-negative and sum to 1. Concentration 20 gives draws that stay reasonably close to the default. The deck reports P(first) as the share of draws in which a model tops the composite.
- **Pre-registration:** the weights and floors are value judgments. Slide 22 recommends publishing them before scoring, so a weighting chosen after the fact cannot change the verdict.

### ELI5

A total score is a recipe. Changing the proportions can change which dish wins. The floor is a rule that no dish with a missing ingredient can win, whatever the proportions. Writing the recipe down before cooking stops anyone from adjusting it to favor one dish.

## Worked Examples

**Example 1, the default weights on the deck's model C.** Scores P = 95, F = 40, D = 90, G = 80.

- Default weights: 0.3 x 95 + 0.25 x 40 + 0.25 x 90 + 0.2 x 80 = 28.5 + 10.0 + 22.5 + 16.0 = 77.0. Slide 22 prints 77.0.
- Performance-heavy weights (0.5, 0.15, 0.2, 0.15): 0.5 x 95 + 0.15 x 40 + 0.2 x 90 + 0.15 x 80 = 47.5 + 6.0 + 18.0 + 12.0 = 83.5. Slide 22 prints 83.5.
- Fairness-heavy weights (0.2, 0.45, 0.15, 0.2): 0.2 x 95 + 0.45 x 40 + 0.15 x 90 + 0.2 x 80 = 19.0 + 18.0 + 13.5 + 16.0 = 66.5. Slide 22 prints 66.5.

The deck does not print the component scores for models A and B, so their totals in the table cannot be recomputed here. The B totals (68.1 under default weights, 64.9 under fairness-heavy weights) are taken from the table.

**Example 2, the lead of C over B.** Under default weights, C = 77.0 and B = 68.1, a lead of 8.9. Under fairness-heavy weights, C = 66.5 and B = 64.9, a lead of 1.6. The lead shrinks because the fairness-heavy weights move weight toward F, where C's score is 40, its lowest component. The same data give an 8.9-point lead or a 1.6-point lead depending on the weights.

**Example 3, the floor.** C has F = 40 and the floor for F is 50. C is blocked under the default, performance-heavy, and fairness-heavy weights alike. Under performance-heavy weights its total of 83.5 is second to A's 88.7 in the deck's table, so the floor, not the total, decides the outcome. The floor makes the verdict independent of the weights for this model.

**Example 4, Dirichlet robustness (slide 23).** The deck draws 20,000 weight vectors from Dirichlet(20 x (0.3, 0.25, 0.25, 0.2)) and reports how often each model tops the composite. Its printed results are that A ranks first in 100% of draws and that B beats C in 1.6% of draws. These are sampled values from one run. The deck does not state a seed, so they cannot be reproduced from the slide. The deck's own caveat is that C's floor violation blocks it even though it beats B in most weightings.

## Practice Questions

**Q1.** Using Example 1, compute the composite for model C under equal weights (0.25, 0.25, 0.25, 0.25). Does C's ranking change relative to the default?

> **Answer:** 0.25 x (95 + 40 + 90 + 80) = 0.25 x 305 = 76.25. Under the default weights C scores 77.0. The number moves by less than one point, so this change alone does not reorder the candidates in the deck, though the B-to-C lead is not recomputed here because B's components are not given.

**Q2.** Explain why the Dirichlet mean equals the default weights, and why concentration 20 is a more informative choice than concentration 2.

> **Answer:** For W ~ Dirichlet(alpha), E[W_j] = alpha_j / sum(alpha). With alpha = 20 x w_default, the sum is 20, so E[W_j] = 20 w_j / 20 = w_j. A smaller concentration spreads the draws over the simplex and tests weightings far from the stated default. Concentration 20 keeps draws near the default, which tests moderate disagreement about the weights. The choice is a modeling decision and should be stated.

**Q3.** The deck says A ranks first in 100% of 20,000 weightings. Explain what this supports and what it does not support.

> **Answer:** It supports the claim that, under this Dirichlet family and these component scores, A's ranking does not depend on the weight choice. It does not show that A is the best model in any absolute sense, because the result depends on the component scores, on the choice of concentration, and on the floor rule, which is applied separately. A 100% share from one run is still an estimate, and the report should state the number of draws and the seed.

**Q4.** Two reviewers propose different weights for the fairness dimension, and the ranking changes. Describe the process the deck recommends for settling the disagreement.

> **Answer:** The deck recommends publishing the weights before scoring and treating the weights as a value judgment. The process is to fix the weights and floors in a written specification, report the sensitivity of the ranking to alternatives such as those in slide 22, and make the floor the binding constraint for dimensions where the organization has a minimum requirement. The choice is then made openly and cannot be tuned after the scores are known.

**Q5.** Explain why a floor on fairness gives a stronger guarantee than a high fairness weight.

> **Answer:** A weight gives a fairness failure a fixed share of the total, so a large enough performance margin can offset it. A floor blocks the model whatever the margin. For model C, the fairness score of 40 contributes 10 points under the default weights, and no performance score can make the floor test pass. A weight can always be outweighed. A floor can only be satisfied by meeting the minimum.

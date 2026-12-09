# Exact SHAP by Enumeration

## Overview

SHAP (SHapley Additive exPlanations) assigns each feature a share of the gap between a model's output and a baseline output. The shares come from Shapley values, a solution concept from cooperative game theory (Shapley, 1953, listed as reference [A] in the companion deck). Each feature is treated as a player, and the model's output on a subset of features is treated as the value of that coalition. A feature's Shapley value is its average marginal contribution over all orders in which features could be added to a coalition.

The companion deck solves one case exactly. It uses three loan features: debt-to-income ratio (D), delinquencies (L), and income (I). The deck gives the model output for all eight coalitions and computes each feature's Shapley value by hand (slides 8 to 10). The point of the exercise is to show what the approximations used in practice are approximating. Exact enumeration is only feasible for a small number of features, because the cost doubles with each feature.

## Key Concepts

- **Coalition value.** v(S) is the model output when only the features in S are "on" and the others are set to a baseline. The deck's table gives v for every subset. The baseline definition is not stated on the slides, so the numbers should be read as given inputs, not as outputs of a specific model.
- **Shapley formula.** For feature i among n features,

  phi_i = sum over S subset of N \ {i} of [ |S|! (n - |S| - 1)! / n! ] * [ v(S union {i}) - v(S) ]

  The weight is the fraction of orderings in which the features in S come before i and no other features do.
- **Weights for n = 3.** For |S| = 0 the weight is 1/3. For |S| = 1 it is 1/6. For |S| = 2 it is 1/3. The four weights for the subsets of the other two features sum to 1.
- **Permutation view.** The same value equals the average of feature i's marginal contribution over all n! orderings. For three features there are six orderings. This view is useful for checking a hand computation.
- **Local accuracy.** The base value v(empty set) plus the sum of all phi_i equals v(N), the full model output. The attributions add up exactly to the gap between the output and the baseline. This is what lets SHAP values be read as a decomposition of one prediction.
- **Interaction.** When two features interact, the Shapley formula splits the joint effect between them. The interaction term v(DL) - v(D) - v(L) + v(empty) measures this effect for a pair. The deck's values give 0.77 - 0.63 - 0.51 + 0.45 = 0.08.
- **Cost.** There are 2^n coalitions, and each feature's formula sums over 2^(n-1) subsets of the other features. Exact computation is practical for small n. Sampling and approximation methods are used when n is large. The deck states this on slide 8.
- **Pitfall: attributions are not causal effects.** A large phi_D says that D moves the model output from the baseline, given the model and the baseline choice. It does not say that changing D in the world would change the outcome in the same way.
- **Pitfall: the baseline and the value function drive the numbers.** Different choices for how "absent" features are filled in, or for how the expectation is taken over them, produce different Shapley values for the same model. A report must state the choice.

### ELI5

Three features are players on a team, and the model's score is the team's result. Shapley values split the result fairly by asking each player how much they added when joining every possible group, then averaging. If the shares add up to the full score, the split is complete.

## Worked Examples

**Setup (slide 9).** Features D (DTI), L (delinquencies), I (income). Coalition values v(S):

| S | empty | {D} | {L} | {I} | {D,L} | {D,I} | {L,I} | {D,L,I} |
|---|---|---|---|---|---|---|---|---|
| v(S) | 0.45 | 0.63 | 0.51 | 0.39 | 0.77 | 0.57 | 0.45 | 0.71 |

**Step 1. Shapley value for D.** The other features are L and I, so there are four subsets S to consider.

| S | weight | v(S union {D}) - v(S) | product |
|---|---|---|---|
| empty | 1/3 | 0.63 - 0.45 = 0.18 | 0.06 |
| {L} | 1/6 | 0.77 - 0.51 = 0.26 | 0.04333 |
| {I} | 1/6 | 0.57 - 0.39 = 0.18 | 0.03 |
| {L,I} | 1/3 | 0.71 - 0.45 = 0.26 | 0.08667 |

phi_D = 0.06 + 0.04333 + 0.03 + 0.08667 = 0.22.

**Step 2. Shapley values for L and I.** The same procedure gives phi_L = 0.10 and phi_I = -0.06 (slide 9).

**Step 3. Permutation check for D.** Across the six orderings of (D, L, I), the marginal contribution of D is:

| Ordering | Features before D | Contribution of D |
|---|---|---|
| D, L, I | none | 0.18 |
| D, I, L | none | 0.18 |
| L, D, I | L | 0.77 - 0.51 = 0.26 |
| L, I, D | L, I | 0.71 - 0.45 = 0.26 |
| I, D, L | I | 0.57 - 0.39 = 0.18 |
| I, L, D | I, L | 0.71 - 0.45 = 0.26 |

The sum is 1.32. Dividing by 3! = 6 gives 0.22, which matches Step 1.

**Step 4. Local accuracy.**

0.45 (base) + 0.22 (D) + 0.10 (L) - 0.06 (I) = 0.71 = v(D, L, I). The deck's check passes.

**Step 5. Reading the result.** Relative to the baseline 0.45, the DTI feature pushes the score up by 0.22 in the Shapley split, and income pushes it down by 0.06. Income's marginal contribution is -0.06 in all six orderings, so it shows no interaction with the other features in these values.

## Practice Questions

**Q1.** Compute phi_L by the permutation method (average over the six orderings) and confirm the value 0.10 from slide 9.

> **Answer:** L's contribution in each ordering is the change in v when L is added to the features that precede it. (D, L, I): v(DL) - v(D) = 0.77 - 0.63 = 0.14. (D, I, L): v(DLI) - v(DI) = 0.71 - 0.57 = 0.14. (L, D, I): v(L) - v(empty) = 0.51 - 0.45 = 0.06. (L, I, D): L is first, so the contribution is 0.51 - 0.45 = 0.06. (I, L, D): v(LI) - v(I) = 0.45 - 0.39 = 0.06. (I, D, L): v(DLI) - v(DI) = 0.71 - 0.57 = 0.14. The sum is 0.14 + 0.14 + 0.06 + 0.06 + 0.06 + 0.14 = 0.60, and 0.60 / 6 = 0.10.

**Q2.** Show that the interaction between D and L is 0.08, and explain how the Shapley split allocates the interaction between the two features.

> **Answer:** The interaction term is v(DL) - v(D) - v(L) + v(empty) = 0.77 - 0.63 - 0.51 + 0.45 = 0.08. In a two-player game, the Shapley value of D averages its marginal contribution in the two orders: (v(D) - v(empty)) and (v(DL) - v(L)). These equal 0.18 and 0.26, and their average is 0.22. Written out, that average is (v(D) - v(empty)) + 0.08 / 2 = 0.18 + 0.04 = 0.22, so each feature receives its standalone effect plus half of the interaction. The three-feature values on slide 9 follow the same averaging over all orderings.

**Q3.** A model has four features and the same kind of coalition table. How many coalition values must be provided for an exact computation, and how many marginal-contribution terms does the computation use in total? Give the general count for n features.

> **Answer:** There are 2^4 = 16 coalition values, including the empty set. For each feature, the sum runs over the 2^(4-1) = 8 subsets of the other three features, so there are 4 * 8 = 32 marginal-contribution terms in total. In general, n features need 2^n coalition values, and the marginal-contribution terms number n * 2^(n-1). Coalition values are shared across features, so the number of distinct model evaluations is 2^n, not n * 2^(n-1).

**Q4.** An analyst reports that phi_D = 0.22 means "DTI causes 0.22 of the denial." Identify the two errors in this statement and rewrite it correctly.

> **Answer:** First, the attribution is a share of the difference between the model output and the baseline, under the model and the chosen value function. It is not a causal effect of changing DTI in the world. Second, the number is not a probability of denial and is not a share of the denial outcome. A correct statement is: "Under this model and baseline, DTI accounts for a Shapley contribution of +0.22 relative to the baseline output of 0.45, with the remaining features accounting for the rest of the 0.71 output."

**Q5.** Suppose a reviewer recomputes the DTI attribution using a different baseline, with v(empty) = 0.50 and every other coalition value unchanged. Which quantities change, and which do not? What does this imply about reporting?

> **Answer:** Only the S = empty term of each formula uses v(empty), and it has weight 1/3 for n = 3. For D, that term changes from v({D}) - v(empty) = 0.18 to 0.63 - 0.50 = 0.13, a change of -0.05 * 1/3 = -0.0167. The same change applies to L and I, because each has an S = empty term with the same weight. So phi_D falls from 0.22 to about 0.203, phi_L falls from 0.10 to about 0.083, and phi_I falls from -0.06 to about -0.077. The base value in the local accuracy check changes from 0.45 to 0.50, and the sum 0.50 + 0.203 + 0.083 - 0.077 = 0.71 still holds. The reporting implication is that the baseline is part of the explanation and must be stated next to every attribution, because a different baseline changes the numbers while the model stays the same.

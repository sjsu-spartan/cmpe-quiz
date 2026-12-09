# Cheapest Recourse over a GAM

## Overview

Feature attributions answer "what contributed to this decision?" Recourse answers a different question: "what could change the outcome?" An applicant who was denied usually needs the second answer, and the companion deck (slide 30) states that users often ask for it. Recourse is formulated as an optimization problem. Find the change to the applicant's features that flips the decision at the lowest total cost, where each feature has its own real-world cost of change.

The deck pairs this with a GAM (topic 25). Because a GAM's output is an exact sum of table lookups, testing whether moving a feature into a different bin flips the decision is a direct recomputation, not an approximation. The deck computes this for the slide 23 applicant. The costs in the deck are illustrative effort units, so the ranking depends on assumptions that the report has to state.

## Key Concepts

- **Problem.** minimize sum over features j of c_j * |delta_j|, subject to y_hat(x + delta) < threshold. Here c_j is the real-world cost of changing feature j by one unit, and delta_j is the change applied to that feature.
- **Sufficiency and cost.** A change is sufficient if it moves the output below the approval threshold. Among the sufficient changes, recourse picks the cheapest one. A change that flips the decision is not automatically a good recommendation.
- **Threshold convention.** In the deck's example, the approval threshold is y_hat < 0.40. The applicant's current y_hat is 0.50, so the decision is DENY.
- **Bin-level moves.** With a GAM, a feature change that stays within the same bin changes nothing. The candidate moves in the deck jump from one bin to another, and the required change in the feature itself is the distance to the bin edge.
- **Single-feature restriction.** The deck evaluates one feature at a time. A feasible multi-feature change can exist when no single move is sufficient (see Q4).
- **Pitfall: costs are assumptions.** The deck's costs of 8, 15, and 20 are effort units with no stated source. The ranking changes if the costs change. A report should state the cost model and test the ranking under a plausible range.
- **Pitfall: actionability.** Some features cannot be changed by the applicant, or can only be changed slowly. Clearing a delinquency history is not an action the applicant can take in the short term. Recourse should exclude immutable features and should not rely on protected attributes or close proxies for them.
- **Pitfall: recourse is not causal.** A recourse path says that the model's output would move, not that the applicant's creditworthiness would change in the world.

### ELI5

Recourse is a shopping list for the applicant. It lists the changes that would get the decision flipped, and it puts the cheapest realistic change first. The list is only as good as the prices assigned to each change.

## Worked Examples

**Setup (slides 30 and 31).** Applicant from the slide 23 GAM: current y_hat = 0.50, approval threshold 0.40. Three single-feature candidate moves:

| Candidate change | New y_hat | Sufficient? | Cost (effort units) |
|---|---|---|---|
| Reduce DTI into the 0.2 to 0.4 bin (shape value 0.35 to 0.15) | 0.50 - 0.20 = 0.30 | Yes | 8 |
| Raise income into the 100 to 150 bin (shape value -0.15 to -0.30) | 0.50 - 0.15 = 0.35 | Yes | 15 |
| Clear delinquencies to 0 (shape value 0.20 to 0.00) | 0.50 - 0.20 = 0.30 | Yes | 20 |

All three moves are sufficient. The cheapest sufficient move is reducing DTI, at cost 8.

**Step 1. Check each candidate against the table.** DTI changes from the 0.4 to 0.6 bin (0.35) to the 0.2 to 0.4 bin (0.15), a drop of 0.20. Income changes from -0.15 to -0.30, a drop of 0.15. Delinquencies change from 0.20 to 0.00, a drop of 0.20. Each new output is below 0.40.

**Step 2. Required DTI change.** The lookup rule is lo <= value < hi. DTI must be below 0.40 to enter the 0.2 to 0.4 bin. At 0.40 or above, the applicant is back in the 0.4 to 0.6 bin, and the output is 0.50 again. So DTI must fall by more than 0.12, from 0.52 to below 0.40.

**Step 3. Required income change.** Income must reach 100 to enter the 100 to 150 bin. The required change is +$15k from $85k.

**Step 4. Choose.** Under the deck's costs, reducing DTI (cost 8) is cheapest. The deck's code (slide 32) returns the same choice.

## Practice Questions

**Q1.** Suppose the cost is linear in the size of each change, with c_DTI = 40 per unit of DTI and c_income = 0.05 per $1k of income. Which change is cheaper: lowering DTI below 0.40, or raising income to $100k? Use the infimum of each change.

> **Answer:** Lowering DTI from 0.52 to just below 0.40 is a change of 0.12, so its cost approaches 40 * 0.12 = 4.8. Raising income from $85k to $100k is a change of $15k, so its cost is 0.05 * 15 = 0.75. Income is cheaper under these costs. The result reverses the deck's ranking, which shows that the ranking depends on the cost model.

**Q2.** Using the cost model in Q1, find the cost per unit of DTI at which the DTI path and the income path cost the same. Interpret the result.

> **Answer:** The DTI path costs c * 0.12, and the income path costs 0.75. Setting c * 0.12 = 0.75 gives c = 6.25. If the DTI cost per unit is below 6.25, the DTI path is cheaper. If it is above 6.25, the income path is cheaper. The report should state the break-even value and the reasoning behind the cost assumption, because the decision depends on it.

**Q3.** The cheapest sufficient change is clearing delinquencies in one case and reducing DTI in another. Explain why cost alone does not determine the recommendation, and list the checks a recourse policy should apply before showing a path to an applicant.

> **Answer:** Cost measures effort in the model's units, not whether the applicant can take the action, how long it takes, or whether it is fair to require it. A path should be checked for actionability (can the applicant change this feature?), for time (how long the change takes), for exclusion of protected attributes and close proxies, and for consistency with the stated reasons. A recourse path that is cheap but not actionable should not be the lead recommendation, even if it is the lowest-cost option.

**Q4.** Change the threshold to 0.15, so the applicant must reach y_hat below 0.15. Show that no single candidate from the table is sufficient, and find a two-feature change that is.

> **Answer:** The single candidates give 0.30 (DTI into 0.2 to 0.4), 0.35 (income), and 0.30 (delinquencies to 0). None is below 0.15. Combining DTI into the 0.2 to 0.4 bin (shape value 0.15) with delinquencies cleared (shape value 0.00) gives y_hat = 0.10 + 0.15 - 0.15 + 0.00 = 0.10, which is below 0.15. The combined cost depends on the cost model for multi-feature moves, which the deck does not define. The example shows that the deck's single-feature restriction can miss a feasible path.

**Q5.** Propose a constraint set for a recourse search on this GAM. Say which features should be searchable, which should be fixed, and how the cost model should be documented. Explain the reason for each decision.

> **Answer:** Searchable features should be ones the applicant can change, such as income or debt balances, with bounded ranges that are realistic. Features that are historical, such as past delinquency counts, should be treated as fixed or used only with a clear and documented path. Protected attributes and close proxies should be excluded from the search, since a recourse path through them would be unfair and could mislead the applicant. The cost model should be documented with its source, its units, and a sensitivity range, and the report should show whether the cheapest path changes across that range.

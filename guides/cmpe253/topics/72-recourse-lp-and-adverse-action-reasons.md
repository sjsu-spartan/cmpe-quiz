# Cheapest Recourse as a Linear Program and Adverse-Action Reasons

## Overview

Topic 28 finds the cheapest single-feature move that flips a GAM decision, with bin-level costs. Topic 43 gives the closed-form minimal L2 change for a linear logit. The companion deck (slides 26, 27, and 30) adds two things. The first is a linear program that finds the cheapest multi-feature change under per-feature costs, bounds, and immutable features (lab 9). The second is a use of SHAP values to draft the reasons for an adverse-action notice (slide 30). This topic covers both. The applicant and model are the loan model from topic 68, expressed as a linear logit.

The LP solution and the reason ranking each depend on conventions the deck states only partly, so the numbers below are recomputed with the deck's inputs and the stated conventions.

## Key Concepts

- **Logit model.** The deck's linear logit is z(x) = w . x + b with w = (DTI 3.0, Delinquencies 0.9, Income -0.02 per $k) and b = -1.0. The decision is approve when z <= 0, which is probability 0.5. The deck uses this threshold.
- **Applicant.** DTI 0.60, Delinquencies 1, Income $55k gives z = 1.8 + 0.9 - 1.1 - 1.0 = 0.6, which is probability 0.646. The applicant is denied.
- **LP formulation.** Split each change into a nonnegative increase and decrease, delta = delta_plus - delta_minus. Minimize the total of c_j (delta_plus_j + delta_minus_j) subject to w . delta <= -z(x). Bounds encode feasibility: DTI may fall by at most 0.15 and may not rise, Income may rise by at most $40k and may not fall, and Delinquencies is fixed at zero.
- **Immutable features.** The deck gives Delinquencies an infinite cost and zero bounds in both directions. Delinquency history cannot be undone, so the LP cannot move it. The code replaces infinity with 1e6 because a zero bound forces the variable to zero in any case.
- **Code note.** The printed code on slide 26 calls np.isfinnite, which does not exist. The function is np.isfinite. The recomputed results use the corrected call.
- **Cost per unit of logit.** For a linear logit, the logit change per unit of feature j is w_j, so the cost per unit of logit is c_j / |w_j|. For DTI it is 10 / 3.0 = 3.33. For Income it is 0.2 / 0.02 = 10. The LP uses the cheaper lever first, up to its bound, then the next.
- **Cost-sensitivity switch.** The solution changes at c_DTI = 30, where the two levers cost the same per unit of logit. Above that value, Income alone is cheaper. The cost units in the deck are assumptions, so this switch is the number a reviewer should check.
- **Boundary solution.** The deck's solution ends at z = 0.0 exactly, which is probability 0.5 and not strictly below the threshold. A notice that promises approval at exactly the boundary is fragile to rounding. A margin, such as a target of z <= -0.1, is a common choice. This topic does not treat the margin as settled. Choose it with the lender's policy.
- **Adverse-action reasons.** ECOA and Regulation B require a creditor to give specific reasons for an adverse action (deck slide 30; the regulation's section on notices should be checked for exact wording [VERIFY]). CFPB Circular 2022-03 states that a complex model does not excuse vague reasons [VERIFY wording]. The deck's practice rule is to rank features by positive SHAP contributions against an approved-applicant baseline (slide 30).
- **Reference choice changes the reasons.** Topic 70 showed that the reference set changes the attribution ranking. For this applicant, the all-applicant ranking puts Delinquencies first, and the approved-applicant ranking puts DTI first. The notice draft on slide 30 uses the all-applicant order, so it does not match the deck's own practice rule. The two top gaps are about 0.002, so the top two reasons are a tie.
- **Actionability.** The deck's checklist asks whether each reason is something the applicant can act on (slide 30). A reason can be a fixed fact, such as delinquency history. Actionability belongs in the recourse statement. Whether a reason is accurate and specific is a separate test.
- **Pitfall: the LP is only as good as its costs and bounds.** Both the cost ranking and the bounds are assumptions (deck slide 27 states that costs encode what is feasible for this person). The report must list them.
- **Pitfall: recourse is not causal.** A solution moves the model's logit, not the applicant's creditworthiness. Topic 28 makes the same point.

### ELI5

The model is a score. Recourse asks for the cheapest set of changes that moves the score across the line, when some changes are not allowed and some are harder than others. The LP buys the cheapest points first, and the cost weights are a policy choice to write down. A reason for a denial should name the things that actually drove the score, using a baseline that the report states.

## Worked Examples

**1. Starting point.** z = 3.0 (0.60) + 0.9 (1) - 0.02 (55) - 1.0 = 1.80 + 0.90 - 1.10 - 1.00 = 0.60. The probability is 1 / (1 + exp(-0.6)) = 0.646. The required change is a logit drop of at least 0.60.

**2. Single-feature checks.**

- DTI alone: the largest allowed drop is 0.15, so the logit falls by at most 3.0 * 0.15 = 0.45. That is less than 0.60, so DTI alone cannot approve the applicant.
- Income alone: the logit falls by 0.02 per $1k, so 0.60 / 0.02 = 30 ($k). The cost at 0.2 per $1k is 30 * 0.2 = 6.00.
- Delinquencies: fixed, so no move.

**3. LP solution (recomputed with the corrected code).**

- DTI: -0.15 (logit change -0.45, cost 10 * 0.15 = 1.50)
- Income: +7.5 ($k) (logit change -0.15, cost 0.2 * 7.5 = 1.50)
- Delinquencies: 0

The total cost is 3.00, and the new logit is 0.0. The solution uses the cheap DTI move to its bound and buys the remaining 0.15 of logit with income.

**4. Cost sensitivity (recomputed).**

| c_DTI | Change (DTI, Delinq, Income) | Total cost |
|---|---|---|
| 10 | (-0.15, 0, +7.5) | 3.00 |
| 29 | (-0.15, 0, +7.5) | 5.85 |
| 30 | (-0.15, 0, +7.5) | 6.00 |
| 31 | (0, 0, +30) | 6.00 |
| 40 | (0, 0, +30) | 6.00 |

The solution switches from the mixed path to income-only at c_DTI = 30. At exactly 30 the two solutions tie. In every row the new logit is 0.0, which is on the approval boundary.

**5. Reason ranking (recomputed SHAP, exact interventional values from topic 70).** Only positive contributions are reasons for denial. Income is negative in both references and is excluded.

| Reference | Ranking of positive contributions | Values |
|---|---|---|
| All applicants | Delinquencies, DTI, Util | +0.133, +0.131, +0.066 |
| Approved applicants (deck's practice rule) | DTI, Delinquencies, Util | +0.200, +0.198, +0.090 |

The notice draft on slide 30 reads "Primary reasons: (1) Delinq history, (2) debt-to-income ratio." That is the all-applicant order. Under the approved-applicant reference, the order is reversed, and the gap in both cases is about 0.002. The top two should be reported as tied, and the notice should name both.

## Practice Questions

**Q1.** Suppose income is $60k instead of $55k, with DTI 0.60 and Delinquencies 1. Compute z and the probability. Then compute the income change needed to reach z = 0, holding DTI and Delinquencies fixed.

> **Answer:** z = 1.80 + 0.90 - 0.02 * 60 - 1.00 = 1.80 + 0.90 - 1.20 - 1.00 = 0.50. The probability is 1 / (1 + exp(-0.5)) = 0.622. The logit must fall by 0.50, and income must rise by 0.50 / 0.02 = 25 ($k) on its own, at cost 25 * 0.2 = 5.00.

**Q2.** Suppose the DTI bound is tightened to a reduction of at most 0.20. Is DTI alone now sufficient for the original applicant? State the boundary result.

> **Answer:** The logit falls by at most 3.0 * 0.20 = 0.60, which equals the required drop of 0.60. DTI alone reaches z = 0 exactly, so it is feasible only at the boundary. Any margin would make DTI alone infeasible under this bound, and the LP would need an income move as well.

**Q3.** Using c_DTI and c_income = 0.2 per $1k, find the cost per logit unit for each lever. Explain which lever the LP uses first and why the switch point is c_DTI = 30.

> **Answer:** DTI costs c_DTI / 3.0 per logit unit, and income costs 0.2 / 0.02 = 10 per logit unit. DTI is cheaper while c_DTI / 3.0 < 10, so c_DTI < 30. The LP uses DTI first up to its bound of 0.15 (0.45 logit). The switch is at c_DTI = 30, where DTI costs 10 per logit unit, the same as income. Above 30, income alone (30k at cost 6.00) is the cheapest path.

**Q4.** A reviewer says the notice should cite "delinquency history" as the primary reason because it is the largest SHAP value against the all-applicant baseline. Explain why this does not settle the reason ordering, and write a sentence that the notice could use.

> **Answer:** The ordering depends on the reference set. Against the approved-applicant reference, DTI is first (0.200 against 0.198 for delinquencies). Both gaps are about 0.002, so the data do not separate the two. The notice should name both as principal reasons and state the reference used, for example: "The principal reasons for this decision are debt-to-income ratio and delinquency history, which contributed about equally when compared with approved applicants."

**Q5.** Propose a constraint set for a recourse search on this linear logit. Say which features should be searchable, which fixed, and how the cost model should be documented. Note one case where the cost model could change the recommendation.

> **Answer:** Make DTI and Income searchable within stated bounds (for example, DTI down by at most 0.15, income up by at most $40k). Fix Delinquencies, because past delinquencies cannot be undone. Document the costs as policy assumptions with their source, since they set the recommendation. The recommendation changes when c_DTI passes 30, where the path shifts from a mixed DTI and income move to income alone. A reviewer should also check whether the 0.15 DTI bound is realistic for this applicant.

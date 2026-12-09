# Algorithm 37: Audit Sample Sizes and Documentation-Debt Budgeting

## Overview

An auditor who checks a model's decisions cannot read every one. The sample size must be large enough that the estimated error rate has a known precision, and small enough to fit the audit budget. The companion deck gives the sample-size formula for estimating a proportion, its finite-population correction, and a zero-error bound (slide 25). It then turns to documentation debt: a set of missing model-card fields, each with a weight and an effort cost, and an exhaustive search for the best set of fields to complete within an eight-hour budget (slide 24).

Both parts answer a question the auditor must state in advance: how many cases to check, and which gaps to close first.

## Key Concepts

- **Sample size for a proportion:** n = z^2 p (1 - p) / m^2, where z is the normal quantile for the confidence level, p is the anticipated error rate, and m is the margin of error. The deck uses z = 1.96 (95%) and m = 0.03.
- **Conservative choice:** p = 0.5 maximizes p (1 - p), which gives the largest n. The deck gives 1068 for this case.
- **Finite-population correction:** n' = n / (1 + (n - 1) / N) for a population of N decisions. The correction matters when n is a sizable share of N.
- **Zero-error bound:** with n sampled decisions and no errors, the 95% upper bound on the error rate is 1 - 0.05^(1/n), which is approximately 3 / n. The deck writes p_up approximately 3 / n (slide 25).
- **Documentation debt (DDI):** the deck defines DDI as the total weight of missing fields divided by the total weight of all fields. Slide 24 uses a total of 24.
- **Knapsack-style selection:** with six candidate fields there are 2^6 = 64 subsets. Enumerating them is feasible here and gives the exact optimum under the budget.

### ELI5

To estimate an error rate within 3 points at 95% confidence, a sample of about 1,000 cases is the conservative answer, and about 385 cases are enough if the error rate is near 10%. The finite-population correction reduces the count when the whole population is small. Documentation debt is a shopping list with prices, and the budget decides how much of it gets bought.

## Worked Examples

**Example 1, sample sizes (slide 25).**

- Error rate near 10%: n = 1.96^2 x 0.10 x 0.90 / 0.03^2 = 384.16, rounded up to 385.
- No prior guess (p = 0.5): n = 1.96^2 x 0.25 / 0.03^2 = 1067.1, rounded up to 1068.
- Population of N = 5,000 with the first case: n' = 384.16 / (1 + 383.16 / 5000) = 356.8, rounded up to 357.

The deck prints 357.5 and 358 for the last case. Recomputing gives 356.8, which rounds up to 357. The deck value is wrong by one case and should be corrected in the slide before the figure is reused.

**Example 2, zero errors (slide 25).** Sample 300 decisions and find no errors. The 95% upper bound is 1 - 0.05^(1/300) = 0.0099, which the deck writes as 1.0% and approximates as 3 / 300 = 0.010. The sample supports a claim that the error rate is below about 1% at 95% confidence. It does not support any claim about the error rate below that value.

**Example 3, documentation debt (slide 24).** Six missing fields, with weight and effort in hours:

- owner_contact: weight 1, effort 0.5 h, weight per hour 2.00.
- model_details: weight 3, effort 2.0 h, weight per hour 1.50.
- out_of_scope: weight 3, effort 3.0 h, weight per hour 1.00.
- monitoring_triggers: weight 2, effort 3.0 h, weight per hour 0.67.
- ethical_considerations: weight 2, effort 4.0 h, weight per hour 0.50.
- eval_slices: weight 2, effort 6.0 h, weight per hour 0.33.

The missing weights sum to 13. The total weight of all fields is 24, so DDI now = 13 / 24 = 54.2%. Enumerating the 64 subsets under an 8-hour budget gives a unique best set of model_details, out_of_scope, and monitoring_triggers, with effort 2.0 + 3.0 + 3.0 = 8.0 hours and weight 3 + 3 + 2 = 8. The remaining missing weight is 13 - 8 = 5, so DDI after the work is 5 / 24 = 20.8%, which moves the rating from High to Moderate (slide 24).

The set {owner_contact, model_details, out_of_scope} has weight 7 at 5.5 hours, so it is not the best choice. Adding monitoring_triggers to it exceeds the budget at 8.5 hours.

Weight per hour is a useful heuristic, but it is not the optimum here. Greedy selection by weight per hour would take owner_contact first and then could not fit monitoring_triggers, which gives a lower total weight. The enumeration is what shows the optimum.

## Practice Questions

**Q1.** An auditor expects an error rate near 5% and wants a 95% interval of plus or minus 2 points. Compute the required sample size, and state whether the sample is large relative to a population of 1,000 decisions.

> **Answer:** n = 1.96^2 x 0.05 x 0.95 / 0.02^2 = 0.18248 / 0.0004 = 456.2, rounded up to 457. For N = 1,000, the correction gives n' = 457 / (1 + 456 / 1000) = 457 / 1.456 = 313.9, rounded up to 314. The sample is about 31% of the population, so the correction is material.

**Q2.** An auditor checks 150 decisions and finds no errors. Compute the 95% zero-error upper bound, and compare it with the rule of three.

> **Answer:** The exact bound is 1 - 0.05^(1/150) = 1 - exp(ln(0.05) / 150) = 1 - exp(-0.01997) = 0.0198. The rule of three gives 3 / 150 = 0.020. The two agree to the precision that matters for an audit claim.

**Q3.** Using the Example 3 numbers, check whether monitoring_triggers can replace model_details in the best set. State the weight and effort difference.

> **Answer:** Replacing model_details (weight 3, 2.0 h) with ethical_considerations (weight 2, 4.0 h) gives weight 2 + 3 + 2 = 7 and effort 4.0 + 3.0 + 3.0 = 10.0 h, which exceeds the budget. The swap is not feasible. The best set is the one stated in Example 3.

**Q4.** The deck states that the optimum set is unique at 8 hours. Explain how an auditor can verify that claim without a solver, and why enumeration is a reasonable method here.

> **Answer:** The auditor lists all 64 subsets, keeps those with total effort at or below 8 hours, and compares total weights. With six fields the list is short enough to check by hand or with a few lines of code. The search space grows as 2^n, so enumeration is practical only for small n, and a larger backlog would need a dynamic-programming or integer-programming solver.

**Q5.** A reviewer says the 3 / n zero-error bound makes a 300-decision audit sufficient to show the error rate is below 1%. Explain what the audit does and does not show.

> **Answer:** It shows that, if the 300 decisions are a random sample from the population and all are correct, the one-sided 95% upper bound on the error rate is about 1%. It does not show that the error rate is below 1% for every subgroup, because a sample drawn from the whole population can miss a rare subgroup. It also assumes independent sampling, and a non-random selection breaks the bound.

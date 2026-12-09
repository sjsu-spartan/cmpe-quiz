# Counterfactual Explanations and Algorithmic Recourse

## Overview

A denied applicant asks what would have produced a different outcome. A counterfactual explanation answers that question with a changed input rather than a list of influential features. The Deep Dive (slides 14 to 18) assigns this style to the affected individual, and the Companion (slides 17 to 21) treats it as a numerical problem with a closed form for linear models, a distance choice that determines whether the answer is actionable, a cost model for features the person can change, a robustness check against retraining, and a controlled test of whether people find the explanation fairer.

The deck's running example is a linear loan score. The example is small enough to compute by hand, which is the reason the decks use it. Results from this example do not transfer to nonlinear models without the same checks.

This topic builds on the thresholds in topic 42 and the stakeholder explanation styles in topic 46.

## Key Concepts

- **Explanation style by stakeholder (Deep Dive slide 15).** The affected individual needs a recourse or counterfactual explanation ("What can change to get a different outcome?"). Operators need key factors and uncertainty. Auditors need global summaries and monitoring. Policy makers need governance evidence.
- **Counterfactual definition (Deep Dive slide 16).** Following Wachter, Mittelstadt, and Russell (2017) [VERIFY], the counterfactual x' solves: minimize distance(x, x') subject to f(x') = desired class. The slide describes this as the smallest change that flips the decision.
- **Loan score (Deep Dive slide 17).** score = 0.02 x income_k - 0.5 x debt_ratio - 1.0 x late_payments + 0.3, with approval when score >= 0. Income is in thousands of dollars.
- **Closed form for a linear model (Companion slide 17).** For a single feature j, the change needed is delta_j = -s(x) / w_j. For the minimal L2 change across all features, delta = -s(x) w / ||w||^2.
- **Distance choice (Companion slide 18).** Plain L2 on raw units favors features with large weights in raw terms and can recommend changes that are not possible, such as fewer late payments by a fraction of a payment. Scaling each feature by its median absolute deviation (MAD) and summing absolute changes gives the distance d(x, x') = sum over j of |x_j - x'_j| / MAD_j, as attributed on slide 18 to Wachter et al.
- **Cost-aware search (Companion slide 19).** Each feature gets an effort cost, and immutable features get no cost and are excluded. The search returns the cheapest feasible combination, not a single feature.
- **Robustness (Companion slide 20).** If the score after retraining is normal with standard deviation sigma_s, the probability that the recourse remains valid is Phi(m / sigma_s), where m is the safety margin above the boundary. The slide uses sigma_s of about 0.14.
- **Hypothesis test on explanation style (Companion slide 21).** A two-proportion z-test compares the share of applicants who rate a decision "fair" under two explanation styles. The slide's data are labeled illustrative.

### ELI5

Think of a parking ticket that says, "Move your car 2 feet and it is legal." The useful part is the 2 feet, not a list of parking rules. A recourse answer should name a change the person can actually make, and it should keep working if the rules are retrained.

### Pitfalls

- **The smallest flip sits on the boundary.** The minimal change flips the decision with a score of exactly 0. The deck's recourse statement adds a 0.5k safety margin (Companion slide 17). Section W2 explains the margin.
- **Floating point can move a boundary.** The Deep Dive code (slide 18) prints 45.5 as the counterfactual income. At income 45.0 the score evaluates to about -5.6e-17 in floating point, which is less than 0, so the loop takes one more step. The mathematical minimum is 45.0.
- **Raw distances favor the wrong features.** See Worked Example W4.
- **A counterfactual is a statement about the model.** The loan example uses a fixed linear score. The explanation says what the model would output for a changed input. It does not show that changing income would change the applicant's outcome in the real world, unless the model is validated for that purpose.

## Worked Examples

**W1. Score at the original applicant (Deep Dive slide 17).** Income 40 (thousand), debt ratio 0.40, late payments 1.

score = 0.02(40) - 0.5(0.40) - 1.0(1) + 0.3 = 0.80 - 0.20 - 1.00 + 0.30 = -0.10, so the decision is denied.

**W2. Income-only flip and safety margin.** Holding debt ratio and late payments fixed, the score is 0.02 x income - 0.9. It equals 0 when income = 45.0.

- Income 45.0: score = 0.00, the boundary. The rule approves at score >= 0.
- Income 45.5: score = 0.01, the deck's statement with a 0.01 margin.

The closed form gives delta_income = 0.10 / 0.02 = 5.0, so the minimal income change is $5.0k. The slide's recommended statement uses $5.5k, which adds a $0.5k margin (Companion slide 17).

**W3. Closed-form changes for each feature (Companion slide 17).** Each row changes one feature alone, with s = -0.10.

- Income: delta = -s / w = 0.10 / 0.02 = +5.0 (40 to 45).
- Debt ratio: delta = -s / w = 0.10 / (-0.5) = -0.20 (0.40 to 0.20).
- Late payments: delta = 0.10 / (-1.0) = -0.10 (1 to 0.9). Infeasible, because counts are whole numbers and the person cannot change past history.

**W4. Distance choice (Companion slide 18).** The minimal L2 change is delta = -s w / ||w||^2. Here ||w||^2 = 0.02^2 + 0.5^2 + 1.0^2 = 1.2504, and -s = 0.10.

- delta_income = 0.10 x 0.02 / 1.2504 = 0.0016 in income_k units, which is $1.60.
- delta_debt = 0.10 x (-0.5) / 1.2504 = -0.040.
- delta_late = 0.10 x (-1.0) / 1.2504 = -0.080.

The score contributions are 0.000032 (income), 0.020 (debt), and 0.080 (late payments). Late payments supply 80% of the required score change, so the raw L2 answer is "fewer late payments," which is not feasible.

Scaling by MAD (MAD of income = $12k, MAD of debt ratio = 0.15) changes the comparison. Income-only costs 5.0 / 12 = 0.42 units. Debt-only costs 0.20 / 0.15 = 1.33 units. Income is the cheaper single-feature recourse, and late payments are excluded as immutable.

**W5. Cost-aware search (Companion slide 19).** Effort costs are 1.0 per $1k of income and 25 per unit of debt ratio. Late payments are immutable. The required score gain from the start is 0.11 to reach a score of at least 0.01.

- Income only: +6k gives a score of 0.02, cost 6.0.
- Income +2k and debt ratio -0.15 (0.40 to 0.25): score change = 0.04 + 0.075 = 0.115, so the score is 0.015. Cost = 2 + 0.15 x 25 = 5.75.
- Debt ratio only: -0.25 gives a score change of 0.125, cost 6.25.

The cheapest feasible mix is +$2k income with debt ratio reduced to 0.25, cost 5.75. This matches the slide's program output (5.75, +2, -0.15, 0.015).

**W6. Robustness of recourse (Companion slide 20).** The sigma_s value of 0.14 is the slide's assumption.

- Margin m = 0.01 (the deck's x'): P(valid) = Phi(0.01 / 0.14) = Phi(0.071) = 0.528, about 53%, a coin flip.
- Margin for 95%: m = 1.645 x 0.14 = 0.230. At 0.02 per $k, this is 11.5k above the $45k boundary, or 11.0k above the deck's $45.5k point. The slide says "about +$11.5k extra income" without naming the reference point.

**W7. Two-proportion test (Companion slide 21).** The slide's numbers are illustrative. The two arms have 1,000 applicants each and are printed as 56% and 62% "rated fair." The pooled proportion is p-bar = 0.59.

- SE = sqrt(p-bar (1 - p-bar) (2 / n)) = sqrt(0.59 x 0.41 x 0.002) = 0.0220.
- z = 0.06 / 0.0220 = 2.73, two-sided p = 0.0064.
- Sample size for a 3-point lift at 80% power: n per arm = (1.96 + 0.8416)^2 x 2 x 0.59 x 0.41 / 0.03^2 = 4,219, which the slide rounds to 4,220.

The 6-point difference in the printed data is not evidence for a real effect, since the slide labels the data as illustrative.

## Practice Questions

**Q1.** An applicant has income 40 (thousand), debt ratio 0.40, and late payments 1, and is denied. Compute the score and the smallest income change that flips the decision, holding the other features fixed. Then repeat with debt ratio 0.30 instead of 0.40.

> **Answer:** Score at 0.40 = -0.10 (denied). Income change = 0.10 / 0.02 = 5.0, so $45k. With debt ratio 0.30, the score at income 40 is 0.80 - 0.15 - 1.00 + 0.30 = -0.05. The required change is 0.05 / 0.02 = 2.5, so $42.5k. Lower debt ratio reduces the income needed, which is the trade-off the cost-aware search exploits.

**Q2.** Using the raw L2 result from the slide, explain why the recommended change is "not actionable" even though it is the smallest change in raw units.

> **Answer:** The minimal L2 step is (+$1.60, -0.040, -0.080). Its score contributions are 0.000032 from income, 0.020 from debt ratio, and 0.080 from late payments. Most of the required score change comes from the late-payment term, so the explanation asks the applicant to reduce late payments by 0.08. Late payment counts are whole numbers and past history cannot be changed, so the smallest raw change is not an action the person can take.

**Q3.** Under MAD-scaled distance (MAD income = $12k, MAD debt ratio = 0.15), compare the cost of recourse through income alone with recourse through debt ratio alone, starting from the Deep Dive applicant. Which one is cheaper?

> **Answer:** Income alone needs +$5.0k, costing 5.0 / 12 = 0.42. Debt ratio alone needs a change of -0.20, costing 0.20 / 0.15 = 1.33. Income is the cheaper single-feature recourse under this scaling, so the explanation should lead with the income change.

**Q4.** Assume the score after retraining is normal with sigma_s = 0.14, and the target is 90% validity. Find the margin needed, and the income above the $45k boundary needed to reach it at 0.02 per $k.

> **Answer:** z for 90% is 1.2816. Margin m = 1.2816 x 0.14 = 0.179. Income above the boundary = 0.179 / 0.02 = 8.97, so about $9.0k above $45k, or about $54k in total. The method assumes the retrained score distribution has the same spread and does not shift its center. A model update that moves the center would invalidate the margin, which is the reason the slide recommends a fixed commitment period.

**Q5.** A team reports that counterfactual explanations raise perceived fairness from 56% to 62% and quotes a z-test of 2.73. List two conditions the team must meet before it can claim the explanation style causes the change.

> **Answer:** First, the data must come from a real experiment with applicants in each arm, not illustrative data. The Companion labels its numbers illustrative (slide 21). Second, the arms must be randomly assigned and matched on the content they see (the same denial, the same model, the same other information), so that the only difference is the explanation style. The test also needs the planned sample size: about 4,220 per arm to detect a 3-point lift with 80% power, not the 1,000 per arm in the illustration. A significant z-test on a non-random or underpowered comparison does not support a causal claim.

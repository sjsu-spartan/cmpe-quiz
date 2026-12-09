# Partial Dependence Plots (PDP) versus Accumulated Local Effects (ALE)

## Overview

Global explanation methods summarize how a feature affects predictions across a dataset. The partial dependence plot (PDP) fixes one feature at a grid of values and averages the model output over the observed values of the other features. Accumulated local effects (ALE) instead measure how the prediction changes within small intervals of the feature, using only the observations that fall in each interval, and then accumulate those changes. The companion deck (slides 25 to 27) argues that ALE is preferable when features are correlated, because PDP averages over combinations of feature values that may never occur together. The deck cites Apley and Zhu (JRSS-B, 2020) for ALE (reference [B] in the companion deck).

The deck's worked example uses a house-price model with Size and Rooms that move together. The analysis below recomputes the deck's numbers and checks its ALE calculation against the standard estimator. The check changes how the example should be reported.

## Key Concepts

- **PDP.** PDP_j(z) = (1/n) * sum over i of f(z, x_{-j}^(i)). The feature j is set to z for every observation, the model is evaluated, and the outputs are averaged. The average includes combinations of z with the other features' values that may be unrealistic when features are correlated.
- **ALE (standard estimator).** Split the feature's range into intervals. For each interval (z_{k-1}, z_k], take the observations whose feature value falls in the interval. For each, compute f(z_k, others) - f(z_{k-1}, others), using that observation's own values of the other features. Average these local differences within the interval, then accumulate across intervals. The accumulated curve is usually centered to have mean zero.
- **Why the estimator matters.** Each ALE difference uses the other features at values that actually occur with the feature being moved. This avoids extrapolating the model into empty regions of the data.
- **Interval choice.** ALE depends on how the intervals are chosen, typically by quantiles. Too few intervals hide structure, and too many intervals make each local average noisy.
- **PDP under independence.** If the features are independent and the model is additive, PDP and ALE agree up to centering. Correlation and interactions are where they can diverge.
- **Pitfall: the target must be stated.** PDP and ALE answer slightly different questions. PDP estimates the marginal effect of j with the other features averaged over their marginal distribution. ALE estimates the effect of j with the other features taken from the local data. A report should name which quantity it estimates.

### ELI5

A PDP asks, "If every house were this size, with whatever rooms the other houses happen to have, what would the average price be?" That can include houses that are 1,000 square feet with six rooms. An ALE asks, "When a house gets a bit bigger, how much does its price change, using houses that really look like that?"

## Worked Examples

**Setup (slide 26).** The true model is Price = 0.05 * Size + 0.3 * Rooms, in units of $100k, with Size in units of 100 sqft. In the data, Rooms = Size / 5.

| House | Size | Rooms | Price |
|---|---|---|---|
| H1 | 10 | 2 | 1.10 |
| H2 | 15 | 3 | 1.65 |
| H3 | 20 | 4 | 2.20 |
| H4 | 25 | 5 | 2.75 |
| H5 | 30 | 6 | 3.30 |

Each price follows from the formula. For example, H1 gives 0.05 * 10 + 0.3 * 2 = 0.5 + 0.6 = 1.10.

**Step 1. PDP for Size.** PDP(z) averages f(z, r) over the five observed room values {2, 3, 4, 5, 6}, whose mean is 4.

- PDP(10) = 0.05 * 10 + 0.3 * 4 = 1.70
- PDP(30) = 0.05 * 30 + 0.3 * 4 = 2.70
- PDP range = 2.70 - 1.70 = 1.00 (slide 26 and slide 27 code)

**Step 2. Standard ALE for Size.** The intervals are (10, 15], (15, 20], (20, 25], and (25, 30]. Each contains one observation, which is the upper point of the interval, with its own room value.

- Interval (10, 15] uses H2 (rooms 3): f(15, 3) - f(10, 3) = 1.65 - 1.40 = 0.25
- Interval (15, 20] uses H3 (rooms 4): f(20, 4) - f(15, 4) = 2.20 - 1.95 = 0.25
- Interval (20, 25] uses H4 (rooms 5): f(25, 5) - f(20, 5) = 2.75 - 2.50 = 0.25
- Interval (25, 30] uses H5 (rooms 6): f(30, 6) - f(25, 6) = 3.30 - 3.05 = 0.25

Accumulated, the ALE range is 1.00. The local effect is 0.05 * 5 = 0.25 per interval, because Rooms is held at each observation's own value within the difference.

**Step 3. Path difference used on slide 26.** The deck's code (slide 27) takes differences between consecutive observed points, so Rooms changes along with Size in each step. Each step changes f by 0.55 (for example, f(15, 3) - f(10, 2) = 1.65 - 1.10 = 0.55), and four steps give 2.20.

**Step 4. Decomposition of the 2.20.** The path difference contains two parts. Size contributes 0.05 * (30 - 10) = 1.00. Rooms contributes 0.3 * (6 - 2) = 1.20. The total is 2.20. The deck's "true effect" of 2.2 is therefore the effect of moving Size and Rooms together along the data, not the effect of Size alone.

**Step 5. Reading the result.** For this additive model, the PDP and the standard ALE both give 1.00 for Size. The claim on slide 26 that PDP "captures only 1.0 of the true 2.2 effect" depends on counting Rooms' co-movement as part of Size's effect. That is a choice of target, and the report must state it.

## Practice Questions

**Q1.** Compute the PDP range and the standard ALE range for Size in the house example. Show each interval or grid value. Do the two methods agree?

> **Answer:** PDP(10) = 0.05 * 10 + 0.3 * mean(2, 3, 4, 5, 6) = 0.5 + 1.2 = 1.70, and PDP(30) = 1.5 + 1.2 = 2.70, so the range is 1.00. For the standard ALE, each of the four intervals has a local effect of 0.25 (the values are 1.65 - 1.40, 2.20 - 1.95, 2.75 - 2.50, and 3.30 - 3.05), so the accumulated range is 1.00. The two methods agree for this additive model.

**Q2.** Reproduce the deck's path-based value of 2.20 and split it into a Size part and a Rooms part.

> **Answer:** The consecutive differences are 1.65 - 1.10, 2.20 - 1.65, 2.75 - 2.20, and 3.30 - 2.75, each equal to 0.55, so the sum is 2.20. Size's part is 0.05 * (30 - 10) = 1.00, holding Rooms fixed. Rooms' part is 0.3 * (6 - 2) = 1.20. The two parts sum to 2.20, which confirms that the path difference includes both features.

**Q3.** Under what conditions does a PDP mislead, and what does ALE do differently? Give one example from the house data where the PDP's grid includes an unrealistic point.

> **Answer:** A PDP can mislead when features are correlated, because it evaluates the model at combinations that rarely or never occur. In the house data, the PDP at Size = 10 averages over Rooms = 6, which corresponds to a 1,000 sqft house with six rooms, a combination absent from the data. ALE uses only the observed pairs within each interval, so the other features stay near their realistic values. The difference matters most when the model has interactions, because the averaging in a PDP then mixes effects from unrealistic regions.

**Q4.** A slide states that "PDP misses over half the true effect" of Size. Evaluate this claim using the house example. State what it would take for the claim to be true, and what the claim does not show.

> **Answer:** The claim holds only if the "true effect" is defined as the total change along the observed (Size, Rooms) path, which is 2.20. Under the marginal definition, Size's effect with Rooms held fixed is 1.00, and the PDP recovers it exactly. The claim therefore depends on the target. It does not show that the PDP is wrong for the marginal question. A correct statement is that the PDP answers a marginal question and the path-based ALE answers a joint-movement question, and that the two differ by the Rooms contribution of 1.20.

**Q5.** Design a check that a team can run before reporting a PDP or ALE for a correlated feature. Describe the steps and what result would make the team change the plot.

> **Answer:** Compute the PDP and the standard ALE on the same grid, and compare their shapes and ranges. Add a support check: for each PDP grid value, measure the distance from the averaged points to the nearest real observation, or report the share of averaged points outside the observed range of the other features. If many averaged points lie outside the support, or if the PDP and ALE disagree in shape, the team should report the ALE with the stated target and show the support check. The team should also record the interval scheme and the number of intervals, because the ALE result depends on them.

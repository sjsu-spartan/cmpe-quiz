# Attribution Drift Index (ADI)

## Overview

Monitoring a model usually tracks whether its decisions have changed, for example through the approval rate or the score distribution. The Attribution Drift Index asks a different question: has the set of features that drive decisions changed, even when the decision rate has not? The companion deck (slides 20 and 21) defines ADI as the total variation distance between two periods' shares of total absolute attribution across features. The deck presents it as a monitorable number that applies the logic of population drift tests to attribution shares instead of predictions.

ADI is a deck-defined construct (slide 35). It is not a standard metric from the explanation literature. The deck links it to an oversight trigger in its source material: attributions that drift from one month to the next should prompt review.

## Key Concepts

- **Shares.** For a period, compute each feature's attribution magnitude as a fraction of the total absolute attribution, so |phi_j| is divided by the sum of |phi| over all features. The shares for one period sum to 100 percent.
- **Formula.** ADI = 0.5 * sum over features i of |p_i - q_i|, where p_i is last period's share and q_i is this period's share, both in percentage points. The factor 0.5 makes the value equal to half the total absolute change. Because the shares sum to 100 in each period, the half-sum is the total variation distance on a 0 to 100 scale.
- **Range.** ADI is 0 when the shares are identical and 100 when the two periods place all their attribution on disjoint features.
- **Bands (deck).** Below 10 is stable. 10 to 25 is moderate drift, to be monitored. Above 25 is significant drift, to be investigated.
- **Why absolute values.** The deck uses |attribution|, so it measures how much each feature matters, not its direction. A feature that flips from pushing the score up to pushing it down keeps its share, and ADI does not register the flip.
- **Pitfall: normalization.** The formula is valid only when both periods' shares are computed the same way and each sums to 100. Mixing a sum of absolute values in one period with signed values in the other breaks the scale.
- **Pitfall: sampling noise.** Shares estimated from a small number of flagged cases fluctuate from month to month. A band crossing can be noise. The deck does not give sample-size guidance.
- **Pitfall: drift is not cause.** A large ADI shows that the attribution mix changed. It does not show why, and it does not show that the change is unfair or harmful.

### ELI5

ADI measures how much of the model's "reasoning budget" moved from one feature to another between two months. If the budget stays where it was, the number is small. If a new feature suddenly takes a large share, the number is large.

## Worked Examples

**Setup (slide 21).** Shares of total absolute attribution, in percent, for last month (p) and this month (q):

| Feature | Last month (p) | This month (q) | abs(p - q) |
|---|---|---|---|
| DTI | 45 | 30 | 15 |
| Delinquencies | 25 | 20 | 5 |
| Income | 20 | 15 | 5 |
| Credit history length | 10 | 0 | 10 |
| ZipCode (new) | 0 | 35 | 35 |

**Step 1. Check the normalization.** Last month: 45 + 25 + 20 + 10 + 0 = 100. This month: 30 + 20 + 15 + 0 + 35 = 100. Both sum to 100, so the formula applies.

**Step 2. Sum of absolute changes.** 15 + 5 + 5 + 10 + 35 = 70.

**Step 3. ADI.** ADI = 0.5 * 70 = 35.

**Step 4. Band.** 35 is above 25, so the drift is significant and should be investigated. The deck notes that ZipCode's appearance is itself a fairness-audit trigger, because a location variable can act as a proxy for protected attributes. That link needs group-level evidence, which the ADI does not provide.

**Step 5. Reading the result.** The largest single contribution comes from ZipCode (35 of 70 total absolute change). DTI's share fell by 15 points, and credit history length dropped to zero. The number summarizes the reshuffle but does not say which features are fair or unfair.

## Practice Questions

**Q1.** Last month's shares are DTI 40, Delinquencies 30, Income 30. This month's shares are DTI 20, Delinquencies 30, Income 50. Compute ADI and state the band.

> **Answer:** Absolute changes are |40 - 20| = 20, |30 - 30| = 0, and |30 - 50| = 20. The sum is 40, so ADI = 0.5 * 40 = 20. The value is between 10 and 25, which is moderate drift to be monitored.

**Q2.** What is the largest ADI possible, and what pattern of shares produces it? Give a concrete pair of share vectors.

> **Answer:** The maximum is 100. It occurs when the two periods place all attribution on disjoint features. For example, last month DTI = 100 and all others 0, and this month ZipCode = 100 and all others 0. The absolute changes sum to 200, and 0.5 * 200 = 100.

**Q3.** A feature's attribution flips sign between two months, but its absolute share does not change. Explain why ADI does not register this change and propose a companion measurement that would.

> **Answer:** ADI uses absolute attribution, so a flip from +30 to -30 leaves the magnitude share unchanged. The index therefore cannot see a reversal in the direction of effect. A companion measurement would track the signed mean attribution per feature, or the share of cases where the feature pushes the score up, and report the change with its sign.

**Q4.** A team computes ADI monthly from 40 flagged cases. The value moves from 12 to 27 between two months. Explain why this change may be noise, and describe a way to quantify the uncertainty before acting on the band.

> **Answer:** With 40 cases, each feature's share is estimated from a small sample, so the shares fluctuate from month to month even when the underlying mix is unchanged. A bootstrap approach resamples the cases within each month, recomputes the shares and ADI for each resample, and reports an interval for ADI. If the interval for the second month sits wholly above the first month's interval, the change is more likely real. The deck does not give a sample-size rule, so the team should set one before using the bands.

**Q5.** In the slide 21 example, ZipCode gains a 35 percent share. Describe what the reviewer can conclude from the ADI alone, what additional evidence is needed before concluding that the model is unfair, and which steps would collect that evidence.

> **Answer:** The ADI alone shows that the attribution mix changed substantially and that a previously unused feature now carries a large share. It does not show that ZipCode is a proxy for a protected attribute, and it does not show a disparate impact. The reviewer needs group-level outcome and error rates across protected groups, a check of how ZipCode correlates with those groups in the data, and a test of whether the model's decisions differ across groups after accounting for legitimate factors. ADI decides when to start that review. It does not decide the fairness question.

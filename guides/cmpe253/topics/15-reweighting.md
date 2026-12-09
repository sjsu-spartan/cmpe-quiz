# Algorithm 15: Reweighting (Fairness Pre-Processing)

## Overview

Reweighting is a pre-processing technique for mitigating bias in a classifier before any model training happens. Rather than modifying the training algorithm or adjusting decisions after the model has already made predictions, reweighting changes how much each training example "counts" during loss computation by assigning it a weight. The goal is to make the model behave, during training, as if the dataset's groups and outcome labels were statistically independent, even when the raw observed data shows groups and labels are correlated (for example, if one demographic group happens to have a different historical approval rate than another in the training data).

The technique is closed-form: it requires exactly one pass over the data to compute group proportions, label proportions, and observed counts for each (group, label) combination, and then a single division to get each weight. There is no iteration, no search, and no retraining loop required to compute the weights themselves, which makes it computationally cheap and simple to audit compared to iterative or adversarial debiasing methods. The underlying logic is a comparison between what you would "expect" to see in a (group, label) cell if group and label were statistically independent, versus what you actually observed in that cell. If a cell has fewer observed examples than the independence assumption would predict, that cell is under-represented and its weight is set above 1 to boost its influence during training. If a cell has more observed examples than expected, it is over-represented and its weight is set below 1 to shrink its influence.

Once computed, these weights are used to scale the loss contribution of each individual training example according to its (group, label) combination during model training; the model is not retrained in multiple rounds to re-derive the weights, they are fixed ahead of time and applied during the single training pass. Because the technique targets equalizing predicted positive rates (approval rates, in a hiring or lending context) across groups by rebalancing what the model learns from, reweighting is understood as targeting demographic parity: it tries to make the model's eventual positive-prediction rate similar across groups, rather than targeting a metric like equal true-positive rate (which is what post-processing techniques such as threshold bisection target instead).

In an AI threat intelligence and governance context, reweighting is one of the standard, auditable levers for addressing disparate outcomes in models used for consequential decisions (hiring, lending, risk scoring), and understanding its closed-form mechanics is necessary both for implementing it correctly and for being able to explain, during a fairness audit, exactly why a given training example's loss was scaled the way it was.

## Key Concepts

**Formula:**

$$
\begin{aligned}
P(\text{group}) &= \frac{\text{count}(\text{group})}{N} \\
P(\text{label}) &= \frac{\text{count}(\text{label})}{N} \\
\text{Expected} &= P(\text{group}) \times P(\text{label}) \times N \\
w(\text{group}, \text{label}) &= \frac{\text{Expected}}{\text{Observed\_count}}
\end{aligned}
$$

- `P(group)` is the proportion of the full dataset belonging to that group (e.g., Group A out of all N records).
- `P(label)` is the proportion of the full dataset carrying that outcome label (e.g., approved applicants out of all N records), computed independently of group.
- `Expected` is what the count of that specific (group, label) cell "should" be if group and label were statistically independent: multiply the two marginal probabilities together and scale by N.
- `Observed_count` is the actual number of records falling into that specific (group, label) cell in the real dataset.
- The weight is simply Expected divided by Observed: a weight greater than 1 means that cell is under-represented relative to the independence assumption and should be boosted; a weight less than 1 means the cell is over-represented and should be shrunk; a weight of exactly 1 means the cell already matches what independence would predict, requiring no adjustment.
- This is a one-pass, closed-form computation: no iteration is required to compute the weights themselves, only the single training pass that applies them.

## Worked Examples

**Setup:** N = 400 applicants, split into two groups, A and B.

- P(A) = 220/400 = 0.55, P(B) = 180/400 = 0.45.
- Approval rate overall: P(Y = approved) = 155/400 = 0.3875.

**Group A, approved:**
- Observed count = 80 records.
- Expected = P(A) × P(approved) × N = 0.55 × 0.3875 × 400 = 85.25.
- Weight = Expected / Observed = 85.25 / 80 = 1.066 (greater than 1, so this cell is under-represented; boost it during training).

**Group B, approved:**
- Observed count = 75 records.
- Expected = P(B) × P(approved) × N = 0.45 × 0.3875 × 400 = 69.75.
- Weight = Expected / Observed = 69.75 / 75 = 0.93 (less than 1, so this cell is over-represented; shrink it during training).

**At training time:** each individual training record's contribution to the loss function is scaled by the weight corresponding to its own (group, label) combination; a Group A approved applicant's loss is multiplied by 1.066, while a Group B approved applicant's loss is multiplied by 0.93.

## Practice Questions

**Q1.** A dataset has N = 200 records: 120 from Group A and 80 from Group B. Of all 200 records, 50 are labeled "positive" overall. Group A has 20 observed positive records. Compute the weight for the (Group A, positive) cell.

> **Answer:** P(A) = 120/200 = 0.6. P(positive) = 50/200 = 0.25. Expected(A, positive) = 0.6 × 0.25 × 200 = 30.0. Observed(A, positive) = 20. Weight = 30.0 / 20 = 1.5. Since the weight exceeds 1, the (Group A, positive) cell is under-represented relative to statistical independence, so training examples in this cell should be boosted (scaled up) during training.

**Q2.** Using the same dataset as Q1 (N = 200, Group A = 120, Group B = 80, overall positive count = 50), Group B has 30 observed positive records. Compute the weight for the (Group B, positive) cell.

> **Answer:** P(B) = 80/200 = 0.4. P(positive) = 50/200 = 0.25 (same marginal as Q1, since it depends only on the label, not the group). Expected(B, positive) = 0.4 × 0.25 × 200 = 20.0. Observed(B, positive) = 30. Weight = 20.0 / 30 ≈ 0.667. Since the weight is below 1, the (Group B, positive) cell is over-represented, so its training examples should be shrunk (scaled down) during training.

**Q3.** A loan dataset has N = 500 applicants: 300 from Group X and 200 from Group Y. Overall, 100 applicants were approved. Group X has 70 observed approvals. Compute the weight for (Group X, approved).

> **Answer:** P(X) = 300/500 = 0.6. P(approved) = 100/500 = 0.2. Expected(X, approved) = 0.6 × 0.2 × 500 = 60.0. Observed(X, approved) = 70. Weight = 60.0 / 70 ≈ 0.857. The weight is below 1, so this cell is over-represented and should be shrunk during training, meaning Group X's approvals occur more often than the independence assumption would predict.

**Q4.** A hiring dataset has N = 1000: 600 from Group A and 400 from Group B. Overall, 350 candidates were hired. Group A has exactly 210 observed hires. Compute the weight for (Group A, hired) and state what it implies.

> **Answer:** P(A) = 600/1000 = 0.6. P(hired) = 350/1000 = 0.35. Expected(A, hired) = 0.6 × 0.35 × 1000 = 210.0. Observed(A, hired) = 210. Weight = 210.0 / 210 = 1.0. A weight of exactly 1 means this cell is already perfectly consistent with the independence assumption; no reweighting adjustment (boost or shrink) is needed for Group A hires in this dataset.

**Q5.** A credit-scoring dataset has N = 250: 150 from Group C and 100 from Group D. Overall, 120 applicants were approved. Group C has 75 observed approvals and Group D has 45 observed approvals. Compute the weight for both (Group C, approved) and (Group D, approved), and state which group's approved cell gets boosted versus shrunk.

> **Answer:** P(approved) = 120/250 = 0.48 for both calculations (the label marginal does not depend on group).
> For Group C: P(C) = 150/250 = 0.6. Expected(C, approved) = 0.6 × 0.48 × 250 = 72.0. Observed(C, approved) = 75. Weight = 72.0 / 75 = 0.96, which is below 1, so Group C's approved cell is shrunk slightly.
> For Group D: P(D) = 100/250 = 0.4. Expected(D, approved) = 0.4 × 0.48 × 250 = 48.0. Observed(D, approved) = 45. Weight = 48.0 / 45 ≈ 1.067, which is above 1, so Group D's approved cell is boosted.

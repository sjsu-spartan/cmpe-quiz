# Membership Inference Attack

## Overview

Membership inference sits on the privacy side of the AI threat intelligence taxonomy: rather than trying to corrupt a model or evade its predictions, the attacker's goal is to determine whether a specific record was part of the training set in the first place. This matters because training-set membership can itself be sensitive information, for example whether a particular patient's record was used to train a medical diagnosis model, or whether a particular person's data trained a model at all.

The attack works because of an overfitting fingerprint left behind during training. A model overfits to its training data by memorizing specific patterns in it. Members of the training set appeared often during training, so the model becomes very confident about them. Non-members never appeared, so the model assigns them comparatively lower confidence. Membership inference exploits exactly this confidence gap: members typically score higher than non-members under the trained model, and an attacker who only has query access to the model's confidence outputs can use this gap to guess membership.

Operationally, the attack reduces to a simple threshold rule: pick a threshold tau, and classify a record as a "member" if the model's confidence on it is strictly greater than tau, otherwise classify it as "non-member." Comparing these predictions against the true member/non-member labels produces a standard 2x2 confusion matrix, from which accuracy, precision, recall, and F1 can all be computed in the usual way. But a single threshold only tells part of the story, since the attacker could pick different thresholds and get different trade-offs between false positives and false negatives. The "membership advantage" metric, defined as 2 times (AUC minus 0.5), summarizes performance across all possible thresholds at once by using the area under the ROC curve. An AUC of 0.5 means the model's confidence gives no better signal than random guessing, so there is no membership leakage; an AUC of 1.0 means perfect separation between members and non-members, i.e. massive leakage. The membership advantage metric rescales this so that 0 means no attack signal and 1 means a perfect attack, giving a single interpretable number for how much privacy risk a given model exposes.

## Key Concepts

- **What it does:** Determines if a specific record was in the training set by exploiting overfitting: members receive systematically higher model confidence than non-members.
- **Procedure:**
  1. Choose a threshold tau (e.g., 0.5).
  2. Classify as 'member' if model confidence > tau (strict greater-than), else 'non-member'.
  3. Build a confusion matrix from ground truth labels (actual member/non-member) and predictions.
- **Confusion matrix (for threshold tau):**

| True \ Pred | Member (>tau) | Non-member (<=tau) |
|-------------|----------------|---------------------|
| Member      | TP             | FN                  |
| Non-member  | FP             | TN                  |

- **Metrics:**
  - Accuracy = (TP + TN) / N
  - Precision = TP / (TP + FP) ("of flagged members, how many are true members?")
  - Recall = TP / (TP + FN) ("of actual members, how many did we flag?")
  - F1 = 2 x Precision x Recall / (Precision + Recall)
  - Membership Advantage = 2 x (AUC - 0.5), where AUC is the area under the ROC curve at all thresholds
- **Why membership inference works (the overfitting fingerprint):** A model overfits to its training data by memorizing specific patterns. Members appear often during training, so the model becomes very confident about them. Non-members never appeared, so the model assigns them lower confidence. The resulting confidence gap is exactly what the attack exploits. AUC = 0.5 means random guessing (no leakage); AUC = 1.0 means perfect separation (massive leakage).

## Worked Examples

**Worked example from the source:**

- Member confidences: [0.91, 0.87, 0.78, 0.72, 0.65]
- Non-member confidences: [0.58, 0.52, 0.48, 0.41, 0.38]
- At tau = 0.60:
  - Members above threshold: [0.91, 0.87, 0.78, 0.72, 0.65] (all 5), below: none.
    - TP = 5, FN = 0.
  - Non-members above threshold: [0.58] (1), below: [0.52, 0.48, 0.41, 0.38] (4).
    - FP = 1, TN = 4.
  - Accuracy = (5 + 4) / 10 = 0.9.
  - Precision = 5 / 6 = 0.833.
  - Recall = 5 / 5 = 1.0.
- AUC: the ROC sweeps from tau = 1.0 (TP = 0, FP = 0) to tau = 0 (TP = 5, FP = 5). Sorting all confidences in descending order and computing the area under the TP/(TP+FN) vs. FP/(FP+TN) curve gives a typical AUC approximately 0.95.
- Membership Advantage = 2 x (0.95 - 0.5) = 0.9 (strong membership signal).

## Practice Questions

**Q1.** Member confidences are [0.95, 0.83, 0.77, 0.69, 0.60, 0.54] and non-member confidences are [0.66, 0.59, 0.50, 0.44, 0.37, 0.30]. Using threshold tau = 0.62 (strict >), build the confusion matrix and compute accuracy, precision, recall, and F1.

> **Answer:**
> Members above 0.62: [0.95, 0.83, 0.77, 0.69], so TP = 4. Members at or below 0.62: [0.60, 0.54], so FN = 2.
> Non-members above 0.62: [0.66], so FP = 1. Non-members at or below 0.62: [0.59, 0.50, 0.44, 0.37, 0.30], so TN = 5.
> N = 4 + 2 + 1 + 5 = 12.
> Accuracy = (4 + 5) / 12 = 9 / 12 = 0.75.
> Precision = 4 / (4 + 1) = 4 / 5 = 0.80.
> Recall = 4 / (4 + 2) = 4 / 6 = 0.667.
> F1 = 2 x 0.80 x 0.667 / (0.80 + 0.667) = 1.0672 / 1.467 = 0.727.

**Q2.** A membership inference attack reports an AUC of 0.81 on one model and an AUC of 0.35 on a second model. Compute the membership advantage for each, and explain what the second model's result means given that advantage is normally thought of as "how much better than random."

> **Answer:**
> Model 1: Membership Advantage = 2 x (0.81 - 0.5) = 2 x 0.31 = 0.62.
> Model 2: Membership Advantage = 2 x (0.35 - 0.5) = 2 x (-0.15) = -0.30.
> Model 1 shows a strong positive advantage of 0.62, indicating significant membership leakage. Model 2's AUC of 0.35 is below 0.5, which does not mean no leakage; it means the attacker's threshold rule is doing worse than random in the direction originally assumed (member confidence higher than non-member confidence), but an AUC that far from 0.5 still indicates a strong signal, just with the predicted direction flipped (in this case, flagged "non-members" are actually more likely to be true members). Only an AUC at or very near 0.5 corresponds to genuinely no usable signal.

**Q3.** A researcher wants a membership advantage of at least 0.68 to call a leak "severe" in their report. What is the minimum AUC required to reach a membership advantage of exactly 0.68?

> **Answer:**
> Membership Advantage = 2 x (AUC - 0.5) = 0.68.
> Solve for AUC: AUC - 0.5 = 0.68 / 2 = 0.34.
> AUC = 0.5 + 0.34 = 0.84.
> An AUC of 0.84 is the minimum needed to reach a membership advantage of exactly 0.68.

**Q4.** Five member confidences are [0.72, 0.70, 0.68, 0.70, 0.55] and threshold tau = 0.70 is used (strict >). How many of the five members are classified as true positives versus false negatives? Explain why the two 0.70 values do not both land in the same category as the 0.72 value.

> **Answer:**
> Only 0.72 is strictly greater than 0.70, so TP = 1 (just the 0.72 value).
> The remaining four values, [0.70, 0.68, 0.70, 0.55], are all less than or equal to 0.70, so FN = 4.
> The two values exactly equal to 0.70 do not count as true positives because the rule requires strict inequality (confidence > tau), not "greater than or equal to." A confidence exactly at the threshold is treated as a non-member prediction, which is why both 0.70 entries fall into FN rather than TP, consistent with the borderline-case rule that confidence equal to tau goes into the non-member category.

**Q5.** Continuing from Q4, suppose the same threshold tau = 0.70 is applied to four non-member confidences: [0.75, 0.60, 0.45, 0.30]. Using the TP and FN counts from Q4 together with this non-member data, build the full confusion matrix and compute accuracy.

> **Answer:**
> From Q4: TP = 1, FN = 4 (from the 5 members).
> Non-members above 0.70: [0.75], so FP = 1. Non-members at or below 0.70: [0.60, 0.45, 0.30], so TN = 3.
> N = 1 + 4 + 1 + 3 = 9.
> Accuracy = (TP + TN) / N = (1 + 3) / 9 = 4 / 9 = 0.444.
> This relatively low accuracy, driven mainly by the four false negatives among members, shows how a poorly chosen threshold (here, one sitting right at a cluster of member confidences) can substantially weaken the attack's apparent performance even when a real confidence gap exists in the underlying data.

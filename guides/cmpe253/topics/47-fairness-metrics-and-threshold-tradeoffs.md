# Group Error Rates, Selection Rates, and Threshold Trade-offs

## Overview

A screening score can be calibrated for every group and still produce unequal error rates. The Numerical Companion (slides 28 and 29) demonstrates this with a screening example at threshold 0.5. Group A has a higher base rate (29.8%) than group B (15.2%). Precision is similar for both groups, but group A's false positive rate is about 4.3 times group B's, and its flag rate is about 3.8 times higher. The deck uses the example to show that fairness is a choice among metrics, and that the choice is a policy decision for stakeholders and oversight.

This topic extends the disparate-impact formula from topic 19 and the group-level monitoring from topic 46. It uses the identity linking base rate, precision, and false positive rate, which the Companion cites through Chouldechova (2017) [VERIFY].

## Key Concepts

- **Base rate (pi).** The share of cases in a group whose true label is positive. Group A is 29.8% and group B is 15.2% (Companion slide 28).
- **Flag rate (selection rate).** The share of a group that the screen flags. The slide's chart gives 18.0% for group A and 4.7% for group B. These two values, together with the printed FPR and precision, are mutually consistent under the identity below (to rounding), so they are read as the flag rates for each group. The extracted slide text does not give a legend for the bars.
- **False positive rate (FPR).** The share of true negatives that are flagged. Group A 9.4%, group B 2.2%.
- **Precision (positive predictive value, PPV).** The share of flagged cases that are true positives. Group A 63.3%, group B 60.6%.
- **True positive rate (TPR, recall).** The share of true positives that are flagged. Not printed on the slide. It is derived in Worked Example W1.
- **Four-fifths guide.** The slide compares the selection-rate ratio of 0.26 with a "0.8 four-fifths guide." This is a screening heuristic from the slide, and the slide does not attribute it further.
- **Impossibility statement (slide 28).** Different base rates make it impossible to equalize all three of flag rate (or selection), false positive rate, and precision at once. The slide cites Chouldechova (2017).
- **Threshold trade-off (slide 29).** Raising the threshold t lowers false investigations and misses more children at risk. Group-specific thresholds can equalize FPR, but they break the "same score, same treatment" rule.

### The identity used in this topic

For any group with base rate pi, precision PPV, and true positive rate TPR,

FPR = [pi / (1 - pi)] x [(1 - PPV) / PPV] x TPR.

This follows from PPV = pi TPR / (pi TPR + (1 - pi) FPR). With PPV held fixed, FPR is proportional to TPR. With different base rates, equal PPV does not produce equal FPR, which is the mechanism behind the slide's point.

### ELI5

Imagine two classrooms with different numbers of students who really did cheat. If the teacher flags suspicious students with the same accuracy in both rooms, the classroom with more cheaters will have more of its flags be real, while the other room will see more innocent students caught. Equal accuracy among flagged students does not mean equal treatment of innocent students.

### Pitfalls

- **Similar precision is not equal treatment.** Group A and group B have precision of 63.3% and 60.6%, yet the innocent-student error rate differs by 4.3 times.
- **The 0.8 guide is a heuristic.** A ratio of 0.26 falls far below 0.8, but the slide does not claim that the guide establishes a legal or policy standard.
- **Any single threshold trades errors between groups.** Lowering the threshold to reduce the FPR gap moves the errors into the misses column. Slide 29 shows the trade for the threshold sweep.

## Worked Examples

**W1. Derived TPR and FNR from the printed values.** Use the identity above with the printed base rate, precision, and FPR.

- Group A: pi = 0.298, PPV = 0.633, FPR = 0.094. TPR = PPV (1 - pi) FPR / ((1 - PPV) pi) = 0.633 x 0.702 x 0.094 / (0.367 x 0.298) = 0.0418 / 0.1094 = 0.382. FNR = 0.618.
- Group B: pi = 0.152, PPV = 0.606, FPR = 0.022. TPR = 0.606 x 0.848 x 0.022 / (0.394 x 0.152) = 0.0113 / 0.0599 = 0.189. FNR = 0.811.

Check: flag rate for group A = pi TPR + (1 - pi) FPR = 0.298 x 0.382 + 0.702 x 0.094 = 0.114 + 0.066 = 0.180, matching the printed 18.0%. Group B gives 0.152 x 0.189 + 0.848 x 0.022 = 0.0287 + 0.0187 = 0.047, matching 4.7%.

The derived FNR shows that group B's at-risk cases are missed 81% of the time, against 62% for group A. The slide does not print these numbers, so they are derived here.

**W2. Ratios from the printed values.**

- FPR ratio: 9.4 / 2.2 = 4.3. The slide states "4.3x higher for group A."
- Flag-rate (selection) ratio: 4.7 / 18.0 = 0.26, the value the slide prints. Group B's selection rate is 0.26 of group A's.
- Flag-rate ratio A to B: 18.0 / 4.7 = 3.8.

**W3. Checking the identity on group A.** pi / (1 - pi) = 0.298 / 0.702 = 0.4245. (1 - PPV) / PPV = 0.367 / 0.633 = 0.5798. TPR = 0.382. Product = 0.4245 x 0.5798 x 0.382 = 0.0940, which is the printed FPR of 9.4%.

**W4. Matching group B's FPR at group A's precision (derived).** Hold group A's base rate (0.298) and precision (0.633) fixed. Under the identity, FPR is proportional to TPR. Matching group B's FPR of 2.2% requires TPR = 0.022 / 0.094 x 0.382 = 0.089, about 8.9%. Under this constraint, group A's recall would fall from 38% to 9%. This is a derived illustration of the impossibility result, not a result from the slides.

**W5. Threshold trade-off (slide 29).** The slide gives a threshold sweep from 0.1 to 0.9 for FPR and FNR by group, with no numeric values in the extracted text. The qualitative claims are: raising t lowers false investigations, raises misses, and group-specific thresholds can equalize FPR at the cost of the same-score rule. No numbers from this sweep are used in this guide.

## Practice Questions

**Q1.** Group A has precision 63.3% and FPR 9.4%. Group B has precision 60.6% and FPR 2.2%. Explain how precision can be similar while FPR differs by a factor of about 4.3.

> **Answer:** Precision depends on the base rate as well as on the FPR and TPR. Group A's base rate is 29.8%, so more of its cases are true positives, and the flagged set is mostly true positives at a similar precision. The FPR counts flagged innocent cases among true negatives. Group A's negatives are 70.2% of the group, and 9.4% of them are flagged. Group B's negatives are 84.8%, and 2.2% of them are flagged. The two measures condition on different denominators, so equal precision does not produce equal FPR when base rates differ.

**Q2.** A group has base rate 0.20, precision 0.60, and TPR 0.50. Use the identity to compute FPR, then check it by computing the flag rate and precision directly.

> **Answer:** FPR = [0.20 / 0.80] x [(1 - 0.60) / 0.60] x 0.50 = 0.25 x 0.667 x 0.50 = 0.0833, about 8.3%. Direct check: flagged = pi TPR + (1 - pi) FPR = 0.10 + 0.80 x 0.0833 = 0.10 + 0.0667 = 0.1667. Precision = 0.10 / 0.1667 = 0.60, which matches the given value.

**Q3.** The selection-rate ratio in the slide is 0.26. Explain what the ratio measures, why the slide compares it with 0.8, and what the comparison does and does not establish.

> **Answer:** The ratio is the flag rate of group B divided by the flag rate of group A (4.7 / 18.0). It measures how often each group is selected for the screen's action. The slide compares it with the 0.8 four-fifths guide, a heuristic that flags ratios below 0.8 for review. A ratio of 0.26 falls far below that guide. The comparison flags the disparity for investigation. It does not show the cause of the disparity, because the base rates differ, and it does not state a legal or policy conclusion. The same ratio can come from differences in the true need among groups or from measurement error in the labels.

**Q4.** A team proposes a group-specific threshold to equalize the FPR for groups A and B. Name the trade-off that slide 29 identifies, and state which decision the slide assigns to stakeholders and oversight.

> **Answer:** A group-specific threshold can equalize FPR, but it means two people with the same score get different treatment, which breaks the "same score, same treatment" rule. Slide 29 also notes that raising a threshold reduces false investigations and increases misses for children at risk, so any threshold change moves errors from one column to the other. The slide states that this is a policy choice, so it belongs with stakeholders and oversight, not only the data team.

**Q5.** Design a fairness report for a screening score with the group numbers from this topic. State the research question, the metrics the report must show, and one claim the report should not make.

> **Answer:** The research question can be: do groups A and B receive different error burdens at the chosen threshold, and which error burden does the policy accept? The report should show base rate, flag rate, FPR, FNR, and precision for each group, with the derived TPR, and the selection-rate ratio with its four-fifths comparison. It should show the threshold sweep so that the trade-off is visible. It should not claim that the score is fair or unfair in general. The printed numbers show a disparity in FPR and flag rate under one threshold, and the impossibility result means no single threshold can remove every gap at once. Any claim beyond the measured groups and threshold is outside the evidence.

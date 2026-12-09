# Control Patterns, Review Routing, and Cost-Based Thresholds

## Overview

Once a team has an AI system, it must decide who acts on each output. The Deep Dive (slides 12 and 13) sorts control into three patterns: a human approves every decision, a human monitors and can override, or the AI acts with no review. The deck proposes choosing the pattern from impact and uncertainty, and it logs decisions and overrides under all three.

The Numerical Companion (slides 11 to 16) puts numbers on that choice. It counts how many cells of an impact-by-uncertainty grid fall into each pattern, estimates reviewer hours and caught errors under each policy, derives a review threshold from the relative cost of review and of a missed harm, and reports how accuracy improves when the system abstains on its least confident cases.

This topic depends on the interval and calibration material in topic 41, and it feeds the stakeholder and fairness discussions in topics 46 and 47.

## Key Concepts

- **Human-in-the-loop (HITL).** A human must approve every decision. Strong control, slower throughput (Deep Dive slide 12).
- **Human-on-the-loop (HOTL).** The AI acts, and a human monitors with the ability to override. Needs strong monitoring (slide 12).
- **Human-out-of-the-loop (HOOTL).** The AI acts without human review. Highest risk, and needs strong constraints (slide 12).
- **Control score.** Control Score = Impact (1 to 5) x Uncertainty (1 to 5). Score 15 or more maps to HITL, 6 to 14 to HOTL, and below 6 to HOOTL (Deep Dive slide 13). These cut-offs are the deck's rule, not a standard.
- **Grid cell shares.** On the 5 x 5 grid (Companion slide 12), 6 cells (24%) map to in-the-loop, 9 cells (36%) to on-the-loop, and 10 cells (40%) to out-of-the-loop.
- **Floor rule.** For impact 5, the Companion recommends always keeping a human in the loop, rather than relying on the product alone (slide 12).
- **Review threshold from costs.** With a review cost c_review and a missed-harm cost c_harm, a case should be reviewed when its risk score s satisfies s > c_review / c_harm (Companion slide 14). The reason is that an unreviewed case costs c_harm x s in expected harm, which exceeds the review cost when s > c_review / c_harm.
- **Routing rule.** The Deep Dive code (slide 25) takes a score and a confidence interval. It returns ABSTAIN if the interval width exceeds 0.20, AUTO if the score is below 0.35, FLAG if the score is above 0.65, and REVIEW otherwise.
- **Selective prediction.** The coverage-risk curve (Companion slide 16) plots the error rate on the cases the model decides alone against the share of cases it decides.

### ELI5

A smoke detector that rings for every candle wastes everyone's time, and one that stays quiet during a real fire is worse. The threshold on a review queue is the same trade-off. The cost rule says how much a missed harm must weigh before a human should look.

### Pitfalls

- **Grid boundaries are fragile.** Child welfare sits exactly at 15 (Companion slide 12). If the uncertainty estimate drops from 3 to 2, the score falls to 10 and the rule moves the case to on-the-loop. The floor rule removes this sensitivity.
- **The 0.35 band costs more than reviewing everything.** The Companion's cost model gives 1,032.9 units at a threshold of 0.35, against 1,000 units for reviewing every case.
- **Simulation outputs are quoted.** The routing shares and the reviewer-time tables are printed outputs from the slides and were not re-run. The closed-form values in the worked examples were recomputed.

## Worked Examples

**W1. Control score for child welfare (Deep Dive slide 13).** Impact = 5 (life-altering) and Uncertainty = 3 (moderate model confidence). Score = 5 x 3 = 15, which is at or above 15, so the pattern is HITL. With Uncertainty = 2, the score is 10, which is HOTL. The deck's own applied example says the score supplements, and never replaces, clinical judgment.

**W2. Reviewer time, 1,000 decisions a day (Companion slide 11).** Assume 3 minutes per second review, 92 team errors a day, a 60% catch rate, and 40% of errors in the top 15% risk slice.

- Review all: 1,000 x 3 min = 3,000 min = 50 hours. Caught = 92 x 0.60 = 55.2, about 55. Caught per hour = 55 / 50 = 1.1.
- Review top 15%: 150 decisions x 3 min = 450 min = 7.5 hours. Errors in the slice = 0.40 x 92 = 36.8. Caught = 36.8 x 0.60 = 22.1, about 22. Caught per hour = 22 / 7.5 = 2.9.

The top-15% policy catches about 40% of the errors for 15% of the reviewer hours.

**W3. Review hours at 2,000 decisions a day (Companion slide 13).** Assume an 18% AI error rate (360 errors a day), 4 minutes per review, and reviewers who catch half the errors they see.

- In the loop (review all): 2,000 x 4 min = 8,000 min = 133 hours. Uncaught = 360 - 180 = 180.
- On the loop (review flagged 15%, which holds 40% of errors): 300 reviews x 4 min = 20 hours. Errors in flagged set = 144, caught = 72, uncaught = 360 - 72 = 288.
- Out of the loop (1% audit): 20 reviews, about 1.3 hours. Expected audit catches = 0.01 x 360 x 0.5 = 1.8, so uncaught is about 358.

On the loop catches 72 / 180 = 40% of the in-the-loop catches, for 20 / 133 = 15% of the hours.

**W4. Routing decisions (Deep Dive slide 25 code).** The routing order is: width above 0.20 gives ABSTAIN; otherwise score below 0.35 gives AUTO; otherwise score above 0.65 gives FLAG; otherwise REVIEW.

- Score 0.72, interval [0.64, 0.80], width 0.16: not ABSTAIN, not AUTO, score above 0.65, so FLAG.
- Score 0.55, interval [0.30, 0.75], width 0.45: ABSTAIN.
- Score 0.30, interval [0.25, 0.35], width 0.10: AUTO.
- Score 0.50, interval [0.45, 0.55], width 0.10: REVIEW.

**W5. Threshold from costs (Companion slide 14).** Take c_review = 1 and c_harm = 5. The threshold is t* = 1 / 5 = 0.2.

The Companion's cost curve uses a score distribution of Beta(2, 3) (slide 15). Under that assumption, expected cost per 1,000 cases at threshold t is:

- Review cost = 1,000 x P(s > t)
- Missed-harm cost = 5 x 1,000 x E[s x 1{s <= t}]

For Beta(2, 3), P(s > t) = 1 - (6t^2 - 8t^3 + 3t^4), and E[s x 1{s <= t}] = 12 (t^3/3 - t^4/2 + t^5/5).

- At t = 0.20: review cost 819.2, missed-harm cost 115.8, total about 935.0. The slide reports 934.8.
- At t = 0.35: review cost 563.0, missed-harm cost 470.3, total about 1,033.3. The slide reports 1,032.9.

Reviewing every case costs 1,000 units. The 0.35 threshold is therefore worse than reviewing everything under this model. The small differences from the slide values (under 0.5 units) come from the slide's own computation, which is not shown.

## Practice Questions

**Q1.** A decision has impact 4 and uncertainty 4. Which control pattern does the Deep Dive rule assign, and what would change the assignment?

> **Answer:** The score is 4 x 4 = 16, which is at least 15, so the pattern is HITL. The score would fall to 12 (HOTL) if uncertainty dropped to 3, and the assignment changes at a score below 15. The impact-5 floor rule from the Companion keeps a human in the loop for impact-5 decisions regardless of uncertainty, so a team using the floor would not move a child-welfare case to on-the-loop.

**Q2.** A team reviews only the top 20% of 1,000 decisions a day, at 3 minutes per review. Assume the top 20% holds 50% of 92 team errors and reviewers catch 60% of the errors they see. Compute the reviewer hours, the errors caught, and the errors caught per hour.

> **Answer:** Reviews = 200. Time = 200 x 3 = 600 minutes = 10 hours. Errors in the slice = 0.50 x 92 = 46. Caught = 0.60 x 46 = 27.6. Caught per hour = 27.6 / 10 = 2.76. This is lower per hour than the top-15% policy (2.9), but it catches more errors in total (27.6 against 22) for 10 hours instead of 7.5.

**Q3.** Review cost is 2 and missed-harm cost is 10. Compute the review threshold on the risk score. Then compute the threshold if review cost is 1 and missed-harm cost is 4.

> **Answer:** Threshold = c_review / c_harm = 2 / 10 = 0.2. With costs 1 and 4, the threshold is 1 / 4 = 0.25. The rule depends only on the ratio, so doubling both costs does not change the threshold.

**Q4.** The Companion says child welfare sits exactly on the HITL boundary at a score of 15. Explain why a threshold at a boundary is fragile, and describe the fix the Companion proposes.

> **Answer:** A boundary case moves to a different pattern when a single input changes. If better data reduce uncertainty from 3 to 2, the score falls to 10 and the rule allows on-the-loop control. The estimate of uncertainty is itself uncertain, so a small change in the estimate can change the control pattern for a high-impact decision. The Companion's fix is a floor: for impact 5, the team sets the pattern to always in the loop, instead of relying on the product alone (Companion slide 12).

**Q5.** The Companion's routing simulation reports that 22.3% of AUTO cases are high risk, and that 7.6% of all cases are high risk and auto-cleared. Explain how these two numbers relate, and state the fix the slide proposes.

> **Answer:** The AUTO group is 34.2% of all cases. Of those, 22.3% are high risk, so high-risk AUTO cases are 0.342 x 0.223 = 0.076, which is the 7.6% of all cases reported. The second number is the first multiplied by the AUTO share. The slide's proposed fix is to lower the AUTO cut-off or to apply the cost rule from slide 14, which would send the cases with score above 0.2 to review. This guide did not re-run the simulation to measure the effect of that change.

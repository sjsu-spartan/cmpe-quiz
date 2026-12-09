# Trust Calibration, Misuse, Disuse, and the Trust Calibration Score

## Overview

Human-AI teams can fail in two directions. A user can accept AI output that is wrong (misuse), or reject AI output that is right (disuse). The Week 13 Deep Dive (slides 7 to 10) and the Numerical Companion (slides 6 to 9) both treat trust as something to measure against the system's reliability. The decks define trust as a compliance rate, reliability as AI accuracy, and a Trust Calibration Score (TCS) that compares the two.

The Companion then shows a weakness of TCS. Two teams can have similar trust rates and very different error patterns, and the blind team can score higher on TCS while making more errors. The deck responds by reporting a discrimination measure, a minus b, next to TCS. The discrimination measure is a deck proposal, not a standard named metric.

This topic comes before calibration of the scores (topic 41) and before the control patterns that decide how much human review a decision gets (topic 42).

## Key Concepts

- **Misuse (over-reliance).** Users accept AI output even when it is wrong. The Deep Dive (slide 7) calls this automation bias. The slide attributes the framework to Parasuraman and Riley (1997) [VERIFY].
- **Disuse (under-reliance).** Users ignore or override correct AI output, which removes its value (slide 7).
- **Abuse.** Designers or managers deploy automation beyond the conditions it was validated for (slide 7).
- **Trust (deck definition).** The rate at which operators comply with the AI recommendation (Deep Dive slide 8). Compliance means the human decision equals the AI recommendation.
- **Reliability (deck definition).** The AI's actual accuracy on the same cases (Deep Dive slide 8).
- **Trust Calibration Score.** TCS = 1 - |Trust - Reliability|, where 1.0 is perfect calibration (Deep Dive slide 9). TCS is the deck's own score. It is not a standard metric from the literature.
- **Override probabilities (Companion slides 6 and 7).** a = P(override | AI wrong) and b = P(override | AI right). A "blind" team overrides at the same rate in both cases (a = b). A "selective" team overrides mostly when the AI is wrong (a large, b small).
- **Discrimination.** a - b = P(override | AI wrong) - P(override | AI right). A blind team has a - b = 0. The Companion (slide 7) asks that this value be reported beside TCS.
- **Two misuse definitions.** The Deep Dive code (slide 10) computes `misuse_rate` as misuse divided by compliant decisions, which is a conditional rate. The Companion (slide 8) computes misuse as a joint rate over all decisions. A report must state which one it uses before comparing numbers.

Formulas used in this topic:

- Trust = (number of compliant decisions) / n
- Reliability = (number of AI-correct cases) / n
- Override rate = r b + (1 - r) a, where r is AI accuracy
- Joint misuse = P(comply and AI wrong) = (1 - r)(1 - a)
- Joint disuse = P(override and AI right) = r b
- Conditional misuse = P(AI wrong | comply) = joint misuse / trust

### ELI5

Picture a student who copies every answer from a calculator. If the calculator is right 82% of the time, copying every answer looks reasonable, but the student will copy the 18% of wrong answers too. A teacher who only checks whether the student's answers match the calculator sees perfect agreement and misses the errors. TCS has the same blind spot: it checks whether trust and accuracy have similar sizes, not whether the overrides land on the right cases.

### Pitfalls

- **TCS compares two averages.** Two teams with the same trust rate can have different error patterns. Companion slide 7 shows a blind team with TCS 0.98 and a selective team with TCS 0.95. The blind team makes about 2.3 times as many errors.
- **A high TCS can come from offsetting errors.** A team that overrides at random, at a rate equal to the AI error rate, reaches TCS 1.0 with no skill. This example is derived for this guide and does not appear on the slides. See Worked Example W5.
- **Joint and conditional rates differ.** The Companion's 14.3% misuse for the blind team is a share of all decisions. The conditional share for the same team is 18%.

## Worked Examples

**W1. TCS from the Deep Dive table (slide 9).** Reliability is 0.82 in all three rows.

- Over-trust (trust 0.95): TCS = 1 - |0.95 - 0.82| = 1 - 0.13 = 0.87
- Under-trust (trust 0.60): TCS = 1 - |0.60 - 0.82| = 1 - 0.22 = 0.78
- Well-calibrated (trust 0.80): TCS = 1 - |0.80 - 0.82| = 1 - 0.02 = 0.98

TCS is symmetric. It does not say whether the team over-trusts or under-trusts, so the sign of (Trust - Reliability) must be reported alongside it.

**W2. Blind and selective teams (Companion slides 6 and 7), with r = 0.82.**

Blind team (a = b = 0.20):

- Override rate = 0.82 x 0.20 + 0.18 x 0.20 = 0.164 + 0.036 = 0.20
- Trust = 1 - 0.20 = 0.80
- TCS = 1 - |0.80 - 0.82| = 0.98
- Team accuracy = r(1 - b) + (1 - r)a = 0.82 x 0.80 + 0.18 x 0.20 = 0.656 + 0.036 = 0.692
- Discrimination a - b = 0.00

Selective team (a = 0.50, b = 0.05):

- Override rate = 0.82 x 0.05 + 0.18 x 0.50 = 0.041 + 0.090 = 0.131
- Trust = 1 - 0.131 = 0.869
- TCS = 1 - |0.869 - 0.82| = 0.951
- Team accuracy = 0.82 x 0.95 + 0.18 x 0.50 = 0.779 + 0.090 = 0.869
- Discrimination a - b = 0.45

The error rates are 1 - 0.692 = 0.308 for the blind team and 1 - 0.869 = 0.131 for the selective team. Their ratio is 2.35. The slide reports 2.3 times, using simulated error rates of 0.310 and 0.135.

**W3. Misuse for the blind team.** The AI is wrong with probability 0.18, and the blind team complies with the AI when it is wrong with probability 1 - a = 0.80.

- Joint misuse = 0.18 x 0.80 = 0.144 (Companion slide 8 reports 14.3% from simulation)
- Conditional misuse = 0.144 / 0.80 = 0.18

**W4. Disuse for the selective team.** Disuse is overriding when the AI is right, so disuse = r b = 0.82 x 0.05 = 0.041 (slide 8 reports 4.3% from simulation). The selective team's joint misuse is (1 - r)(1 - a) = 0.18 x 0.50 = 0.09.

**W5. Random override reaches TCS 1.0 with no skill (derived for this guide).** Suppose a team overrides at a fixed rate of 0.18 regardless of whether the AI is right.

- Trust = 1 - 0.18 = 0.82, which equals reliability, so TCS = 1.0.
- Accuracy = 0.82 x 0.82 + 0.18 x 0.18 = 0.6724 + 0.0324 = 0.7048, about 70.5%.

A TCS of 1.0 here hides a 12-point accuracy loss against the AI alone (82%).

**W6. Drift example (Companion slide 9).** The slide gives reliability falling from 0.82 to 0.70 over 12 months and trust moving from 0.90 to 0.876. The slide does not state the path between the endpoints. This guide assumes straight-line paths, which gives reliability = 0.82 - 0.01m and trust = 0.90 - 0.002m for month m. Then TCS = 1 - (0.08 + 0.008m). TCS is 0.856 at month 8 and 0.848 at month 9, so the crossing of 0.85 falls in month 9, matching the slide. The assumed linear path is not in the source.

## Practice Questions

**Q1.** The Companion says the blind team has a higher TCS than the selective team but makes more errors. Explain why TCS can give this ranking, and state which additional quantity the deck proposes to report.

> **Answer:** TCS compares only two aggregates, trust (override rate complement) and reliability (AI accuracy). It does not look at which cases were overridden. The blind team overrides at the same rate whether the AI is right or wrong, so its trust equals 0.80 and its gap to reliability (0.82) is only 0.02, which gives TCS 0.98. The selective team overrides mostly when the AI is wrong, so its trust is 0.869 and its gap is 0.049, which gives TCS 0.951. The blind team's accuracy is 69.2% and the selective team's is 86.9%. The deck proposes reporting a - b = P(override | AI wrong) - P(override | AI right) beside TCS. The blind team has a - b = 0 and the selective team has a - b = 0.45, which separates the two teams.

**Q2.** A team has trust 0.70 and AI reliability 0.82. Compute TCS and state whether the team over-trusts or under-trusts. Explain why the sign matters for the intervention.

> **Answer:** TCS = 1 - |0.70 - 0.82| = 1 - 0.12 = 0.88. Trust is below reliability, so the team under-trusts the system and is exposed to disuse. Overriding correct recommendations loses value. TCS alone cannot show this direction, since the same 0.88 would come from an over-trusting team with trust 0.94. The intervention differs: an under-trusting team needs evidence of the system's measured accuracy (for example, Bayesian training, topic 41), while an over-trusting team needs friction and review on high-risk cases.

**Q3.** A log has n = 40 decisions. Thirty decisions are compliant with the AI. Six of the compliant decisions had an AI error. Ten decisions are overrides, and four of those overrides were on cases where the AI was correct. Compute trust, reliability, TCS, the conditional misuse rate used in the Deep Dive code, the joint misuse rate, and the disuse rate. Assume the 40 decisions are all the decisions in the log.

> **Answer:** Trust = 30 / 40 = 0.75. The AI is wrong on the 6 compliant cases and on the 6 overridden cases that were wrong. Overrides = 10, of which 4 were AI-correct, so 6 were AI-wrong. Total AI errors = 6 + 6 = 12, so AI-correct = 28 and reliability = 28 / 40 = 0.70. TCS = 1 - |0.75 - 0.70| = 0.95. Deep Dive `misuse_rate` = 6 / 30 = 0.20. Joint misuse = 6 / 40 = 0.15. Disuse rate = 4 / 40 = 0.10.

**Q4.** Derive why a team that overrides at a constant rate equal to the AI error rate reaches TCS 1.0. Then explain why this result shows that TCS is not sufficient alone.

> **Answer:** Let the override rate be p, independent of AI correctness. Trust = 1 - p. Reliability = r. TCS = 1 - |1 - p - r|. Setting p = 1 - r gives trust = r, so |trust - reliability| = 0 and TCS = 1. Accuracy in this case is r(1 - p) + (1 - r)p = r^2 + (1 - r)^2. With r = 0.82 this is 0.6724 + 0.0324 = 0.7048. The team reaches a perfect TCS while losing about 12 accuracy points against the AI alone. TCS measures agreement between two aggregate rates. It does not measure whether overrides fall on the cases where the AI is wrong, which is what the a - b measure adds.

**Q5.** Design the fields a human-review log must contain so that trust, reliability, TCS, joint misuse, and disuse can all be computed. Name one field that the Deep Dive code needs and that a plain accept or reject log would not contain.

> **Answer:** Each record needs the AI recommendation, the final human decision, and the ground-truth outcome (or a reviewed label) that defines whether the AI was correct. Trust uses the recommendation and the decision. Reliability and the AI-wrong split use the ground truth. The Deep Dive `reliance_metrics` function takes a boolean `ai_correct` per record, so a log without a verified outcome cannot produce reliability, misuse, or disuse. Ground truth often arrives late, which means the metrics are only as current as the labeling process. A record should also include a timestamp and the decision-maker's identifier, so that TCS can be tracked per user or team, as slide 9 recommends.

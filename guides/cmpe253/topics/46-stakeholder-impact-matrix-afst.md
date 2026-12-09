# Stakeholder Impact Matrix and the Allegheny Family Screening Tool Case

## Overview

Technical risk scoring asks how likely a failure is and how bad it would be. The Deep Dive applies the same two-factor logic to people. A stakeholder inventory lists everyone who touches the system, is affected by it, or oversees it. An impact matrix then rates each stakeholder group's benefits and harms on severity and likelihood, and the product becomes a tier that decides where controls go. The deck's closing takeaway puts it this way: stakeholder mapping with severity times likelihood scoring is the same rigor as technical risk scoring, applied to people rather than systems (slide 34).

The case study is the Allegheny Family Screening Tool (AFST), a child-welfare screening tool. The deck uses it to walk through the workflow. This guide states only what the slides state about the tool. The stakeholder ratings are the deck's own judgments, and the slides do not describe how they were elicited.

This topic uses the impact tiers from topic 42 for review routing and the explanation styles from topic 43. Fairness metrics for the same kind of screening decision are in topic 47.

## Key Concepts

- **Impact score (Deep Dive slide 27).** Impact = Severity (1 to 5) x Likelihood (1 to 5). The product ranges from 1 to 25.
- **Tier rule (slide 27).** At least 15 is High, 6 to 14 is Medium, and below 6 is Low. The slide notes this is the same thresholding pattern used for likelihood-by-impact risk scoring elsewhere in the course.
- **Stakeholder mapping workflow (Deep Dive slide 32).** Five steps: (1) inventory at least 8 stakeholders with roles (operator, subject, oversight, support); (2) map impacts by rating benefits and harms with severity and likelihood; (3) propose 3 to 5 design or governance controls aimed at trust, control, and accountability; (4) decide the explanation or recourse style each group needs; (5) report the top risk, the top control, and one evidence signal.
- **Stakeholder outputs (slide 26).** An inventory of who touches the system, who is affected, and who has oversight; an impact map; and design and governance recommendations.
- **AFST facts stated on the slides (slide 29).** A public-sector child-welfare call-screening decision support tool in use since August 2016. It produces a "Family Screening Score" that predicts the likelihood of future involvement or out-of-home placement. High scores may trigger mandatory investigation. Otherwise the score supplements, and never replaces, clinical judgment. The slide cites published case-study literature on development, deployment, and fairness auditing, without a citation in the extracted text.
- **Sensitivity of tiers (Companion slides 26 and 27).** The Companion assumes each rating can move by -1, 0, or +1 with equal chance, clipped to the 1 to 5 range, and reports the chance that each group lands in the High tier.

### ELI5

Imagine rating how much a decision could hurt each person in a family. Some people could be hurt badly and often, some rarely, and the tier tells the team which group needs the most protection. The ratings are guesses that a team can argue about, so the sensible step is to see how much the tier changes when the guesses shift by one point.

### Pitfalls

- **Ratings are judgments.** The 1 to 5 scales are only as good as the people who assigned them. The Companion shows that a one-point disagreement moves some groups across a tier boundary.
- **A score at the boundary is fragile.** Families and children both score exactly 15, which is the High threshold. The Companion recommends treating boundary cases as High for safety (slide 26).
- **Aggregation hides the top risk.** The workflow asks for one top risk, one top control, and one evidence signal. A single number per group is not enough.

## Worked Examples

**W1. Impact tiers for four groups (Deep Dive slide 27).**

| Stakeholder | Severity | Likelihood | Impact | Tier |
|-|-|-|-|-|
| Families / caregivers | 5 | 3 | 15 | High |
| Children | 5 | 3 | 15 | High |
| Call screeners (staff) | 3 | 4 | 12 | Medium |
| Community / advocacy | 3 | 2 | 6 | Medium |

**W2. The AFST inventory (Deep Dive slide 30).** The slide's ratings and tiers, computed with the slide 27 rule:

| Stakeholder | Role | Sev. | Like. | Impact | Tier |
|-|-|-|-|-|-|
| Families / caregivers | Subject | 5 | 3 | 15 | High |
| Children | Subject | 5 | 3 | 15 | High |
| Call screeners | Operator | 3 | 4 | 12 | Medium |
| Investigators | Operator | 3 | 3 | 9 | Medium |
| DHS leadership | Oversight | 2 | 2 | 4 | Low |
| Community / advocacy groups | Affected/Oversight | 3 | 2 | 6 | Medium |
| External auditors | Oversight | 2 | 3 | 6 | Medium |
| IT / data team | Support | 2 | 2 | 4 | Low |

The inventory has eight groups, which meets the "at least 8" requirement in the workflow.

**W3. Risks, controls, and evidence (Deep Dive slide 31).**

- Families: wrongful investigation trigger. Control: human-in-the-loop review of high scores. Evidence: override rate and reviewer rationale logs.
- Screeners: automation bias on borderline scores. Control: confidence bands and training on what the score means. Evidence: TCS tracked per screener or team (topic 40).
- Community: disparate impact across groups. Control: subgroup monitoring and fairness audits. Evidence: slice-level score distributions (topic 47).

**W4. Exact tier probabilities under a one-point rating jitter (Companion slides 26 and 27, derived here).** Each rating moves by -1, 0, or +1 with equal chance (probability 1/3 each), clipped to [1, 5].

- Families: severity is 5 with probability 2/3 (the jittered values 4, 5, and 6 are clipped to 4, 5, and 5) and 4 with probability 1/3. Likelihood is 2, 3, or 4 with equal chance. High requires a product of at least 15. The pairs that reach it are (5, 3), (5, 4), and (4, 4). Probability = P(sev = 5) x P(lik >= 3) + P(sev = 4) x P(lik = 4) = (2/3)(2/3) + (1/3)(1/3) = 5/9, about 56%. The slide reports 56%.
- Screeners (severity 3, likelihood 4): High requires (3, 5), (4, 4), or (4, 5). Each has probability 1/9, for a total of 3/9 = 1/3, about 34%. The slide reports 34%.
- Investigators (severity 3, likelihood 3): High requires (4, 4) only, probability 1/9, about 11%. The slide reports 11%.
- Community (severity 3, likelihood 2): the maximum product is 4 x 3 = 12, so High is impossible. Low (below 6) has probability 4/9, about 44%. The slide reports 45% from simulation.

The lesson on slide 26 follows: families and children are High only about 56% of the time, because their score sits on the boundary.

**W5. Tier rule in code (Deep Dive slide 28).** The code computes impact = severity x likelihood, assigns High if impact >= 15, Medium if impact >= 6, and Low otherwise, then sorts by impact in descending order. The output order is Families/caregivers (15), Children (15), Call screeners (12), Community groups (6). Families and children are tied, so their relative order depends on the stable sort and the input order.

## Practice Questions

**Q1.** A stakeholder has severity 4 and likelihood 4. Give the impact score and the tier, and state whether a one-point increase in likelihood would change the tier.

> **Answer:** Impact = 4 x 4 = 16, which is High (at least 15). A one-point drop in likelihood to 3 gives 4 x 3 = 12, which is Medium. The tier boundary at 15 is therefore one likelihood step away from a change in tier.

**Q2.** Using the rule and the one-point jitter model, what is the probability that a group with severity 5 and likelihood 2 is High? Show the combinations.

> **Answer:** Severity jitters to 4, 5, or 5 (after clipping), so P(sev = 5) = 2/3 and P(sev = 4) = 1/3. Likelihood jitters from 2 to 1, 2, or 3, each with probability 1/3. High needs a product of at least 15. Severity 5 with likelihood 3 gives 15, and severity 4 would need likelihood 4, which the jitter cannot reach from base 2. The probability is P(sev = 5) x P(lik = 3) = (2/3)(1/3) = 2/9, about 22%.

**Q3.** The AFST inventory includes eight stakeholder groups. Explain why the workflow requires at least eight and what goes wrong if the inventory omits oversight or support groups.

> **Answer:** The workflow asks for at least eight groups with roles covering operator, subject, oversight, and support (Deep Dive slide 32). If the inventory omits oversight groups, the impact map has no rows for the people who review the system's behavior across groups. If it omits support groups, the IT and data team's own risks, such as data quality failures that change the score, are not rated. The slide 30 inventory includes DHS leadership, external auditors, and the IT and data team for this reason.

**Q4.** A team proposes a single top control for the Families group: "human review of every high score." Identify the evidence signal the workflow requires, and explain why the choice of signal matters.

> **Answer:** The workflow requires one evidence signal for the top risk (slide 32). The AFST slide pairs the human-in-the-loop review control with override rate and reviewer rationale logs (slide 31). The signal matters because a review step that is never overridden may be a formality. The override rate and rationale logs show whether review changes outcomes, which is what separates a working control from a formal one.

**Q5.** The Companion says families and children score 15, on the High boundary, and are High only about 56% of the time. State what the team should do with a boundary case, and explain the reason in terms of the cost of the two possible errors.

> **Answer:** The Companion recommends treating boundary cases as High for safety (slide 26). The reason is asymmetric cost. Treating a Medium case as High adds review effort and some false alarms. Treating a High case as Medium can leave a family or child with less protection against the wrongful investigation or missed risk the workflow is designed to prevent. The slide does not give a numerical cost for either error, so the asymmetry is a policy judgment for the stakeholders and oversight groups, not a computed result.

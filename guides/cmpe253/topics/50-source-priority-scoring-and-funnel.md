# Source Priority Scoring and the Program Funnel

## Overview

This topic covers how an AI threat intelligence program decides which incoming signal reaches an analyst first. The SentraCorp case in the deck follows one monthly funnel from 12,400 ingested signals to 18 confirmed incidents. Every later metric in the deck (severity, KPIs, PMRI) uses the same counts. Source priority scoring is the first ordering decision in that funnel. It ranks signals by a product of three factors so that the analyst queue is worked from the top.

The deck places this work inside a four-stage program loop: collection, analysis, action, and learning. Scoring belongs to the analysis stage. The deck argues that the outputs of each stage (playbooks, KPIs, reports, control changes) should be repeatable artifacts, so that the program can be audited without depending on one analyst's memory. The priority score is the simplest of the deck's scoring functions. The same product-of-factors shape returns in the severity score, the red-team finding score, and the novel algorithms.

## Key Concepts

- **Program loop (slide 4).** Collection (internal telemetry, external advisories, threat knowledge bases) feeds analysis (score, correlate, triage). Action covers containment, escalation, and evidence capture. Learning closes the loop: postmortems update controls, playbooks, and KPIs.
- **Funnel stages (slide 5).** Signals ingested: 12,400. Alerts after initial filtering: 340 (2.7% of signals). Escalated to formal triage: 85 (25% of alerts). Confirmed incidents: 18 (21% of triaged alerts). The deck's stated signal-to-incident attrition of 99.85% matches 18 / 12,400.
- **Priority score (slide 6).** Priority Score = Reliability (1 to 5) x Relevance (1 to 5) x Recency factor (0.5 to 1.0). Under these ranges the maximum is 5 x 5 x 1.0 = 25.0 and the minimum is 1 x 1 x 0.5 = 0.5. The slide 7 code comment labels reliability "Admiralty-style." The slides do not define what each integer means, so the anchors for scoring should be written down by the program.
- **Multiplicative effect.** Because the score is a product, a low value in any one factor pulls the whole score down in proportion. A signal with reliability 1 cannot score above 5.0, even with relevance 5 and recency 1.0.
- **Low priority is not zero priority.** The anonymous jailbreak claim (score 3.0) is still logged. Its score sets queue position only.
- **Status of the score.** The priority score is an ordering heuristic defined in the deck. It is not a calibrated probability that a signal is a real incident, and the deck does not present it as one.

### ELI5

Each tip gets three grades: how trustworthy the source is, how closely it relates to your system, and how recent it is. Multiply the three grades and sort the tips from highest to lowest. A tip from your own monitoring can outrank a respected outside report, because it is both trustworthy and about your system.

## Worked Examples

**Example 1: Ranking the four signals on slide 6.**

| Signal | Reliability | Relevance | Recency | Score |
|-|-|-|-|-|
| Internal model-eval regression | 5 | 5 | 1.0 | 5 x 5 x 1.0 = 25.0 |
| Sector ISAC report: injection campaign | 3 | 4 | 0.9 | 3 x 4 x 0.9 = 10.8 |
| Vendor disclosure, similar architecture | 4 | 3 | 0.7 | 4 x 3 x 0.7 = 8.4 |
| Anonymous social-media jailbreak claim | 1 | 3 | 1.0 | 1 x 3 x 1.0 = 3.0 |

Sorted in descending order: 25.0, 10.8, 8.4, 3.0. The slide 7 code produces the same order. `sorted(..., reverse=True)` places the largest score first.

**Example 2: Funnel conversion rates.**

- Signal to alert: 340 / 12,400 = 2.74%, reported as 2.7%.
- Alert to escalation: 85 / 340 = 25.0%.
- Escalation to incident: 18 / 85 = 21.2%. The slide's "21% of triaged alerts" uses the 85 escalated alerts as the denominator.
- Signal to incident: 18 / 12,400 = 0.145%. Attrition = 100% - 0.145% = 99.855%, reported as 99.85%.
- Signals that do not become incidents: 12,400 - 18 = 12,382.

**Example 3: Sensitivity check (derived for this guide, not shown on the slides).** If the ISAC report's reliability rose from 3 to 5, its score would be 5 x 4 x 0.9 = 18.0. It would still rank below the internal regression at 25.0. The ordering does not depend on this single input.

## Practice Questions

**Q1.** A new signal has reliability 2, relevance 5, and recency 0.8. Compute its priority score and state its rank among five signals (the four on slide 6 plus this one).

> **Answer:** Score = 2 x 5 x 0.8 = 8.0. Ordered: 25.0 (internal), 10.8 (ISAC), 8.4 (vendor), 8.0 (new signal), 3.0 (anonymous). The new signal ranks fourth of five, just below the vendor disclosure.

**Q2.** The funnel reports 340 alerts, 85 escalated alerts, and 18 confirmed incidents. Compute the escalation rate (escalated / alerts) and the alert-to-incident rate (incidents / alerts). Explain why the slide's 21% figure uses 85 as its denominator.

> **Answer:** Escalation rate = 85 / 340 = 25.0%. Alert-to-incident rate = 18 / 340 = 5.3%. The 21% figure is 18 / 85 = 21.2%. The slide describes what happens after triage, so the base is the triaged (escalated) set of 85 alerts, not the full 340.

**Q3.** Under the ranges on slide 6, what are the maximum and minimum possible priority scores? Show the arithmetic and state what a score outside that range would imply.

> **Answer:** Maximum = 5 x 5 x 1.0 = 25.0. Minimum = 1 x 1 x 0.5 = 0.5. A score above 25.0 or below 0.5 means at least one input is outside the stated ranges, so the input data or the scoring code needs checking.

**Q4.** The internal signal (25.0) outranks the ISAC report (10.8), although the ISAC report is highly relevant (relevance 4 of 5). Decompose the gap into per-factor ratios and explain what the deck means by "direct, high-confidence evidence about your own system."

> **Answer:** The ISAC report's score as a fraction of the internal score is 10.8 / 25.0 = 0.432. This equals the product of the per-factor ratios: reliability 3/5 = 0.6, relevance 4/5 = 0.8, recency 0.9/1.0 = 0.9. 0.6 x 0.8 x 0.9 = 0.432. Reliability contributes the largest reduction. The deck's phrase refers to the combination of high reliability (5) and high relevance (5) to the system that the program defends.

**Q5.** The slide 7 code calls `sorted(signals, key=priority_score, reverse=True)`. Describe the output order if `reverse=True` were removed. Then state what Python's `sorted` does with two signals that have identical scores.

> **Answer:** Without `reverse=True`, the list is in ascending order: 3.0, 8.4, 10.8, 25.0. The lowest-priority signal would be worked first. Python's `sorted` is stable. Signals with equal keys keep their input order in the output, and this holds with `reverse=True` as well.

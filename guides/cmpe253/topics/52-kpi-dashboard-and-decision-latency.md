# KPI Dashboard, Decision Latency, and Evidence Coverage

## Overview

Leaders and auditors check a small set of program metrics every month. The deck names four of them: time to detect (TTD), time to contain (TTC), mean time to respond (MTTR), and the override rate. It also shows two operating checks: whether the approval chain fits inside the containment service-level agreement (SLA), and whether each confirmed incident has a complete evidence bundle. These numbers feed the KPI health component of PMRI (topic 55), so an error here carries into the release gate.

The arithmetic in this topic is simple. The more useful work is checking what each metric measures and what the deck does not define.

## Key Concepts

- **TTD (time to detect).** Slide 27 defines it in use as "Detected 11 min after occurrence (TTD)," so TTD runs from occurrence to detection. The KPI table reports TTD in minutes.
- **TTC (time to contain).** Slide 8 refers to a "time-to-contain SLA" of 4 hours (240 minutes). The KPI table reports TTC in minutes. The slides do not state the exact start and end events for TTC.
- **MTTR.** The slide 13 table reports MTTR in hours. The slides do not define MTTR's start and end events. The name suggests a mean, and the slide 14 code computes `log.mttr_hr.mean()`, so the reported value is a mean of per-incident values.
- **Override rate (slide 13).** Override rate = overridden alerts / triaged alerts. The slide defines an override as an alert "dismissed without action." The deck gives 9 / 85 = 10.6%.
- **Decision latency (slide 8).** Critical path for a high-severity incident = SecOps/IR triage (20 min) + ML engineering validation (45 min) + AI system owner sign-off (30 min) = 95 min. The 4-hour SLA leaves 145 minutes of buffer. The deck argues that owner sign-off should apply only above a severity threshold, because a fixed 30-minute step consumes 50% of a 1-hour low-severity SLA.
- **Evidence coverage (slide 15).** Coverage = complete evidence bundles / confirmed incidents. A bundle is complete if it has logs, inputs (as permitted), model version, decisions made, and a timeline. The target is 95% or higher.
- **Inconsistency in the evidence definition.** Slide 15 lists postmortem sign-off as a missing element (2 of 18), but postmortem is not among the five items in the completeness definition on the same slide. Either the definition or the gap table needs correcting before the metric is reported.
- **Target arithmetic.** At 18 incidents, 17 complete bundles give 94.4%, which is below 95%. Meeting the target at this sample size requires 18 of 18.

## Worked Examples

**Example 1: Averages from the incident log (slides 13 and 14).**

| Incident | TTD (min) | TTC (min) | MTTR (hr) |
|-|-|-|-|
| INC-101 | 8 | 30 | 2.0 |
| INC-102 | 12 | 25 | 1.5 |
| INC-103 | 15 | 45 | 4.0 |
| INC-104 | 20 | 60 | 5.5 |
| INC-105 | 25 | 35 | 3.0 |

- Average TTD = (8 + 12 + 15 + 20 + 25) / 5 = 80 / 5 = 16.0 min
- Average TTC = (30 + 25 + 45 + 60 + 35) / 5 = 195 / 5 = 39.0 min
- Average MTTR = (2.0 + 1.5 + 4.0 + 5.5 + 3.0) / 5 = 16.0 / 5 = 3.2 hr

These match the slide 14 output.

**Example 2: Override rate.** 9 / 85 = 0.1059, reported as 10.6%.

**Example 3: Decision-latency budget.** Critical path = 20 + 45 + 30 = 95 min. Buffer = 240 - 95 = 145 min. For a low-severity incident with a 60-minute SLA, a 30-minute owner step uses 30 / 60 = 50% of the budget, as the slide states.

**Example 4: Evidence coverage.**

- Coverage = 16 / 18 = 88.9%
- Postmortem sign-off gap = 2 / 18 = 11.1%. The slide writes 11%.
- Model version tag gap = 1 / 18 = 5.6%. The slide rounds to 6%.
- Distance to target = 95.0 - 88.9 = 6.1 points.
- At 18 incidents, 17 / 18 = 94.4% does not meet the 95% target.

## Practice Questions

**Q1.** Remove INC-105 from the log. Recompute average TTD, average TTC, and average MTTR for the remaining four incidents.

> **Answer:** TTD: (8 + 12 + 15 + 20) / 4 = 55 / 4 = 13.75 min. TTC: (30 + 25 + 45 + 60) / 4 = 160 / 4 = 40.0 min. MTTR: (2.0 + 1.5 + 4.0 + 5.5) / 4 = 13.0 / 4 = 3.25 hr. The removed incident had above-average TTD and below-average TTC and MTTR, so each average moves in a different direction.

**Q2.** Suppose the override count rises from 9 to 12 out of the same 85 triaged alerts. Compute the new override rate and explain whether the rise should be read as a change in analyst behavior without further data.

> **Answer:** 12 / 85 = 0.1412, or 14.1%. The rate alone does not show why alerts were overridden. A rise could come from more false positives in the filter, changed analyst thresholds, or a different alert mix. The program needs the override reasons, grouped by alert type, before drawing a conclusion.

**Q3.** A team adds a 25-minute review step to the high-severity critical path. Compute the new critical path length and the remaining buffer under the 4-hour SLA.

> **Answer:** New path = 95 + 25 = 120 min. Buffer = 240 - 120 = 120 min. The step uses 25 of the 145 minutes of original buffer. The calculation assumes the step is always on the critical path and that the other step durations are unchanged.

**Q4.** The program has 20 confirmed incidents and wants 95% evidence coverage. Compute how many complete bundles are required, and explain why a single missing bundle matters more at small sample sizes.

> **Answer:** 0.95 x 20 = 19 complete bundles. With 20 incidents, one missing bundle gives 95.0%, which meets the target. Two missing bundles give 90.0%, which does not. At 18 incidents, one missing bundle gives 94.4%, so the target requires zero missing bundles. Small denominators make each incident a large share of the metric.

**Q5.** The mean TTD for the five incidents is 16 minutes, but INC-105 took 25 minutes. Explain what a mean hides in this log, and propose a second statistic the program could report alongside the mean. Use the slide 14 values.

> **Answer:** The mean does not show spread or the slowest case. The sorted TTD values are 8, 12, 15, 20, 25, with a median of 15 minutes and a maximum of 25. Reporting the median alongside the mean, or the maximum with the count of incidents above a stated limit, shows whether a few slow detections are driving the average. The choice of limit is a program decision that the deck does not specify.

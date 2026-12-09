# Algorithm 75: Incident Timing, MTTD and MTTR from Start, Detection, and Resolution Times

## Overview

Algorithm 35 covers the mean, median, and bootstrap interval of mean time to detect (MTTD). The 35-slide companion deck (slide 23) gives both incident response metrics as differences between three timestamps, and it defines each one from its own pair of events. Slide 24 applies the definitions to three logged incidents. This topic sets out the definitions and the arithmetic. It does not repeat the interval methods of Algorithm 35.

The deck calls MTTD a measure of monitoring coverage. It calls MTTR a measure of response effectiveness (slide 23). The deck states the two definitions directly. Algorithm 52 notes that another deck does not define MTTR's start and end events. Check the definition before comparing numbers across sources.

## Key Concepts

- **Start time:** when the problem began. In the deck's log, the start is the time the failure became present, not the time someone reported it.
- **Detection time:** when the team first noticed the problem.
- **Resolution time:** when the problem was resolved.
- **MTTD (slide 23):** MTTD = detection time - start time. It is the detection delay for one incident. The mean over incidents is the average MTTD.
- **MTTR (slide 23):** MTTR = resolution time - detection time. It measures from detection, so it excludes the detection delay. The mean over incidents is the average MTTR.
- **Total exposure:** for one incident, MTTD + MTTR = resolution time - start time. Averaging is linear, so the average total equals average MTTD plus average MTTR. Example 1 uses this as a check.
- **Mean and median:** one long detection delay moves the mean much more than the median. Algorithm 35 describes the same effect for MTTD.
- **Repeated MTTD:** slide 23 says a team that repeats the same MTTD in its next incident has not fixed the monitoring gap.

### ELI5

MTTD is how long a problem sat unnoticed. MTTR is how long it took to fix once someone was looking at it. Add the two, and you get how long users were affected from start to fix.

## Worked Examples

**Example 1, the deck's three logged incidents (slide 24).** All three start at 00:00.

| Incident | Start | Detected | Resolved | MTTD (min) | MTTR (min) | Start to resolve (min) |
|---|---|---|---|---|---|---|
| 1 | 00:00 | 00:45 | 03:15 | 45 | 150 | 195 |
| 2 | 00:00 | 02:10 | 04:00 | 130 | 110 | 240 |
| 3 | 00:00 | 00:20 | 01:50 | 20 | 90 | 110 |

Recomputed values:

- Incident 1: MTTD = 45 - 0 = 45. MTTR = 195 - 45 = 150. Total 195.
- Incident 2: MTTD = 130 - 0 = 130. MTTR = 240 - 130 = 110. Total 240.
- Incident 3: MTTD = 20 - 0 = 20. MTTR = 110 - 20 = 90. Total 110.

Averages:

- Average MTTD = (45 + 130 + 20) / 3 = 65.0 min. This matches the deck.
- Average MTTR = (150 + 110 + 90) / 3 = 116.7 min. This matches the deck.
- Average total = (195 + 240 + 110) / 3 = 181.7 min. This equals 65.0 + 116.7, which confirms the per-incident arithmetic.

**Example 2, median against mean.** The MTTD values are 20, 45, and 130 minutes. The median is 45 min, and the mean is 65 min. The mean is 20 minutes higher, because incident 2 has a detection delay of 130 minutes. A report that says "average MTTD is 65 minutes" hides the fact that two of three incidents were detected within 45 minutes.

**Example 3, what MTTR leaves out.** Average MTTR is 116.7 min. Average exposure from start to resolution is 181.7 min. Reporting MTTR alone leaves out the detection delay, which averages 65 min in this log. The detection delay is also part of the user-facing outage.

**Example 4, a new incident.** Start 14:00, detected 16:30, resolved 17:10.

- MTTD = 16:30 - 14:00 = 150 min.
- MTTR = 17:10 - 16:30 = 40 min.
- Total = 190 min, which equals 150 + 40.

## Practice Questions

**Q1.** An auditor sees MTTD = 65 min and MTTR = 116.7 min for the three incidents in Example 1. The next incident has MTTD = 130 min. Using slide 23's language, what does the repeat suggest about the monitoring control?

> **Answer:** Slide 23 says that an organization that repeats the same MTTD in its next incident has not closed the monitoring gap. A detection delay of 130 min matches incident 2, which is the largest in the log. The postmortem did not produce a durable detection control, or the control does not cover that failure type. The auditor should ask what the postmortem changed in the monitoring rules and whether the next incident was of the same kind.

**Q2.** Explain why the mean MTTR of 116.7 min understates the user-facing exposure in Example 1, and state the figure that does not understate it.

> **Answer:** MTTR starts at detection, so it leaves out the detection delay. The user is affected from the start time, so the relevant figure is start-to-resolution time. For Example 1 the average is 181.7 min. The MTTR of 116.7 min is correct under its definition, but it is a different quantity.

**Q3.** Incident 1 in Example 1 was detected at 00:45. Suppose the detection had been at 00:10 instead, with the resolution still at 03:15. Recompute MTTD, MTTR, and the start-to-resolution time for this incident. Which value changes, and which does not?

> **Answer:** MTTD = 10 min. MTTR = 195 - 10 = 185 min. Start-to-resolution time is still 195 min. The MTTD falls and the MTTR rises by the same 35 min. The total does not change, since it depends only on the start and resolution times. This is why MTTR alone cannot show whether a faster detection helped the user.

**Q4.** Give one reason a team might want the median and the count of incidents reported with the mean MTTD, in addition to the mean itself.

> **Answer:** With three incidents, one long detection delay dominates the mean. The median (45 min) shows the typical case, and the count (3) shows how little data supports the mean. Algorithm 35 uses the same reasoning for the bootstrap interval, which also widens with a small sample.

**Q5.** The start time is often reconstructed after an incident. Name one way an error in the start time changes MTTD, and state which of the three definitions it affects.

> **Answer:** If the recorded start is later than the true start, MTTD is understated, because detection minus a late start is a smaller number. MTTR is not affected, since it is measured from detection to resolution. The total start-to-resolution time is understated as well, because it uses the same start. The team should record the source of each start time, such as an alert log or a user report, so the error can be bounded.

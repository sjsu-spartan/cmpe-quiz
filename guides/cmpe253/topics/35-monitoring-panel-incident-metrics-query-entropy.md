# Algorithm 35: Monitoring Panel, Incident Metrics, and Query-Entropy Signals

## Overview

A monitoring program needs three things beyond a single drift statistic: a way to summarize incident response times that is not dominated by one bad event, a signal for extraction attacks that sweep the input space, and a panel that reads several signals together. The companion deck covers these in three places: incident metrics on slide 20, query entropy on slide 21, and a 60-day panel that combines a score drift, an error drift, PSI, and CUSUM on slides 26 and 27.

The section sits late in the companion because it brings together the methods from Algorithms 31 and 34 and adds two metrics that do not depend on a reference distribution.

## Key Concepts

- **Mean time to detect (MTTD):** the arithmetic mean of detection delays. Sensitive to a single long incident.
- **Median and percentiles:** the median is the 50th percentile. The 90th percentile (p90) uses linear interpolation between the two order statistics that bracket rank 0.9 (n - 1). The deck's reporting rule is to give the median for typical performance and p90 or max for the worst case (slide 20).
- **Bootstrap interval:** resample the incidents with replacement, compute the mean for each resample, and take the 2.5% and 97.5% quantiles. The deck reports [25, 206] minutes for the mean. This is a sampled interval and is not reproduced here.
- **Query entropy:** H = - sum p_i log2(p_i) over the non-empty cells of a histogram. For a 10 x 10 histogram of inputs in [0, 1]^2 there are 100 cells, so H_max = log2(100) = 6.64 bits. The normalized value H / H_max runs from 0 to 1 (slide 21).
- **Extraction signature:** an extraction attacker sweeps the input space to learn the decision boundary, so the normalized entropy of their queries is high. Real users cluster, so their normalized entropy is lower. The deck reports 0.55 for a simulated user and 1.00 for the sweep.
- **Monitoring panel:** several signals read together. The deck's panel pairs an error CUSUM with a score PSI and notes that they detect different failures (slide 27).

### ELI5

Average response time can look fine while one incident takes ten hours. A median plus a high percentile shows both the typical case and the bad tail. Query entropy asks whether the queries look like a spread-out search or a small cluster of normal use.

## Worked Examples

**Example 1, incident metrics (slide 20).** Ten incidents, in minutes to detect: 12, 18, 20, 25, 30, 35, 40, 45, 60, 600. The last one is a silent data-pipeline failure.

- Mean = 885 / 10 = 88.5 minutes.
- Median = (30 + 35) / 2 = 32.5 minutes.
- p90: the rank is 0.9 x (10 - 1) = 8.1, zero-based. The bracketing values are the 9th value (60) and the 10th value (600). p90 = 60 + 0.1 x (600 - 60) = 114.

The mean is dominated by the 600-minute incident, which the deck describes as "the postmortem's real subject." The median reports the typical 32.5 minutes, and p90 reports the tail at 114 minutes.

**Example 2, normalized query entropy (slide 21).** Two toy distributions over four outcomes:

- Counts [70, 20, 8, 2]: p = (0.70, 0.20, 0.08, 0.02). H = 1.23 bits.
- Counts [25, 25, 25, 25]: H = 2.00 bits, the maximum for four outcomes.

For the grid sweep in Lab 7, the thief's points are a 20 x 20 grid with spacing 0.05 on [0, 1]^2. Each axis has 20 points, and a 10-bin partition puts exactly 2 grid points on each axis per bin. That gives 4 grid points in each of the 100 cells, a uniform histogram with H = log2(100), so H / H_max = 1.00. This matches the deck's extraction value and does not depend on the random draw.

The user value of 0.55 comes from 500 Gaussian draws centred near (0.4, 0.5) with standard deviation 0.08. That value is a sampled result.

**Example 3, the 60-day panel (slides 26 and 27).** Score drift starts on day 30 and rises linearly to 0.6 on day 59. Error drift starts on day 35 and rises linearly to 1.5 percentage points on day 59. Lab 8 computes PSI on a 3000-record window each day and a CUSUM on the false-positive rate, with reference value 0.5 and noise standard deviation 0.15 in the standardized units.

- CUSUM on the error series crosses 5 on day 41.
- PSI crosses 0.10 on day 45.

Measured from the error drift onset on day 35, the CUSUM alarm comes six days later, and the PSI alarm comes four days after that. Both are single-run outputs. The lesson on slide 27 is that the error CUSUM reacts to the failure that matters for the decision, and PSI reacts to the input shift, so both belong on the panel.

## Practice Questions

**Q1.** A team reports "mean MTTD is 88.5 minutes" to the risk committee. Rewrite the report so it gives the three quantities that Example 1 supports, and justify the choice.

> **Answer:** Report the median (32.5 minutes) for typical performance, p90 (114 minutes) for the tail, and the maximum (600 minutes) for the worst case, with the mean stated alongside as the value a single incident drives. The mean is still valid as a statistic, but it does not describe a typical incident, and a reader would otherwise assume most incidents take about an hour and a half.

**Q2.** Compute p90 for the sorted list 1, 2, 3, 4, 5, 6, 7, 8, 9, 10 using the linear interpolation in Example 1.

> **Answer:** Rank = 0.9 x 9 = 8.1 (zero-based). The bracketing values are the 9th value (9) and the 10th value (10). p90 = 9 + 0.1 x (10 - 9) = 9.1.

**Q3.** Show that a uniform histogram over 100 cells has normalized entropy 1.00, and explain what this implies for an extraction detector that uses a 10 x 10 grid.

> **Answer:** Each of 100 equally likely cells has p = 0.01, so H = -100 x 0.01 x log2(0.01) = log2(100) = H_max. The normalized entropy is 1.00. A detector that sees values near 1.00 on a 10 x 10 grid has queries spread evenly across the input space, which is the sweep pattern. A value near 0.55 is what the deck reports for clustered user traffic.

**Q4.** Explain why the deck reports the score drift onset (day 30) and the error drift onset (day 35) separately, and what the panel gains from having both.

> **Answer:** The score drift changes the input distribution, which PSI monitors. The error drift changes the relationship between the score and the outcome, which the error CUSUM monitors. An input shift can occur without any error change, and an error change can occur without an input shift. Reading both gives the panel a signal for each failure, and the deck's timeline shows each signal responding to its own driver.

**Q5.** Give one reason the bootstrap interval for mean MTTD ([25, 206] minutes on slide 20) should be reported with the mean, and one reason it is still not a reliable guide for the p90.

> **Answer:** The interval shows that the mean is very uncertain when one incident drives it, which is the point the deck makes. For p90, the bootstrap requires resampling from only 10 incidents, so the tail estimate depends on very few values. A longer incident log, or a stated model of the tail, is needed before a p90 can carry a formal claim.

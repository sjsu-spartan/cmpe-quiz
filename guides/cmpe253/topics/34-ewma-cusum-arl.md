# Algorithm 34: EWMA and CUSUM Control Charts with Average Run Length

## Overview

A Shewhart-style alarm (flag when one reading exceeds a fixed limit) reacts quickly to a large jump and slowly to a small, persistent shift. Control charts with memory fix this. The exponentially weighted moving average (EWMA) and the cumulative sum (CUSUM) both accumulate evidence across days. The companion deck uses them on the false-positive-rate series (slide 17), compares their run lengths (slides 18 and 19), and runs them alongside PSI on a 60-day simulation (slides 26 and 27).

The chart parameters are chosen from a false-alarm budget. The average run length (ARL) states that budget in days, which makes the trade between false alarms and detection delay explicit.

## Key Concepts

- **EWMA recursion:** z_t = lambda x_t + (1 - lambda) z_(t-1). The starting value is z_0 = mu_0. The deck does not state z_0 on slide 17, and the printed values match z_0 = mu_0 = 2.0, so that choice is assumed here.
- **EWMA limit:** the steady-state upper control limit is UCL = mu_0 + L sigma sqrt(lambda / (2 - lambda)). This is the form printed on slide 17. The exact time-varying limit for day t multiplies the variance term by (1 - (1 - lambda)^(2t)) and approaches the steady-state value. Small lambda means longer memory and better detection of slow drift.
- **CUSUM recursion:** c_t = max(0, c_(t-1) + x_t - k), with an alarm when c_t > h. The reference value k is usually set near half the shift to be detected, in sigma units. Lab 6 uses k = 0.5.
- **ARL0:** the expected number of observations until a false alarm when the process is in control. Target ARL0 comes from the false-alarm budget.
- **ARL1:** the expected delay when the process has shifted by the stated amount.
- **Shewhart z-rule:** a single reading flagged when z > 3. Under the standard normal, ARL0 = 1 / (1 - Phi(3)) = 741 (slide 18), and for a 1 sigma shift ARL1 = 1 / (1 - Phi(2)) = 44.0.
- **Lab 6 caveat:** runs are simulated with 400 replications and a cap of 3000 days. A run that does not alarm before the cap is biased low in the average, because a long run is recorded at the cap or dropped, depending on where the append sits. Estimates of ARL0 near the cap are therefore biased low, and with 400 replications the standard error of an ARL0 near 900 is roughly 5%.

### ELI5

The EWMA is a running average that gives recent days more weight. CUSUM keeps a running total of how far the data have sat above a reference, and it resets to zero when the data fall back. Both charts ignore a single noisy day and react when the evidence adds up.

## Worked Examples

**Example 1, EWMA on the false-positive-rate series (slide 17).** Parameters: lambda = 0.3, L = 3, mu_0 = 2.0, sigma = 0.4. Steady-state UCL = 2.0 + 3 x 0.4 x sqrt(0.3 / 1.7) = 2.0 + 0.504 = 2.504.

- Day 1: x = 2.1 (%), z = 0.3 x 2.1 + 0.7 x 2.000 = 2.030, above 2.504? no.
- Day 2: x = 2.3, z = 0.3 x 2.3 + 0.7 x 2.030 = 2.111, above 2.504? no.
- Day 3: x = 2.6, z = 0.3 x 2.6 + 0.7 x 2.111 = 2.258, above 2.504? no.
- Day 4: x = 3.0, z = 0.3 x 3.0 + 0.7 x 2.258 = 2.480, above 2.504? no.
- Day 5: x = 3.4, z = 0.3 x 3.4 + 0.7 x 2.480 = 2.756, above 2.504? ALARM.
- Day 6: x = 3.8, z = 0.3 x 3.8 + 0.7 x 2.756 = 3.069, above 2.504? ALARM.
- Day 7: x = 4.2, z = 0.3 x 4.2 + 0.7 x 3.069 = 3.409, above 2.504? ALARM.

The first alarm is on day 5, which matches slide 17. Carrying full precision through the recursion gives the same alarm days.

**Example 2, reading the ARL table (slides 18 and 19).** Lab 6 output for CUSUM with k = 0.5:

- h = 2: ARL0 = 37, ARL1 (1 sigma shift) = 4.3.
- h = 3: ARL0 = 120, ARL1 = 6.3.
- h = 4: ARL0 = 319, ARL1 = 8.5.
- h = 5: ARL0 = 904, ARL1 = 10.1.

The Shewhart rule with z > 3 has ARL0 = 741 and ARL1 = 44.0. To compare at a matched false-alarm rate, set the Shewhart threshold so ARL0 is about 400. Then z = Phi^(-1)(1 - 1/400) = 2.807, and ARL1 = 1 / (1 - Phi(2.807 - 1)) = 28.3. The deck's statement of about 9 days for CUSUM and about 28 for the z-rule at ARL0 near 400 is consistent with these values. The CUSUM figure of about 9 comes from interpolating between h = 4 and h = 5.

The exact z-rule values are analytic. The CUSUM values are simulated and carry the caveat above.

## Practice Questions

**Q1.** Using the Example 1 table, the day 4 value is z_4 = 2.480. Compute z_5 by hand and confirm the alarm decision.

> **Answer:** z_5 = 0.3 x 3.4 + 0.7 x 2.480 = 1.020 + 1.736 = 2.756. Since 2.756 > 2.504, the chart alarms on day 5.

**Q2.** A team wants the chart to alarm within about 10 days of a 1 sigma persistent shift. Using the ARL1 values in Example 2, pick a CUSUM threshold h and state the false-alarm rate it implies.

> **Answer:** h = 5 gives ARL1 = 10.1, which is close to 10 days, and ARL0 = 904 (about one false alarm every 900 days in control). h = 4 gives ARL1 = 8.5 and ARL0 = 319. Either choice is defensible. The choice should follow the on-call team's false-alarm budget, as slide 19 advises.

**Q3.** Explain why the Lab 6 ARL0 estimate for h = 5 should be treated with caution, and name one change that would make it more reliable.

> **Answer:** With ARL0 near 900 and a cap of 3000 days, a sizable share of in-control runs do not alarm before the cap, and those runs are recorded at the cap or dropped, which biases the mean low. The sampling error with 400 replications is also roughly 5%. Increasing the replication count and removing the cap (or using a longer cap) gives a more reliable estimate.

**Q4.** Show that the EWMA limit on slide 17 is the steady-state value, and explain what the time-varying limit would be at day 1 for these parameters.

> **Answer:** As t grows, (1 - lambda)^(2t) goes to zero, so the time-varying factor (1 - (1 - lambda)^(2t)) tends to 1 and the limit tends to mu_0 + L sigma sqrt(lambda / (2 - lambda)). At t = 1, the factor is 1 - 0.7^2 = 0.51, so the limit is 2.0 + 1.2 x sqrt(0.176 x 0.51) = 2.0 + 1.2 x 0.300 = 2.36. The early limit is tighter, so early alarms are more likely with the exact form. Slide 17 uses the steady-state limit.

**Q5.** The deck says EWMA and CUSUM detect "different" failures in the monitoring panel (slide 27). Using only the chart definitions, explain one case where a CUSUM alarms and an EWMA with the same lambda does not.

> **Answer:** Take a sustained shift of 0.8 sigma with k = 0.5 and h = 5. Each day adds 0.8 - 0.5 = 0.3 to the CUSUM, so ignoring noise and resets the statistic crosses h in about 5 / 0.3 = 17 days. The EWMA is a weighted average whose value rises toward the shifted mean at a rate set by lambda, and its alarm time depends on lambda and L, not on the h used by CUSUM. The two charts can therefore alarm on different days for the same input, which is why the deck watches both.

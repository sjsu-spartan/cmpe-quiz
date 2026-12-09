# Algorithm 33: Robust z-Scores (Median and MAD) for Traffic Anomaly Alerts

## Overview

A rolling z-score flags a day when its value sits more than three standard deviations from the mean of the preceding window. This works on clean traffic. It fails after an attack, because the attack inflates the standard deviation of the next window and hides the follow-up attacks. The companion deck shows this with 8 days of query volumes in which day 8 is an earlier attack (slide 14), and with a 90-day simulation (slides 15 and 16).

The robust version replaces the mean with the median and the standard deviation with the scaled median absolute deviation (MAD). It is the first of the monitoring tools in the companion that tolerates contaminated baselines.

## Key Concepts

- **Classical z:** z = (x - mean) / sd. The deck uses the population standard deviation (`np.std` with ddof = 0). The sample standard deviation (ddof = 1) is larger and gives smaller z-scores.
- **Robust z:** z = (x - median) / (1.4826 x MAD), where MAD = median(|x_i - median|).
- **Why 1.4826:** for Gaussian data, MAD = 0.6745 sigma, so 1.4826 x MAD estimates sigma. The constant is 1 / 0.6745.
- **Breakdown point:** the median and MAD are unaffected by up to 50% of contaminated values (slide 14). One large outlier moves the mean and the standard deviation, but it does not move the median or the MAD by much.
- **Window contamination:** Lab 5 computes each day's statistic from the 14 previous days and excludes the current day. An attack on day t therefore sits in the baselines for days t+1 to t+14.
- **Sigma floor:** a robust scale near zero makes tiny noise look large. Slide 16 recommends a minimum sigma as a floor. The floor value is a design choice.
- **Alert threshold:** the deck uses |z| > 3 in both versions.

### ELI5

The mean and standard deviation are pulled by the biggest value in the list. The median and the typical distance from it are not. A robust z asks "how far from the typical day is today," and the typical day is the middle of the sorted list.

## Worked Examples

**Example 1, the 8-day baseline (slide 14).** Query volumes: 50, 58, 42, 54, 46, 62, 38, 160. Today's value is 98.

- Centre: classical mean = 63.75 (deck 63.8); robust median = 52.0.
- Spread: classical population sd = 37.14 (deck 37.1); robust 1.4826 x MAD = 1.4826 x 8.0 = 11.86.
- Score for 98: classical (98 - 63.75) / 37.14 = 0.92; robust (98 - 52) / 11.86 = 3.88.
- Alert at absolute z above 3: classical no (missed); robust yes.

Step by step for the robust spread: absolute deviations from the median 52 are 2, 6, 10, 2, 6, 10, 14, 108. Their median is (6 + 10) / 2 = 8.0.

Without the 160, the seven other values have a population sd of 8.0. With it, the sd rises to 37.14, and the classical z falls to 0.92. The robust z is unaffected by the size of 160. It only needs to be on the high side of the median.

**Example 2, the 90-day simulation (slides 15 and 16).** The simulation draws Poisson(50) traffic for 90 days and adds attack volumes on days 20, 21, 45, 46, 47, and 70. The detector uses a 14-day window.

- Rolling z: 4 of 6 attacks caught, 1 false alert.
- Robust z: 6 of 6 attacks caught, 2 false alerts.

These are the deck's printed outputs from one run. The Lab 5 code does not state a seed in the slide, and the output depends on the draw order, so these counts are sampled results and not exact rates. The attacks on days 21, 46, and 47 are the follow-up days inside a contaminated window, which is the failure the deck describes.

## Practice Questions

**Q1.** Using the Example 1 baseline, compute the robust z for a value of 60 and state whether it alerts.

> **Answer:** (60 - 52) / 11.86 = 0.67. It does not alert. The value is close to the median.

**Q2.** A reviewer says the robust z is "free" because it never misses an attack. Give a concrete reason this is wrong, using the Lab 5 result.

> **Answer:** The robust detector caught all six attacks and raised two false alerts, while the rolling detector raised one. The robust version trades recall for false positives. The threshold, the window length, and the sigma floor set that trade, and none of them is free.

**Q3.** Explain why the constant 1.4826 is needed, and what happens to the robust z if it is omitted.

> **Answer:** For Gaussian data, the MAD estimates 0.6745 sigma. Dividing by MAD alone would make the scale about 1.48 times too small, so z-scores would be inflated by the same factor and the alert rate would be too high for the threshold of 3.

**Q4.** The classical z for 98 uses the population sd, and the sample sd gives a different value. Compute both for the Example 1 baseline and explain which one the deck uses.

> **Answer:** Population sd = 37.14 and sample sd = sqrt(11035.5 / 7) = 39.71. Classical z with population sd = (98 - 63.75) / 37.14 = 0.92, and with sample sd = 0.86. The deck uses the population sd (ddof = 0, the numpy default). Either value is far below 3, so the conclusion does not change here, but the choice must be stated in the specification.

**Q5.** Propose a window design that keeps a 14-day baseline but resists a two-day attack. Describe what changes and what it costs.

> **Answer:** One option is to exclude days flagged by the detector from the baseline, so an attack does not enter the next window. This keeps the window length and adds a feedback step. The cost is that a real level shift is also excluded until an operator confirms it, which can keep alerts firing on a new normal. A sigma floor and a manual reset rule address that case, and the choice should be recorded.

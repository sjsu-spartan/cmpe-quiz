# Drift Detection with PSI, Accuracy Alarms, and Monitoring Cadence

## Overview

A model that was accurate at deployment can degrade when the inputs change (drift) or when the world changes under it. The Deep Dive treats drift indicators as part of making failure visible (slide 11) and monitoring as part of continuous improvement (slide 5). The Companion (slides 9, 22, 23, and 24) turns monitoring into numbers in four ways: a trend view of trust, reliability, and TCS over 12 months; the Population Stability Index (PSI) for input drift; a binomial alarm rule for accuracy and its false-alarm rate; and the extra harm that a monitoring interval allows before a fix.

The four tools answer different questions. PSI asks whether the inputs have moved. The accuracy alarm asks whether the outputs are still meeting a service level. The cadence calculation asks how often to check. TCS, from topic 40, asks whether humans are still calibrated to the system.

## Key Concepts

- **PSI (Companion slide 22).** PSI = sum over bins i of (a_i - e_i) ln(a_i / e_i), where e_i is the expected share from a reference period and a_i is the observed share. The bins are set on validation data (quintiles in the slide), so each expected share is 0.20.
- **PSI rule of thumb (slide 22).** Below 0.10 is stable, 0.10 to 0.25 means investigate, and above 0.25 means act. These are the slide's conventions. They are not hypothesis tests with stated error rates.
- **Accuracy alarm (slide 23).** The alarm fires when the observed accuracy over a window of n cases falls below the service level objective (SLO). The probability of an alarm is P(alarm) = Phi((SLO - r) / sqrt(r(1 - r) / n)), where r is the true accuracy and Phi is the standard normal CDF.
- **Monitoring cadence (slide 24).** Excess errors = error increase x volume x (detection delay + response time). Detection delay is half the check interval, on average. The slide's example uses an error increase of 7 points (18% to 25%), volume 400 cases a day, and a response time of 1 day.
- **Trust, reliability, and TCS over time (slide 9).** The slide tracks compliance (trust), accuracy (reliability), and TCS over 12 months, with an alert line at TCS = 0.85. Accuracy falls about one point a month, from 0.82 to 0.70, while trust moves from 0.90 to 0.876.

### ELI5

PSI is a comparison of two histograms of the model's scores, one from validation and one from this month. The alarm rule asks whether this month's accuracy is low enough that it is unlikely to be just noise. The cadence calculation counts how many wrong decisions pile up while nobody is looking.

### Pitfalls

- **PSI does not measure harm.** Input drift can be large without a change in accuracy, and accuracy can fall without visible input drift. Both measures are needed.
- **The alarm is sensitive to window size.** A rule that is calibrated for 2,000 cases behaves differently on 500 (Worked Example W2).
- **Labels arrive late.** Accuracy alarms need ground-truth labels. The TCS trend in slide 9 is an early signal because it uses human compliance, which is available sooner. The slide's claim that TCS crosses 0.85 "well before" outcome data would show harm is a claim about this lag.

## Worked Examples

**W1. PSI from quintile shares (Companion slide 22).** The expected share in each quintile is 0.20 from validation. The slide prints the per-bin terms and the total 0.147. The observed shares below are inferred from those printed terms, since the bar chart values are not all legible in the extracted text.

| Bin | Expected | Observed (inferred) | Term |
|-|-|-|-|
| Q1 | 0.20 | 0.10 | (0.10 - 0.20) ln(0.10 / 0.20) = 0.0693 |
| Q2 | 0.20 | 0.14 | (0.14 - 0.20) ln(0.14 / 0.20) = 0.0214 |
| Q3 | 0.20 | 0.20 | 0 |
| Q4 | 0.20 | 0.26 | (0.26 - 0.20) ln(0.26 / 0.20) = 0.0157 |
| Q5 | 0.20 | 0.30 | (0.30 - 0.20) ln(0.30 / 0.20) = 0.0405 |

PSI = 0.0693 + 0.0214 + 0 + 0.0157 + 0.0405 = 0.147. This is above 0.10 and below 0.25, so the rule says investigate. The shares sum to 1.00, which is a check on the inference.

**W2. Alarm false-alarm rate (Companion slide 23).** The SLO is 0.80 and the healthy accuracy is 0.82.

- n = 500: SE = sqrt(0.82 x 0.18 / 500) = 0.0172. z = (0.80 - 0.82) / 0.0172 = -1.16. P(alarm) = Phi(-1.16) = 12.2%. The alarm fires falsely about one time in eight windows.
- n = 2,000: SE = 0.0086. z = -2.33. P(alarm) = 1.0%.
- Broken model at 78%, n = 2,000: SE = 0.0093. z = (0.80 - 0.78) / 0.0093 = 2.16 from the other side, so P(alarm) = Phi(2.16) = 98.5%. The slide reports 98%.

**W3. One-sided bound alternative (derived for this guide).** The slide suggests alarming when the upper confidence bound falls below 0.80. Using a one-sided 95% bound, the upper bound is r-hat + 1.645 x SE.

- Broken model at 78%, n = 500: SE = 0.0185, upper bound = 0.78 + 0.030 = 0.81. The bound is above 0.80, so the rule does not alarm, even though the model is below the SLO.

The bound is conservative. It lowers false alarms but delays detection at small window sizes. The choice depends on which error costs more.

**W4. Monitoring cadence (Companion slide 24).** Extra errors per day = 0.07 x 400 = 28. Detection delay is half the check interval, and the response takes 1 day.

- Daily checks: delay 0.5 day, total 1.5 days, 28 x 1.5 = 42 extra errors.
- Weekly checks: delay 3.5 days, total 4.5 days, 28 x 4.5 = 126.
- Monthly checks: delay 15 days, total 16 days, 28 x 16 = 448.

The slide reports 35 for near real-time monitoring, which implies a delay of about 0.25 day. Moving from monthly to weekly checks cuts the excess from 448 to 126, a reduction of 322 errors.

## Practice Questions

**Q1.** Using the quintile setup from Worked Example W1, compute PSI for this month's shares of 5%, 15%, 20%, 25%, and 35%. Which band does the value fall in?

> **Answer:** Terms: (0.05 - 0.20) ln(0.25) = 0.2079; (0.15 - 0.20) ln(0.75) = 0.0144; 0; (0.25 - 0.20) ln(1.25) = 0.0112; (0.35 - 0.20) ln(1.75) = 0.0839. PSI = 0.317. This is above 0.25, so the rule says act. The largest term comes from the first quintile, where the share fell from 20% to 5%.

**Q2.** A team monitors accuracy on 1,000 cases with SLO 0.80, and the healthy accuracy is 0.82. Compute the probability of a false alarm.

> **Answer:** SE = sqrt(0.82 x 0.18 / 1000) = 0.01215. z = (0.80 - 0.82) / 0.01215 = -1.65. P(alarm) = Phi(-1.65), about 5%. The false-alarm rate falls as n grows, so a window of 1,000 gives a false-alarm rate near the conventional 5% level for this one-sided test.

**Q3.** A model's error rate rises by 5 points on 1,000 cases a day. Compare the excess errors under weekly and monthly checks, with a 2-day response time in both.

> **Answer:** Extra errors per day = 0.05 x 1,000 = 50. Weekly: delay 3.5 days, total 5.5 days, 50 x 5.5 = 275. Monthly: delay 15 days, total 17 days, 50 x 17 = 850. The weekly cadence avoids 575 extra errors in this scenario. The model of delay as half the interval assumes that the drift starts at a uniformly random time within the interval.

**Q4.** The Companion says TCS crosses 0.85 in month 9, "long before outcome data would reveal the harm." Explain why TCS can give an earlier signal than an accuracy alarm, and state the assumption that the claim depends on.

> **Answer:** TCS uses trust, measured as the rate of human compliance, and that rate is available on every decision. An accuracy alarm needs ground-truth labels, which often arrive late or only for a sample. If trust stays flat while accuracy falls, the gap between them widens, which TCS detects before labels confirm the drop. The claim depends on the gap being produced by the drop in accuracy and not by a change in user behavior. It also depends on the labels being delayed. If labels arrive quickly, an accuracy alarm is as early as TCS.

**Q5.** Explain why PSI thresholds of 0.10 and 0.25 should be treated as conventions, and name one additional check a team should run before acting on a PSI alarm.

> **Answer:** The slide gives the bands as a rule of thumb without a sampling distribution, a significance level, or a reference table for different bin counts. A PSI of 0.147 means the team should investigate, but the value alone does not show whether the input change matters for accuracy. An additional check is to compare accuracy or calibration on the drifted slice against the validation slice, which connects PSI to the reliability signals on Deep Dive slide 19.

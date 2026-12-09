# Monte Carlo Incident Count: Funnel Simulation

## Overview

Slide 7 of the W14 deck (CMPE_253_W14_Operationalizing_AI_TI_Numbers_Simulations_Use_Cases.pdf, cited below as "slide N") runs the first of its Monte Carlo simulations. The question is how many confirmed incidents SentraCorp should expect in one month. The simulation starts from the monthly funnel in topic 50: 12,400 signals, 340 alerts, 85 escalations, and 18 incidents. Its output is a spread of monthly incident counts. The deck uses that spread to judge whether a month with 25 incidents is unusual (slide 38, question 1).

Under the deck's stated model, the simulation reduces to a Poisson distribution with mean about 18. The closed form gives the same answers and can be checked by hand, so this topic works the numbers analytically and compares them with the reported simulation output.

## Key Concepts

- **Stated model (slide 7).** Signals per month ~ Poisson(12,400). Each funnel stage passes signals with a Binomial draw at the observed pass rate. The run uses 10,000 simulated months and seed 42. The output is a histogram of incidents per month in bins of 2, with the 26-or-more region shaded.
- **Reported results (slide 7).** Mean 18.0, standard deviation 4.2. 90% of months fall between 11 and 25. 4.7% of months reach 26 or more.
- **Pass rates (slide 5).** Signal to alert: 340 / 12,400 = 2.74%. Alert to triage: 85 / 340 = 25.0%. Triage to incident: 18 / 85 = 21.2%. The three rates multiplied by 12,400 give the expected incident count.
- **Thinning.** If a Poisson count is thinned by keeping each item independently with probability p, the kept items form a Poisson count with mean lambda x p. Applying the funnel's binomial stages in sequence is a chain of such thinnings. The final incident count is therefore Poisson with mean lambda x p1 x p2 x p3. With lambda = 12,400, this mean is about 18.0. The simulation therefore samples from Poisson(18.0).
- **Standard deviation.** A Poisson count has variance equal to its mean, so sd = sqrt(18.0) = 4.24. This matches the deck's 4.2.
- **Band and tail.** For Poisson(18.0), P(X >= 26) = 4.46%, against the reported 4.7%. The integer band 11 to 25 covers 92.5% of months, not exactly 90%. The band 12 to 25 covers 90.05%. The 5th and 95th percentiles are 11 and 25, so the band is the equal-tailed range for these percentiles. Its coverage is 92.5%, which is wider than 90%.
- **Pitfall: the simulation adds no evidence beyond its model.** Under the stated assumptions the Monte Carlo output and the closed form agree. The simulation checks arithmetic. It does not show how real months behave. That requires monthly counts from the program's own log.
- **Pitfall: independence.** Signals from one campaign are often correlated. Correlation makes the variance of a monthly count larger than its mean, so real months leave the 11 to 25 band more often than Poisson predicts. The index of dispersion (variance divided by mean) is 1 under Poisson. Several months of real counts give a quick test of this.
- **Pitfall: rounded inputs.** Using the deck's rounded rate 0.0274 instead of 340 / 12,400 = 0.027419 changes lambda by about 0.04%. The reported statistics do not change at one decimal place.

### ELI5

Each of the 12,400 signals has a very small chance of turning into a confirmed incident. Added up over a month, the count lands near 18 most of the time and moves by about 4 from month to month. A month of 25 is possible. Under the model it happens in about one month in fifteen.

## Worked Examples

**Example 1: Expected incidents from the funnel.**

lambda = 12,400 x (340 / 12,400) x (85 / 340) x (18 / 85) = 18.0

With the deck's rounded rates: 12,400 x 0.0274 = 339.76, then x 0.250 = 84.94, then x 0.212 = 18.007. The deck reports 18.0.

**Example 2: Spread.**

Mean = 18.0. Variance = 18.0. Standard deviation = sqrt(18.0) = 4.24, reported as 4.2.

**Example 3: Closed-form probabilities for Poisson(18.0).**

| Event | Probability |
|-|-|
| X <= 10 | 3.04% |
| X <= 11 | 5.49% |
| X <= 24 | 93.17% |
| X <= 25 | 95.54% |
| X >= 25 | 6.83% |
| X >= 26 | 4.46% |

The 5th percentile is 11, because P(X <= 10) = 3.04% is below 5% and P(X <= 11) = 5.49% is at or above 5%. The 95th percentile is 25, because P(X <= 24) = 93.17% is below 95% and P(X <= 25) = 95.54% is at or above 95%. The interval 11 to 25 covers 95.54% - 3.04% = 92.5%.

**Example 4: Comparison with the reported 4.7%.**

The difference is 4.7 - 4.46 = 0.24 percentage points. For 10,000 runs, the standard error of an estimate near 4.46% is sqrt(0.0446 x 0.9554 / 10,000) = 0.21 percentage points. The gap is about 1.1 standard errors, which is within sampling noise.

**Example 5: A month of 25 (slide 38, question 1).**

P(X = 25) = 2.37%. P(X >= 25) = 6.83%. A single month at 25 sits at the upper edge of the 11 to 25 band. Under independent months, three consecutive months at 25 or more would have probability 0.0683^3 = 0.00032, or about 0.03%. A short run of high months is evidence worth checking against the signal log. One high month is not.

**Example 6: Alert threshold for a 5% false-alarm rate.**

The smallest k with P(X >= k) <= 5% is k = 26. P(X >= 25) = 6.83% is above 5%, and P(X >= 26) = 4.46% is at or below it. An alert at 26 fires in about 4.5% of stable months. The deck's orange region (26 or more) uses this same cut.

**Example 7: Burst effect (derived for this guide, not in the deck).** Suppose incidents arrive in bursts of exactly 2 that are independent across bursts, and burst arrivals are Poisson with mean 9 per month. The monthly mean is still 9 x 2 = 18. The variance is 9 x 2^2 = 36, so the sd is 6.0 and the index of dispersion is 36 / 18 = 2. P(X >= 26) equals P(N >= 13) for N ~ Poisson(9), which is 12.4%. The same mean gives almost three times the tail probability of the independent model.

## Practice Questions

**Q1.** Show that the funnel rates give lambda of about 18, and explain why the final incident count is Poisson when the signal count is Poisson.

> **Answer:** Multiply the three pass rates by 12,400: 12,400 x 0.02742 x 0.25 x 0.2118 = 18.0. If the signal count N is Poisson(lambda_s) and each signal independently becomes an incident with probability q, the number of incidents is Poisson(lambda_s x q). This follows from thinning. Here q = 18 / 12,400 and lambda_s = 12,400, so the mean is 18. If the signal count were fixed at 12,400 instead, the incident count would be Binomial(12,400, 0.00145). Its variance is 18.0 x (1 - 0.00145), about 17.97, so the Poisson description is almost exact at this rate.

**Q2.** The program wants an alert that fires in at most 5% of stable months, and a second alert that fires in at most 1%. Give both integer thresholds under the Poisson(18.0) model and show the tail probabilities that justify them.

> **Answer:** For 5%, the threshold is 26, because P(X >= 25) = 6.83% is above 5% and P(X >= 26) = 4.46% is below it. For 1%, the threshold is 30, because P(X >= 29) = 1.03% is just above 1% and P(X >= 30) = 0.59% is below it. A program that uses these thresholds should state the model, because a real month with correlated signals will cross the thresholds more often than these numbers say (see Q3).

**Q3.** A campaign produces incidents in bursts of two. Explain what happens to the variance and the 26-or-more probability when the monthly mean stays at 18, and state the diagnostic a program would use to detect this pattern in its own data.

> **Answer:** With bursts of size 2 and burst arrivals Poisson(9), the mean is 18 and the variance is 36, so the index of dispersion is 2 rather than 1. The probability of 26 or more rises from 4.46% to 12.4% (Example 7). The diagnostic is the index of dispersion, variance divided by mean, computed over several months of real monthly counts. A value near 1 is consistent with the Poisson model. A value well above 1 says the independence assumption fails and the spread in the deck's histogram understates the real tail.

**Q4.** The deck says "90% of months fall between 11 and 25". Explain why the exact coverage of that integer band is not 90%, and state the band that gives the closest coverage without going below 90%.

> **Answer:** The count is discrete, so no integer band has exactly 90% coverage in general. The band 11 to 25 covers P(X <= 25) - P(X <= 10) = 95.54% - 3.04% = 92.5%. The band 12 to 25 covers 95.54% - 5.49% = 90.05%, which is the closest band that stays at or above 90%. The deck's band is wider than needed to reach 90% and is a conservative description.

**Q5.** Slide 38 asks whether a month with 25 incidents is a trend or noise. Use the model to answer, and state what additional data would change the answer.

> **Answer:** Under Poisson(18.0), P(X >= 25) = 6.83%. A single month at 25 is within the model's normal range, and the event happens about once in fifteen months. One month cannot establish a trend. Three consecutive months at 25 or more would have probability about 0.03% if months were independent, which would be a reason to investigate. The check also requires the index of dispersion from the program's own history, because correlated signals would make a run of high months more likely than the independent model implies.

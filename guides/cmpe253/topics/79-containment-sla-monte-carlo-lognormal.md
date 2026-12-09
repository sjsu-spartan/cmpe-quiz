# Containment SLA Monte Carlo: Lognormal Decision Latency

## Overview

Slide 11 of the W14 deck (cited below as "slide N") runs the second Monte Carlo simulation. It asks whether the program meets its containment service-level agreement (SLA). Topic 52 covers the deterministic version of the same question: the critical path for a high-severity incident is 20 + 45 + 30 = 95 minutes against a 240-minute SLA, leaving 145 minutes of buffer. The simulation adds the variability of each role's latency. It reports how often the critical path exceeds the SLA, and it compares the low-severity case with and without an owner sign-off step.

The deck reports two results from this simulation: a 95th percentile of 147 minutes with a 0.13% breach rate for high severity, and breach rates of 24% and 0.6% for the low-severity 60-minute SLA. This topic states those results with their parameters, recomputes the high-severity tail numerically, and tests a reading of the low-severity case.

## Key Concepts

- **Stated model (slide 11).** Each role's latency is lognormal with means 20, 45, and 30 minutes and coefficient of variation (CV) 0.5. The critical path is the sum of the three role latencies. The run uses 10,000 simulated incidents.
- **Reported results (slide 11).** High severity: mean 95 minutes, 95th percentile 147 minutes, 0.13% past the 240-minute SLA. Low severity against a 60-minute SLA: 24% breach with sign-off, 0.6% without.
- **Lognormal parameters.** For a target mean m and CV c, the log-scale parameters are sigma^2 = ln(1 + c^2) and mu = ln(m) - sigma^2 / 2. With c = 0.5, sigma^2 = ln(1.25) = 0.2231 and sigma = 0.4724. The mean of exp(mu + sigma^2 / 2) is m, so the slide's means are preserved.
- **Variance of a sum.** A lognormal with mean m and CV c has variance (c m)^2. Independent roles add their variances: 10^2 + 22.5^2 + 15^2 = 831.25, so the sum has sd 28.8 minutes.
- **Skew.** The sum is right-skewed. A normal approximation with mean 95 and sd 28.8 gives a 95th percentile of 142.4 and a breach probability near 0.00002%. These are far from the simulated values (Example 2), so the normal approximation should not be used for SLA tails.
- **Status of the low-severity result.** The slide does not state which roles form the low-severity path. Example 4 shows that the reported 24% matches a path made of SecOps triage plus owner sign-off, and the reported 0.6% matches SecOps triage alone. That reading is this guide's inference, not a deck statement. The deck should be asked to confirm it.
- **Deterministic versus probabilistic.** Slide 10 states that a 30-minute sign-off uses 50% of a 60-minute SLA. That is a statement about the mean. With the sign-off path's mean at 50 minutes, the mean already uses 83% of the SLA, and the variability produces a 24% breach rate.
- **Pitfall: the rare-event count.** A 0.13% rate over 10,000 runs is about 13 breaches. At this count, two runs of the same model can differ by several breaches. The deck reports the rate to two decimal places from one run.
- **Limits of the model.** Latencies are assumed independent, the CV is assumed to be 0.5 for every role, and the model has no queueing. A real on-call rotation can hold an incident in a queue before any role starts, which the model does not include.

### ELI5

Three people each take some time to act, and each person's time varies. The total time to contain is the sum. Averages add up cleanly, but the worst cases come from the variability, and the variability is larger for the long steps. A sign-off that looks small on average can still push a short SLA past its limit about one time in four.

## Worked Examples

**Example 1: Lognormal parameters for the three roles.**

| Role | Mean (min) | sigma | mu = ln(m) - sigma^2 / 2 | Single-role sd (0.5 x m) |
|-|-|-|-|-|
| SecOps / IR triage | 20 | 0.4724 | 2.8841 | 10.0 |
| ML engineering | 45 | 0.4724 | 3.6951 | 22.5 |
| AI system owner sign-off | 30 | 0.4724 | 3.2896 | 15.0 |

The sum has mean 95 and variance 100 + 506.25 + 225 = 831.25, so sd = 28.83.

**Example 2: High-severity tail, numerical recomputation (this guide, not the deck's run).**

Convolving the three lognormal densities numerically under the stated parameters gives:

- Mean of the sum: about 95 minutes.
- 95th percentile: 148.0 minutes. The deck reports 147.
- P(T > 240): 0.084%. The deck reports 0.13%.

An independent Monte Carlo of 1,000,000 runs (seed 42, this guide's run) gives the same values: 95th percentile 148.0 and breach rate 0.083%.

The 95th percentile differs by one minute, which is within the noise of a 10,000-run estimate. The breach rate differs more. At 0.084%, the expected count in 10,000 runs is 8.4 breaches. The probability of 13 or more breaches in one run is about 8%. The deck's figure is consistent with the stated model, but it cannot be reproduced exactly from the stated parameters.

**Example 3: Normal approximation versus the simulated tail.**

Normal approximation: z = (240 - 95) / 28.83 = 5.03, so P(T > 240) is about 2.4 x 10^-7, or 0.00002%. The simulated value is 0.084%, about 4,000 times larger. The gap is the right skew of the lognormal sum.

**Example 4: Low-severity 60-minute SLA (inferred paths).**

The deck does not list the low-severity path. Testing the combinations of the three roles against the reported numbers:

| Path (mean) | P(T > 60) |
|-|-|
| SecOps only (20) | 0.52% (analytic, single lognormal) |
| SecOps + owner sign-off (50) | 24.0% (numerical convolution) |
| SecOps + ML engineering (65) | 51% |
| ML + owner sign-off (75) | 68% |
| All three roles (95) | 92% |

Only SecOps alone and SecOps plus owner sign-off match the reported 0.6% and 24%. The 0.6% against 0.52% is within the noise of a 10,000-run estimate (expected 52 breaches, standard error about 7). The reading is consistent with the deck's numbers. The deck should confirm it.

**Example 5: Deterministic check versus simulated breach.**

Sign-off path mean = 20 + 30 = 50 minutes. Mean / SLA = 50 / 60 = 83%. A deterministic check that only compares means passes, because 50 is less than 60. The simulated breach rate is 24%, so one incident in four would miss the 60-minute SLA. This is the reason slide 10's recommendation (sign-off only above a severity threshold) rests on the probabilistic result, not on the mean.

## Practice Questions

**Q1.** Derive the lognormal parameters for a role with mean 30 minutes and CV 0.5, and check that they reproduce the mean.

> **Answer:** sigma^2 = ln(1 + 0.25) = 0.22314, so sigma = 0.47237. mu = ln(30) - 0.22314 / 2 = 3.40120 - 0.11157 = 3.28963. The mean is exp(mu + sigma^2 / 2) = exp(3.28963 + 0.11157) = exp(3.40120) = 30.0. The standard deviation is 0.5 x 30 = 15 minutes.

**Q2.** A reviewer proposes estimating the high-severity breach probability with a normal approximation to the sum. Compute the approximation, compare it with the numerical result, and state the consequence for the decision.

> **Answer:** The normal approximation uses mean 95 and sd 28.83. Its 95th percentile is 142.4 minutes, and P(T > 240) is about 0.00002%. The numerical convolution gives a 95th percentile of 148.0 and P(T > 240) of 0.084%. The normal approximation understates the tail by a factor of several thousand. A program that used it would conclude that the SLA is never breached, which is wrong under the stated model. Tail estimates for right-skewed sums need the convolution or a simulation.

**Q3.** The deck reports 0.13% breaches in 10,000 runs. The numerical value under the stated parameters is 0.084%. Explain why this difference does not by itself show that the deck's code differs from the stated model, and state what a reader should request to resolve it.

> **Answer:** The expected count in 10,000 runs at 0.084% is 8.4. A count of 13 has probability about 8% under the stated model, so the difference is a plausible sampling outcome for a rare event. It does not show a coding error. To resolve it, the reader should request the seed, the random number generator and its version, the exact sampling call for each role, and the number of breaches (not just the rate). Repeating the run with several seeds would show the spread of the rate.

**Q4.** Slide 10 says a 30-minute sign-off uses 50% of a 60-minute SLA. Using the low-severity results, explain why this statement understates the risk, and state a rule a program could adopt that uses the probabilistic result.

> **Answer:** The 50% figure compares a fixed 30-minute step with the SLA. It ignores the other step in the sign-off path (the 20-minute SecOps triage), which brings the mean path to 50 minutes, 83% of the SLA. With CV 0.5, the path breaches the SLA in about 24% of incidents. A program could adopt a rule such as: a path whose simulated breach rate exceeds a stated limit (for example 1%) must either shorten a step or receive a different approval route. The limit is a program decision. The deck does not set one.

**Q5.** List three assumptions in the slide 11 model that a program would need to test before relying on its breach rates, and describe how each could be tested with the program's own data.

> **Answer:** (1) Independence of role latencies. Test with timestamps from past incidents: correlation between consecutive role durations. (2) A CV of 0.5 for every role. Test by computing the sample CV of each role from logs, since sign-off and ML steps may differ. (3) No queueing before the first role starts. Test by measuring the time from alert to first action. If queueing is large, the simulated path understates the time to contain. The deck does not report any of these measurements.

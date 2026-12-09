# Uncertainty Bands, Calibration, and Bayesian Trust Updating

## Overview

A reviewer who sees a single score, such as 0.72, cannot tell whether the number rests on 30 cases or 3,000. The Deep Dive (slide 6) shows the same point estimate becoming an actionable routing decision once a 95% confidence interval is attached. The Numerical Companion (slides 3 to 5 and 10) asks two further questions: how many cases a band needs, and whether the probabilities behind the band are calibrated at all. A band built on miscalibrated probabilities misstates the uncertainty it reports.

The Companion also asks how fast a user can learn the true accuracy of an AI system. A Bayesian view with a uniform prior answers this and shows why short onboarding sessions leave users unable to separate 70% from 90% accuracy.

This topic supplies the numbers that topic 42 uses for routing thresholds and topic 40 uses when it discusses trust.

## Key Concepts

- **Normal-approximation interval for a rate.** The Deep Dive (slide 6) uses 95% CI = point estimate +/- 1.96 x standard error. The Companion (slide 3) writes the full width as 2 x 1.96 x sqrt(p(1 - p)/n).
- **Flag rule with a lower bound.** Deep Dive slide 6 states "Flag: review (lower bound > 0.65)". Case A's lower bound is 0.64, so the printed rule does not flag it. The Companion (slide 3) notes this and states that a flag needs SE at most (0.72 - 0.65)/1.96 = 0.0357. The code on Deep Dive slide 25 flags on the point score (score > 0.65), not on the lower bound. A report should name the rule it uses.
- **Sample size for a target width.** Solving the width formula for n gives n >= (3.92 / w)^2 p(1 - p). For p = 0.72 and width 0.10, this gives n >= 309.8, so 310 cases (Companion slide 3).
- **Calibration.** A model is calibrated when a stated probability of 0.9 corresponds to an event rate of about 0.9 across cases. The Companion (slide 4) plots stated confidence against observed frequency in a reliability diagram.
- **Expected calibration error (ECE).** ECE is the bin-weighted average gap between stated confidence and observed accuracy: ECE = sum over bins b of (n_b / n) |conf(b) - acc(b)|. The Companion's code (slide 5) uses 10 equal-width bins on p.
- **Temperature scaling.** The model's logit z is divided by a single scalar T before the sigmoid, p = sigmoid(z / T). T is chosen to minimize negative log-likelihood. Because the transform is monotone, it does not change the ranking of cases (Companion slide 4).
- **Beta-binomial updating.** With a Beta(1, 1) (uniform) prior and k correct out of n cases, the posterior is Beta(1 + k, 1 + n - k). The posterior mean is (k + 1)/(n + 2), which differs from the observed rate k/n (Companion slide 10).

### ELI5

A single score is like one reading from a bathroom scale. The confidence band says how far the reading could be from the true weight, and calibration says whether the scale is accurate on average. A band from a scale that reads 5 pounds heavy is a tidy, precise, wrong interval.

### Pitfalls

- **Narrow bands can overstate precision.** A narrow interval from the normal approximation can be unreliable when n is small or p is near 0 or 1. The Companion uses the approximation for its examples. The Beta intervals on slide 10 are an alternative for small samples.
- **Temperature is fitted on data.** The Companion's code chooses T by minimizing NLL on the same 20,000 cases used to report ECE. A held-out split is needed to claim that the calibration transfers.
- **ECE depends on binning.** ECE is a weighted average of bin gaps, so the number of bins can change the value.

## Worked Examples

**W1. Case A and Case B (Deep Dive slide 6).** The standard error is 0.04 for both cases.

- Half-width = 1.96 x 0.04 = 0.0784.
- Case A: 0.72 +/- 0.0784 gives [0.642, 0.798], shown as [0.64, 0.80]. The point score is above 0.65, so a score-based rule flags it. The lower bound is below 0.65, so a lower-bound rule does not.
- Case B: 0.55 +/- 0.0784 gives [0.472, 0.628], shown as [0.47, 0.63].

**W2. Sample size for a 0.10 band at p = 0.72.** The width is 2 x 1.96 x sqrt(0.72 x 0.28 / n). Setting it to 0.10 gives sqrt(0.2016 / n) = 0.0255, so n = 0.2016 / 0.000651 = 309.8. The answer is 310 (Companion slide 3). The Companion's takeaway quotes a plus-or-minus 0.05 band as needing about 310 cases.

**W3. Bayesian update after 5 cases (4 right).** The posterior is Beta(1 + 4, 1 + 1) = Beta(5, 2).

- Posterior mean = 5 / 7 = 0.714.
- The 95% credible interval, computed by numerical integration of the Beta(5, 2) density, is [0.359, 0.957]. This matches Companion slide 10.
- The observed rate is 4/5 = 0.80, which is above the posterior mean, because the uniform prior pulls the estimate toward 0.5.

For the Companion's other cases: 20 cases with 17 right gives Beta(18, 4), interval [0.637, 0.946]. 100 cases with 82 right gives Beta(83, 19), interval [0.733, 0.883].

**W4. Calibration gap and ECE (Companion slides 4 and 5).** The slide's reliability diagram shows a stated 0.96 with observed 0.85 (gap 0.11) and a stated 0.04 with observed 0.16 (gap 0.12). The simulation printed by the Companion reports ECE 0.108 before temperature scaling and 0.008 after, with T = 2.00. The simulation is not re-run in this guide, and its output is quoted from the slide.

**W5. Illustrative ECE arithmetic (not from the slides).** Suppose three bins hold 50%, 30%, and 20% of cases with gaps 0.10, 0.02, and 0.20. ECE = 0.5 x 0.10 + 0.3 x 0.02 + 0.2 x 0.20 = 0.05 + 0.006 + 0.04 = 0.096.

## Practice Questions

**Q1.** A case has point estimate 0.80 from n = 100 cases. Compute its 95% interval with the normal approximation, and state whether the Deep Dive's lower-bound rule (lower bound > 0.65) would flag it.

> **Answer:** SE = sqrt(0.80 x 0.20 / 100) = 0.04. Half-width = 1.96 x 0.04 = 0.0784. Interval = [0.722, 0.878], shown as [0.72, 0.88]. The lower bound 0.72 is above 0.65, so the rule flags the case. The point estimate also exceeds 0.65, so both score-based and bound-based rules would flag it.

**Q2.** How many cases are needed for a 95% interval of width at most 0.08 at p = 0.50? Explain why p = 0.50 is a conservative choice for planning.

> **Answer:** Width = 2 x 1.96 x sqrt(p(1 - p)/n) <= 0.08 gives n >= (3.92 / 0.08)^2 x p(1 - p) = 49^2 x 0.25 = 600.25, so 601 cases. The product p(1 - p) is largest at p = 0.5 (value 0.25), so a sample size planned at p = 0.5 covers any true rate, at the cost of extra cases when the rate is far from 0.5.

**Q3.** A user sees 3 correct AI recommendations out of 4 during onboarding. Using a Beta(1, 1) prior, give the posterior distribution and its mean. Explain why the mean differs from the observed 3/4.

> **Answer:** The posterior is Beta(1 + 3, 1 + 1) = Beta(4, 2). Its mean is 4 / 6 = 0.667. The observed rate is 0.75. The uniform prior adds one pseudo-success and one pseudo-failure, which pulls the estimate toward 0.5. The gap shrinks as n grows, since the prior counts become small compared with the data. This is the reason the Companion says a user cannot separate 70% from 90% accuracy after 5 to 20 cases.

**Q4.** A reliability analysis has three bins with shares 50%, 30%, and 20% of cases and calibration gaps 0.10, 0.02, and 0.20. Compute ECE. State which bin contributes most and whether the unweighted average gap would give the same answer.

> **Answer:** ECE = 0.5 x 0.10 + 0.3 x 0.02 + 0.2 x 0.20 = 0.096. The first bin contributes 0.05, the largest single term, because it holds the most cases. The unweighted average gap is (0.10 + 0.02 + 0.20) / 3 = 0.107, which differs from ECE. The weighting by bin size is the reason ECE is preferred for calibration, since it reflects the share of decisions affected by each gap.

**Q5.** A model outputs logit z = 2 for one case. Compute the raw probability and the temperature-scaled probability with T = 2. Explain why temperature scaling does not change which case ranks highest, and state what data T should be fitted on.

> **Answer:** Raw p = sigmoid(2) = 0.881. Scaled p = sigmoid(2 / 2) = sigmoid(1) = 0.731. The sigmoid is strictly increasing, and dividing all logits by the same positive T preserves their order, so the ranking is unchanged. Only the probabilities move. T should be fitted on a validation set that is separate from the test set used to report calibration. The Companion's code fits T on the same data it reports ECE on, which is a leakage risk for any claim about transfer.

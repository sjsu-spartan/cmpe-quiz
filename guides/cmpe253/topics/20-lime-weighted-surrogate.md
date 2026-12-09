# LIME: Locally Weighted Surrogate Model

## Overview

LIME (Local Interpretable Model-agnostic Explanations) explains one prediction of a black-box model. It samples inputs near the instance of interest, asks the black box for its outputs on those inputs, and fits a simple model to those outputs with weights that favor inputs close to the instance. The coefficients of that simple model are the explanation. The method needs only query access to the model, so it is post-hoc and model-agnostic. In the Week 10 framing it is a local tool: it answers "why this applicant?" and says little about the model as a whole.

The companion deck uses one loan-denial case. The applicant has debt-to-income ratio (DTI) 0.52 and a black-box denial probability f(x) = 0.78. The deck fits a weighted linear surrogate over five perturbed DTI values and reads the slope as the local attribution (slides 4 to 7). The fitted surrogate's gap from the black box at x becomes the fidelity input to the Explanation Assurance Score (topic 23 of this set).

The main limitation is that the surrogate approximates the black box only near x. The deck's own check leaves a 0.061 gap at the instance itself, so even the local fit is not exact.

## Key Concepts

- **Objective.** The deck writes the surrogate as the g that minimizes the sum, over perturbed samples z, of pi_x(z) times (f(z) - g(z))^2, where pi_x(z) is a proximity weight and g is a simple local model. Standard LIME (Ribeiro, Singh, and Guestrin, KDD 2016; not in the companion's reference list, so mark it [VERIFY] before citing) also adds a complexity penalty on g to keep the explanation sparse. The one-feature example in the deck needs no sparsity penalty, so the omission does not change its numbers.
- **Steps.** (1) Choose instance x. (2) Perturb x to create neighbors z. (3) Query f at each z. (4) Weight each neighbor by its proximity to x. (5) Fit a weighted least-squares surrogate g.
- **Closed form for one feature.** Let sw = sum of w_i, swx = sum of w_i x_i, swy = sum of w_i y_i, swxy = sum of w_i x_i y_i, and swxx = sum of w_i x_i^2. Then

  b1 = (sw * swxy - swx * swy) / (sw * swxx - swx^2)

  b0 = (swy - b1 * swx) / sw

  These are the formulas in the deck's code on slide 6.
- **Reading the slope.** b1 is the local attribution. Near x, a 0.10 increase in DTI changes the surrogate output by about 0.10 times b1.
- **Fidelity gap.** The surrogate does not have to reproduce f(x). The gap |f(x) - g(x)| measures local fidelity. It is a diagnostic, not a pass or fail test on its own.
- **Weights are a design choice.** The slope depends on the proximity kernel and on how perturbations are drawn. The deck labels its weights as illustrative. A report should state the kernel, the perturbation scheme, the number of samples, and the random seed.
- **Pitfall: one distant point can move the slope.** Points with small weight still enter the sums. A point far from x can change b1 more than its weight suggests when the other weights are close to zero.
- **Pitfall: linear fit over a nonlinear region.** A straight line can match a black box well over a short range and poorly over a wider one. The explanation is only as good as the neighborhood it was fit on.

### ELI5

LIME takes one applicant, makes a handful of slightly different copies of that applicant, asks the model what it thinks of each copy, and draws the best straight line through those answers. Copies that look most like the real applicant count the most. The slope of the line is the explanation, and it only describes the model near that one applicant.

## Worked Examples

**Setup (slide 5).** Instance x has DTI = 0.52 and f(x) = 0.78. Five perturbed neighbors and their illustrative weights:

| DTI (z) | f(z) | Weight w |
|---|---|---|
| 0.30 | 0.35 | 0.5 |
| 0.40 | 0.50 | 0.8 |
| 0.52 (= x) | 0.78 | 1.0 |
| 0.60 | 0.85 | 0.9 |
| 0.70 | 0.95 | 0.6 |

**Step 1. Weighted sums.**

- sw = 0.5 + 0.8 + 1.0 + 0.9 + 0.6 = 3.8
- swx = 0.5(0.30) + 0.8(0.40) + 1.0(0.52) + 0.9(0.60) + 0.6(0.70) = 0.15 + 0.32 + 0.52 + 0.54 + 0.42 = 1.95
- swy = 0.5(0.35) + 0.8(0.50) + 1.0(0.78) + 0.9(0.85) + 0.6(0.95) = 0.175 + 0.40 + 0.78 + 0.765 + 0.57 = 2.69
- swxy = 0.0525 + 0.16 + 0.4056 + 0.459 + 0.399 = 1.4761
- swxx = 0.045 + 0.128 + 0.2704 + 0.324 + 0.294 = 1.0614

**Step 2. Slope.**

b1 = (3.8 * 1.4761 - 1.95 * 2.69) / (3.8 * 1.0614 - 1.95^2) = (5.60918 - 5.2455) / (4.03332 - 3.8025) = 0.36368 / 0.23082 = 1.5756, which the deck rounds to 1.576.

**Step 3. Intercept.**

b0 = (2.69 - 1.576 * 1.95) / 3.8 = (2.69 - 3.0732) / 3.8 = -0.1008, which rounds to -0.101.

**Step 4. Fit at x and fidelity gap.**

f_hat(0.52) = -0.101 + 1.576 * 0.52 = 0.719. Gap = 0.78 - 0.719 = 0.061.

**Step 5. Local reading.**

Near x, each 0.10 of DTI adds about 1.576 * 0.10 = 0.158 to the DENY score. The slope applies to the 0.30 to 0.70 neighborhood that was sampled, not to DTI in general.

## Practice Questions

**Q1.** Using the five points in the worked example, verify sw = 3.8 and swx = 1.95. Then compute b1 from the closed form and show each intermediate product.

> **Answer:** sw = 0.5 + 0.8 + 1.0 + 0.9 + 0.6 = 3.8. swx = 0.15 + 0.32 + 0.52 + 0.54 + 0.42 = 1.95. The products w_i x_i y_i are 0.0525, 0.16, 0.4056, 0.459, and 0.399, summing to swxy = 1.4761. The products w_i x_i^2 are 0.045, 0.128, 0.2704, 0.324, and 0.294, summing to swxx = 1.0614. Then b1 = (3.8 * 1.4761 - 1.95 * 2.69) / (3.8 * 1.0614 - 1.95^2) = 0.36368 / 0.23082 = 1.5756, or 1.576 after rounding.

**Q2.** Change the weight at x from 1.0 to 0.2 and keep the other four weights. Recompute b1 and b0. Did the slope move by more than the rounding precision the deck uses?

> **Answer:** With the new weights, sw = 3.0, swx = 1.534, swy = 2.066, swxy = 1.1516, and swxx = 0.8451. Then b1 = (3.0 * 1.1516 - 1.534 * 2.066) / (3.0 * 0.8451 - 1.534^2) = 0.2856 / 0.1821 = 1.569 (1.5686 unrounded), and b0 = (2.066 - 1.5686 * 1.534) / 3.0 = -0.113. The slope falls from 1.576 to about 1.569, a change of about 0.007, which is well above the 0.001 rounding the deck uses. The change is small here because the point at x is one of five samples and the other four weights are unchanged. A report should still list the weight scheme, since the coefficients change when the scheme changes.

**Q3.** The fidelity gap at x is 0.061. Explain why this number alone does not show that the explanation is correct, and why it does not show that it is wrong. Name one further check that could inform the judgment.

> **Answer:** A gap of 0.061 means the linear surrogate reproduces f(x) to within about 8 percent of the black-box value (0.061 / 0.78 is about 7.8 percent). That is consistent with a good local fit, but it does not show that the coefficients are stable across seeds or that the slope describes the model beyond the sampled points. Stability across reruns (topic 22) and the deletion-based faithfulness test (topic 22) address those questions. The fidelity term in the EAS (topic 23) combines the gap with those checks.

**Q4.** A second analyst reruns LIME on the same applicant with a wider kernel and obtains a DTI slope of +2.0 instead of +1.576. Is this a contradiction? What must the report state so that a reader can interpret the two numbers?

> **Answer:** Not by itself. LIME's slope is a local quantity that depends on the kernel and on the sampled neighborhood, so two valid settings can yield different slopes. The report must state the kernel form and width, the perturbation distribution, the number of samples, and the random seed. If the slope changes sign or moves by a large fraction across reasonable kernel settings, the explanation should be treated as unstable and tested with the stability check in topic 22.

**Q5.** For tabular loan data, perturbation schemes differ. Describe one scheme that samples each feature independently from its marginal distribution and explain why this can produce unrealistic neighbors. Propose a remedy and state its trade-off.

> **Answer:** Independent sampling draws each feature from its own marginal, so a neighbor can combine values that never occur together, for example a high DTI with a very high income and no delinquencies. The black box is then queried in regions where its behavior is unconstrained by training data, and the surrogate learns from those artificial points. A remedy is to sample perturbations from the empirical joint distribution, or to draw from the training rows nearest to x. The trade-off is that neighborhoods built from real rows can be sparse for unusual applicants, which reduces the number of effective samples and makes the slope noisier.

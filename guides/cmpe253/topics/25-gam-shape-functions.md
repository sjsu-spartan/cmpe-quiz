# Generalized Additive Models (GAMs) and Shape-Function Lookups

## Overview

A generalized additive model writes the prediction as an intercept plus one shape function per feature, with the shape functions added together. Each shape function is a one-dimensional curve that maps one feature to a contribution. Because the contributions are learned directly and summed, the model is interpretable by design. The companion deck (slides 22 and 23) contrasts this with post-hoc methods such as LIME and SHAP. A GAM needs no surrogate and no sampling to explain a prediction, so its explanation is the model itself.

The deck positions GAMs as the intrinsic option for high-stakes decisions, where the question is whether the model can be designed to be interpretable rather than explained after the fact. The deck also names GA2M (also called Explainable Boosting Machines) as an extension that adds selected pairwise interaction terms (slide 22, reference [E] in the companion deck).

## Key Concepts

- **Form.** y_hat = beta_0 + f_1(x_1) + f_2(x_2) + ... + f_p(x_p). Each f_j is a learned one-dimensional shape function, and the sum is the model output on the link scale.
- **Global and local at once.** Each f_j is a global curve that applies to every applicant. For one applicant, reading off each f_j(x_j) gives the local explanation exactly.
- **Binning in the deck's example.** The deck stores each shape function as a table of bins. The lookup in the companion code uses lo <= value < hi, so a value equal to a bin's lower edge falls into that bin. For example, DTI = 0.40 falls in the 0.4 to 0.6 bin.
- **Step functions.** Binned shape functions are piecewise constant. Small changes in a feature can produce jumps in the contribution at bin edges. A smoother fit or a finer binning changes this trade-off.
- **Additivity limit.** A pure GAM cannot represent an interaction, where the effect of one feature depends on the value of another. GA2M adds selected pairwise terms f_jk(x_j, x_k), which keeps each term readable as a two-dimensional table, at the cost of more terms to inspect.
- **Link function.** The deck's example treats y_hat as a score in the 0 to 1 range, with the sum read directly as the output. If the model is a logistic GAM, the sum is on the logit scale and must be transformed to a probability. The report should state which scale the sum is on.
- **Pitfall: exact by construction is exact for the model.** The GAM's sum equals its output with no approximation gap. That says nothing about how well the GAM fits the data or the black box it replaced. Fit quality still needs evaluation on held-out data.
- **Pitfall: the deck's comparison with LIME is not like-for-like.** Slide 23 contrasts the GAM's 0.50 with the LIME surrogate value of 0.719 from slide 5. These come from different instances, different features, and different models, so the difference is not a measure of LIME's error.

### ELI5

A GAM is a scorecard. Each feature has its own lookup table, and the final score is the intercept plus the values read from the tables. You can explain a decision by reading the table rows and adding them up.

## Worked Examples

**Setup (slide 23).** Applicant: DTI = 0.52, income = $85k, delinquencies = 2. Intercept beta_0 = 0.10.

| DTI bin | f_DTI | Income bin ($k) | f_Income | Delinquencies | f_Delinq |
|---|---|---|---|---|---|
| 0.0 to 0.2 | 0.05 | 0 to 40 | 0.10 | 0 | 0.00 |
| 0.2 to 0.4 | 0.15 | 40 to 70 | 0.00 | 1 | 0.10 |
| 0.4 to 0.6 (applicant) | 0.35 | 70 to 100 (applicant) | -0.15 | 2 (applicant) | 0.20 |
| 0.6 to 0.8 | 0.55 | 100 to 150 | -0.30 | 3 or more | 0.35 |

**Step 1. Bin lookup.** DTI 0.52 is in [0.4, 0.6), so f_DTI = 0.35. Income 85 is in [70, 100), so f_Income = -0.15. Delinquencies 2 gives f_Delinq = 0.20.

**Step 2. Sum.** y_hat = 0.10 + 0.35 + (-0.15) + 0.20 = 0.50.

**Step 3. Reading the explanation.** The DTI term adds 0.35, delinquencies add 0.20, and income subtracts 0.15. The intercept contributes 0.10. Each number comes directly from a table row, so no approximation is involved.

**Step 4. Contrast with LIME.** The LIME example on slide 5 uses a different instance and a different model. Its surrogate value 0.719 should not be compared with 0.50 to judge LIME's accuracy.

## Practice Questions

**Q1.** Another applicant has DTI = 0.65, income = $120k, and delinquencies = 3. Compute y_hat using the same tables and identify the largest positive and negative contributions.

> **Answer:** DTI 0.65 is in [0.6, 0.8), so f_DTI = 0.55. Income 120 is in [100, 150), so f_Income = -0.30. Delinquencies 3 is in the 3-or-more bin, so f_Delinq = 0.35. y_hat = 0.10 + 0.55 - 0.30 + 0.35 = 0.70. The largest positive contribution is DTI (0.55), and the largest negative contribution is income (-0.30).

**Q2.** For the slide 23 applicant, what is the smallest income that brings y_hat below 0.40, holding DTI and delinquencies fixed? Explain how the bin boundary determines the answer.

> **Answer:** Raising income into the 100 to 150 bin changes f_Income from -0.15 to -0.30, so y_hat becomes 0.50 - 0.15 = 0.35, which is below 0.40. Income of 99 remains in the 70 to 100 bin and gives y_hat = 0.50. The smallest income in the table's resolution that crosses the threshold is therefore $100k, an increase of $15k. The answer depends on the bin edge, which is why binned models should report the edges with the explanation.

**Q3.** Suppose the GAM is logistic, so the sum of shape functions is a logit. Convert the slide 23 sum of 0.50 to a probability. Explain why this matters for reporting.

> **Answer:** The probability is 1 / (1 + e^(-0.50)) = 1 / (1 + 0.6065) = 0.6225, or about 62 percent. The deck's example reads 0.50 as a score, so the same sum would be interpreted very differently under a logit link. A report must state the link function, because the contributions add up on that scale and the reader must convert them correctly.

**Q4.** A reviewer says the additive GAM cannot capture a relationship in which high DTI matters much more when income is low. Explain why the reviewer is correct, describe what GA2M adds, and name one cost of adding that term.

> **Answer:** An additive model gives each feature a fixed contribution regardless of the other features, so the effect of DTI cannot change with income. GA2M adds a pairwise term f(DTI, income), which can represent that dependence as a two-dimensional table. The cost is that each pairwise term must be inspected as a grid, the number of terms grows quickly, and a sparse interaction grid can overfit. The team should select interaction pairs with held-out evaluation rather than adding all of them.

**Q5.** Explain why "exact by construction" does not mean the GAM is correct for the loan population. List two checks that would test the GAM itself, separate from its explanation.

> **Answer:** The explanation is exact with respect to the fitted model, but the fitted model may still be poorly calibrated or biased for some groups. The GAM's accuracy on held-out data, its calibration across score ranges, and its error rates across applicant groups are separate questions. Two checks are a calibration plot of predicted against observed outcomes on a held-out split, and a comparison of error rates across groups defined by legitimate and protected attributes.

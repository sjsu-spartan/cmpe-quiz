# GAM Fitting by Backfitting and What a PDP Hides

## Overview

Topic 25 reads the shape functions of a GAM from bin tables and computes the additive sum for one applicant. It does not say how those tables are obtained. The companion deck (slides 21 and 22) fits a GAM from data with the backfitting algorithm and binned smoothers, using a synthetic three-feature problem where the true shape functions are known. Slide 24 then makes a point about averages: a partial dependence plot can be flat while the individual curves that it averages slope in opposite directions. Topic 26 covers PDP and ALE for correlated features. This topic covers the fit and the heterogeneity point.

The GAM is intrinsically interpretable, so its shape functions are the explanation. The fit still needs checks. In-sample R-squared alone does not show that the shape functions are right for the population.

## Key Concepts

- **Model.** y = b0 + f1(x1) + f2(x2) + f3(x3) + noise. Each f_j is a one-dimensional function, so the effect of each feature does not depend on the others. This is the additivity limit covered in topic 25.
- **Backfitting.** Start with f_j = 0 and b0 = mean(y). Cycle through the features. For feature j, form the partial residual r_j = y - b0 - sum over k not equal to j of f_k(x_k), smooth r_j against x_j, and center the result. Repeat the cycle. The deck runs 10 sweeps.
- **Binned smoother.** The deck's smoother splits [-2, 2] into 20 equal-width bins, takes the mean residual in each bin, and centers the bin means over the sample. The result is a step function. The step artifacts visible on slide 22 come from this smoother. The deck uses no smoothing penalty and no cross-validation.
- **Identifiability.** Each f_j is centered on the sample, and b0 is the mean of y. Without centering, a constant could move between b0 and any f_j without changing the fit. Centered shape functions are therefore the only ones that can be compared with a centered truth.
- **Fit measures.** The deck reports in-sample R-squared, 1 - mean squared residual / var(y), which is 0.947. The best possible in-sample R-squared for this data is set by the noise. With noise variance 0.09 and var(y) = 1.82, the ceiling is about 1 - 0.09 / 1.82 = 0.95. The fit reaches that ceiling. This does not show generalization. A held-out split is needed before the shape functions are claimed for new applicants.
- **Scope of the deck's fit.** The fit is for a Gaussian response with an identity link. A logistic GAM for a binary denial needs a different update (for example iteratively reweighted least squares). The deck does not show one.
- **Partial dependence and averaging.** PDP_j(z) is the average over rows of f(z, x_rest). The ICE curve for one row is the same function with that row's other features held fixed. The PDP is the average of the ICE curves. Opposite-slope ICE curves can average to a flat PDP, so a flat PDP does not mean the feature has no effect. The slide 24 claim (a flat PDP with ICE slopes of plus and minus 2) is the deck's own plot, and the function behind it is not given on the slides.
- **Pitfall: a flat PDP hides heterogeneity.** The average can hide a subgroup whose effect is large and positive, offset by another subgroup with a large negative effect. The report should show ICE curves, or a split by a candidate subgroup, before saying a feature does not matter.
- **Pitfall: a shape function is a global claim.** The GAM's f_j(x_j) applies to every applicant. If the true effect depends on another feature, the GAM will show an average effect that is wrong for some applicants. Topic 25 Q4 covers this for DTI and income.

### ELI5

Backfitting is a relay. Each feature takes a turn, explaining whatever part of the outcome the other features did not explain. After a few rounds, each feature has its own curve. A flat average curve can still hide two groups, one pushed up and one pushed down, that cancel out.

## Worked Examples

**1. Fit quality (recomputed with the deck's code, 1,500 points, seed 3).**

- Backfitting in-sample R-squared: 0.947
- R-squared of the true signal on the same sample (oracle): 0.950
- Variance of the true signal: 1.768. Variance of y: 1.824. Noise variance: 0.09.

The gap between the fit and the oracle is 0.003. The fit recovers almost all the explainable variance on this sample.

**2. Shape recovery.** The root mean squared error between each fitted shape function and the centered truth (computed over the sample):

- f1 (sin(1.5 x1)): 0.070
- f2 (0.5 x2^2): 0.078
- f3 (0.8 x3): 0.054

Grid check, reading each fitted curve at the sample point nearest to four grid values. The truth is the centered true function.

| Feature | x = -1.5 (fit / truth) | x = -0.5 | x = 0.5 | x = 1.5 |
|---|---|---|---|---|
| x1 | -0.724 / -0.812 | -0.728 / -0.715 | 0.635 / 0.649 | 0.752 / 0.746 |
| x2 | 0.416 / 0.441 | -0.588 / -0.559 | -0.558 / -0.559 | 0.416 / 0.441 |
| x3 | -1.219 / -1.175 | -0.373 / -0.376 | 0.388 / 0.424 | 1.228 / 1.223 |

The nearest-point reading adds noise, and the 20-bin smoother gives step values, so the comparison is approximate. The largest gap in the grid is about 0.09, for x1 at -1.5. The RMSE values above are the better summary of recovery.

**3. Ceiling check.** Given noise variance 0.09 and var(y) = 1.824, the ceiling is 1 - 0.09 / 1.824 = 0.951. The fitted value of 0.947 is 0.004 below the ceiling, consistent with the oracle value.

**4. Flat PDP with opposing ICE slopes (constructed example, not the deck's function).** Let h(x1, g) = 2 x1 g, where g = +1 for half the rows and g = -1 for the other half.

- For the g = +1 rows, the ICE slope in x1 is +2.
- For the g = -1 rows, the ICE slope in x1 is -2.
- PDP(x1) = (1/2)(2 x1) + (1/2)(-2 x1) = 0 for every x1, so the PDP is flat.

Both subgroups have a strong effect, and the average shows none. This example is constructed for this topic. It reproduces the pattern the deck describes on slide 24 but is not the deck's function, which the slides do not give.

## Practice Questions

**Q1.** Using var(y) = 1.824 and noise variance 0.09, compute the in-sample R-squared ceiling. Then say why the fitted value of 0.947 does not show the shape functions generalize.

> **Answer:** The ceiling is 1 - 0.09 / 1.824 = 0.951. The fit is 0.947, close to the ceiling. In-sample R-squared measures how well the fitted function reproduces the training points. It does not measure error on new applicants. A held-out split, or a cross-validated R-squared, is needed to show generalization.

**Q2.** Explain why each shape function is centered after each smoothing step, and what would go wrong without centering.

> **Answer:** A constant can be shifted between b0 and any f_j without changing the fitted values. Centering each f_j on the sample fixes the constant, so b0 carries the mean of y and each f_j carries only the feature's effect. Without centering, the shape functions cannot be compared with a centered truth, and the reported intercept and shape values are not uniquely defined.

**Q3.** The deck uses 20 bins over [-2, 2] with no smoothing penalty. Name one effect of this choice on the shape functions and one diagnostic that would check it.

> **Answer:** The shape functions are step functions, so small changes in a feature near a bin edge can produce jumps in the contribution. A diagnostic is to refit with 10, 20, and 40 bins and compare the shape functions. A stable shape across bin counts suggests the steps are an artifact of the smoother, not of the data. A bootstrap over rows would give interval bands for each bin.

**Q4.** A reviewer shows a PDP for income that is flat and concludes that income does not affect the loan decision. Explain what additional plot would test this claim, and say what result would support the reviewer's conclusion.

> **Answer:** The additional plot is the ICE curves for income, or the same PDP computed within subgroups defined by another feature such as DTI or delinquencies. If the ICE curves are close to flat, the flat PDP is supported. If they slope in opposite directions for different applicants, the PDP has averaged opposing effects, and the claim of no effect is wrong for those applicants.

**Q5.** The deck fits a Gaussian response with an identity link. Explain what changes if the response is a binary loan denial, and name the difference the report should disclose.

> **Answer:** A binary response needs a logistic link, so the additive terms are on the logit scale and the fit uses a different update, for example iteratively reweighted least squares. The shape functions then describe log-odds contributions, not probability contributions, and the sum must be converted through the sigmoid to give a probability. The report should state the link, the scale of each shape function, and the fitting method. The deck's R-squared does not apply directly to a logistic fit.

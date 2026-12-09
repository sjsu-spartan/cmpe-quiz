# Algorithm 16: Threshold Adjustment by Bisection

## Overview

Threshold adjustment by bisection is a post-processing fairness technique: instead of changing the training data or the training procedure, it leaves the trained model untouched and instead searches for a different decision threshold to apply to each group's output scores, with the goal of making the true positive rate (TPR) equal across groups, a criterion known as equal opportunity. The search itself uses the bisection method, the same numerical technique used to find roots of a function: you maintain a bracket, a low and high bound on the threshold, repeatedly test the midpoint, and narrow the bracket based on whether the midpoint's resulting TPR is above or below the target.

The one genuinely counter-intuitive piece of this algorithm, and the detail most likely to trip someone up, is the direction of the relationship between threshold and TPR. Raising the decision threshold makes the classifier more conservative: fewer examples clear the bar to be classified positive, which means fewer true positives are captured, which means TPR goes down. Lowering the threshold has the opposite effect: more examples are classified positive, more true positives are captured, and TPR goes up. This is an inverse relationship, which runs against a naive intuition that "a higher threshold" might mean "catching more of the positive class." Internalizing this inverse relationship is what makes the bisection search's direction rule make sense: if the current TPR is too high relative to the target, you must raise the threshold to bring it down; if the current TPR is too low, you must lower the threshold to bring it up.

Each bisection iteration narrows the search bracket by half: evaluate the TPR at the midpoint of the current [lo, hi] bracket, compare it to the target TPR, and then replace either the lower or upper bound with the midpoint depending on the direction rule. Over successive iterations, the bracket shrinks geometrically, converging toward a threshold value that produces a TPR very close to the target for that specific group. Because this is applied independently per group, each group ends up with its own calibrated threshold, and applying each group's threshold to its own score distribution is what achieves equal TPR across groups overall, the equal opportunity fairness criterion.

In the threat intelligence and governance context, this is the mechanism an organization would use when a deployed model already shows a TPR disparity between demographic groups (for example, a fraud or risk model catching fewer true positives for one group than another) and a specific post-deployment fix is needed without retraining the underlying model, which may be costly, slow, or not fully within the organization's control (e.g., if the model is a third-party API).

## Key Concepts

- **Technique category:** post-processing fairness method; the trained model is unchanged, only the decision threshold applied to its output scores is adjusted, separately per group.
- **Target fairness criterion:** equal opportunity, meaning equal true positive rate (TPR) across groups.
- **Direction rule (the critical trap):**
  - If the TPR at the current threshold is TOO HIGH (above target), the threshold is too low. Raise it. Raising the threshold means fewer positives pass, which lowers TPR.
  - If the TPR at the current threshold is TOO LOW (below target), the threshold is too high. Lower it. Lowering the threshold means more positives pass, which raises TPR.
- **Bisection procedure:**
  1. Start with a bracket [lo, hi] representing the plausible range of threshold values (e.g., [0.01, 0.99]).
  2. Compute the midpoint: `mid = (lo + hi) / 2`.
  3. Evaluate TPR at threshold = mid.
  4. If TPR is too high (above target), set `lo = mid` (raise the effective floor, since you need to go higher than mid next).
  5. If TPR is too low (below target), set `hi = mid` (lower the effective ceiling, since you need to go lower than mid next).
  6. Repeat until the bracket is sufficiently narrow or a maximum iteration count is reached.
- **Bracket width shrinkage:** after k iterations, the bracket width shrinks from its initial width W0 to `W0 / 2^k`, since each iteration halves the remaining search space regardless of which direction it moves.
- **Per-group independence:** bisection is run separately for each group's score distribution and its own target TPR, producing a distinct threshold per group; this is what allows TPRs to be equalized even when groups have different underlying score distributions.

## Worked Examples

**Setup:** Target TPR = 0.836 for both groups. Bisection is run for Group B.

- Initial bracket: [lo = 0.01, hi = 0.99].
- **Iteration 1:** mid = (0.01 + 0.99) / 2 = 0.50. Evaluate TPR at threshold 0.50: TPR = 0.845. This is too high (0.845 > 0.836 target). Raise the threshold: set lo = 0.50. New bracket: [0.50, 0.99].
- **Iteration 2:** mid = (0.50 + 0.99) / 2 = 0.745. Evaluate TPR at threshold 0.745: TPR = 0.414. This is too low (0.414 < 0.836 target). Lower the threshold: set hi = 0.745. New bracket: [0.50, 0.745].
- **Iteration 3:** mid = (0.50 + 0.745) / 2 = 0.6225. Evaluate TPR at threshold 0.6225: TPR = 0.721. This is too low (0.721 < 0.836 target). Lower the threshold: set hi = 0.6225. New bracket: [0.50, 0.6225].
- After 8 total iterations, the bracket converges to a threshold of approximately 0.508, at which the TPR for Group B is very close to the target of 0.836.

This trace shows the direction rule in action twice in a row: the TPR first overshoots the target (too high, so the threshold rises), then the next midpoint overshoots in the other direction (too low, so the threshold falls back down), and each step narrows the search window by half regardless of which way it moves.

## Practice Questions

**Q1.** Target TPR = 0.70. At the current threshold of 0.45, the measured TPR is 0.81. Should the threshold be raised or lowered? What is the new bound (lo or hi) after this step, assuming the current bracket is [0.01, 0.99] and 0.45 is the midpoint being tested?

> **Answer:** TPR = 0.81 is above the target of 0.70, so it is too high. Per the direction rule, raising the threshold lowers TPR, so the threshold should be raised. Since the evaluated midpoint was 0.45, set lo = 0.45. The new bracket becomes [0.45, 0.99].

**Q2.** Target TPR = 0.60. At threshold 0.70, measured TPR = 0.52. Should the threshold be raised or lowered, and why does this follow from the inverse relationship between threshold and TPR?

> **Answer:** TPR = 0.52 is below the target of 0.60, so it is too low. Because raising the threshold only ever decreases TPR (fewer examples clear a higher bar), the fix for a too-low TPR must be to lower the threshold, which allows more examples to be classified positive and raises TPR back toward the target. So the threshold should be lowered.

**Q3.** A bisection search starts with bracket [lo = 0.00, hi = 1.00]. Compute the midpoint tested at iteration 1, iteration 2 (assuming iteration 1 moved lo up to the iteration-1 midpoint), and iteration 3 (assuming iteration 2 moved hi down to the iteration-2 midpoint). What is the bracket width after 4 iterations, starting from an initial width of 1.00?

> **Answer:** Iteration 1 midpoint: (0.00 + 1.00) / 2 = 0.50. Assume this overshoots and lo is set to 0.50 (bracket becomes [0.50, 1.00]). Iteration 2 midpoint: (0.50 + 1.00) / 2 = 0.75. Assume this undershoots and hi is set to 0.75 (bracket becomes [0.50, 0.75]). Iteration 3 midpoint: (0.50 + 0.75) / 2 = 0.625. Bracket width after 4 iterations (regardless of specific directions taken) = initial width / 2^4 = 1.00 / 16 = 0.0625.

**Q4.** Explain why bisection is classified as a post-processing fairness technique rather than a pre-processing technique like reweighting, and state which fairness criterion it specifically targets.

> **Answer:** Bisection operates entirely after the model has already been trained: it does not touch the training data, the loss function, or the model's parameters. It only adjusts the decision threshold applied to the model's already-computed output scores, separately for each group. This places it in the post-processing category, as opposed to pre-processing techniques (like reweighting) that modify the training process itself. Bisection specifically targets equal opportunity, meaning it aims to equalize the true positive rate (TPR) across groups; it does not guarantee equalized odds (which would also require equal false positive rates) or predictive parity.

**Q5.** Two groups, X and Y, are each run through independent bisection searches targeting the same overall TPR of 0.90. Group X converges to a final threshold of 0.62, and Group Y converges to a final threshold of 0.38. Is it a problem that the two groups end up with different thresholds? Explain.

> **Answer:** No, this is expected and is the intended behavior of the algorithm. Bisection is run independently per group against each group's own score distribution, and the goal is equal TPR across groups, not equal thresholds across groups. If Group X's and Group Y's underlying score distributions differ (for example, due to different base rates or different score calibration), achieving the same TPR of 0.90 for both groups will generally require different threshold values. The fact that the two groups converge to different thresholds (0.62 and 0.38) is precisely what allows both groups to reach the same target TPR despite having different score distributions.

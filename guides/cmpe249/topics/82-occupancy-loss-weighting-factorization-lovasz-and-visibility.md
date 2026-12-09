# Occupancy Loss: Weighted Cross-Entropy, Factorization, Lovasz, and Visibility Masking

> **Final exam weight:** Module 2, LiDAR Sensing Physics, 3D Segmentation and Panoptic Perception: **15% of the exam** (post-midterm), the instructor's figure. Topic: 3D representations and segmentation losses, about **5.0% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M2 | phase=post | topic="3D representations and segmentation losses" | weight=15.0% -->

## Overview

Training a dense 3D occupancy grid differs fundamentally from training a 2D image classifier. More than $90\%$ of voxels in a typical driving volume are empty air, and onboard sensors cannot observe space hidden behind solid surfaces. A standard unweighted cross-entropy loss collapses toward predicting free space everywhere. Effective occupancy training combines four complementary components:

- **Weighted cross-entropy** to counter free-space dominance and rare-class scarcity.
- **Factorized geometry and semantics loss** to separate obstacle presence from class identity.
- **Lovasz-Softmax** to optimize a differentiable surrogate of $1 - \text{IoU}$ directly.
- **Visibility masking** to assign zero loss weight to occluded, unobserved voxels.

## Key Concepts

- **Weighted cross-entropy.** Applies a dynamic per-voxel weight $w_v$ to standard cross-entropy over predicted class probabilities $p(y_v \mid I)$ given image inputs $I$:

$$
L_{\text{occ}} = -\sum_{v} w_v \log p(y_v \mid I)
$$

  Because empty air accounts for over $90\%$ of voxels, an unweighted loss is easily minimized by predicting free everywhere. Per-voxel weights down-weight free space, penalize missed rare classes (such as pedestrians and bicycles), and can incorporate teacher confidence. Occupied and free loss contributions should be normalized separately so free voxels do not dominate gradients purely by count.
- **Factorized geometry and semantics loss.** Splits occupancy prediction into two distinct questions: *is something there?* ($L_{\text{geo}} $) and *if occupied, what class is it?* ($L_{\text{sem}} $):

$$
L = L_{\text{geo}}(1 - p_{\text{free}},\, o_v) + \lambda L_{\text{sem}}(p_{c \mid \text{occ}},\, q_v)
$$

  Here $1 - p_{\text{free}}$ is the predicted occupancy probability, $o_v$ is the binary occupancy target, $p_{c \mid \text{occ}}$ is the conditional class distribution normalized over occupied classes only, $q_v$ is the semantic target, and $\lambda$ balances the two terms. If a model is confident an obstacle exists but splits probability $50/50$ between car and truck, a coupled loss penalizes the uncertain class heavily and can bias the network toward predicting free space. Factorization rewards accurate obstacle geometry independently of semantic confusion.
- **Lovasz-Softmax loss.** Cross-entropy scores every voxel independently, whereas occupancy evaluation measures contiguous set overlap via IoU. Because IoU is discrete and non-differentiable, the Lovasz extension provides a continuous, differentiable surrogate for $1 - \text{IoU}$ so gradient descent optimizes mIoU directly.
- **Visibility masking.** Sets per-voxel loss weights according to sensor line of sight:

$$
w_v =
\begin{cases}
0 & \text{if voxel } v \text{ is unknown (occluded or unobserved)} \\
w_{\text{free}} & \text{if voxel } v \text{ is ray-verified free} \\
w_{\text{occ}} & \text{if voxel } v \text{ is observed occupied}
\end{cases}
$$

  Because cameras and LiDAR cannot see inside a parked truck or behind a solid wall, penalizing guesses in unobserved regions injects noisy gradients. Zeroing out unknown voxels focuses optimization on visible surfaces and ray-verified free space. In practice, unknown-space masking is as critical to final quality as the semantic loss itself.
- **Dependency on occupancy labels.** Visibility masking only functions when the ground-truth label pipeline explicitly marks unobserved voxels as `unknown` (or ignored). If unobserved regions are mistakenly labeled `free`, the visibility mask has nothing to exclude and trains the network to erase occluded geometry.
- **Hyperparameter tuning.** Effective values for $w_{\text{free}}$, $\lambda$, and per-class weights depend on the dataset's voxel resolution, free-to-occupied ratio, and class frequency distribution and must be tuned empirically rather than fixed universally.

### Common Pitfalls

- **Assuming factorization always changes the loss value.** For hard ground-truth labels and $\lambda = 1$, the sum $-\ln(1 - p_{\text{free}}) - \ln(p_{c \mid \text{occ}})$ equals joint cross-entropy $-\ln((1 - p_{\text{free}}) p_{c \mid \text{occ}})$. Factorization changes optimization through $\lambda \neq 1$, separate geometry/semantic masking, and normalizing soft semantic targets over occupied classes only.
- **Normalizing soft semantic targets over all classes including free.** Including the free class inside $L_{\text{sem}}$ couples geometry and semantics again and weakens the factorized formulation.
- **Labeling occluded space as free.** Treating unobserved voxels as free space corrupts both weighted cross-entropy and visibility masking, encouraging the model to predict empty air behind every foreground obstacle.
- **Relying on cross-entropy alone for mIoU.** Per-voxel cross-entropy treats voxels independently and does not directly optimize region overlap; pairing it with Lovasz-Softmax aligns training with IoU metrics.

### ELI5

Imagine grading a coloring worksheet where more than $90\%$ of the squares are supposed to stay blank. A student who leaves the entire page blank gets an A unless blank squares count for much less than colored ones (weighted cross-entropy). Squares hidden behind a folded flap were never shown to the student, so they should not be graded at all (visibility masking). Finally, grading "did you spot an object here?" separately from "did you name the exact vehicle?" (factorized loss) stops a student from erasing a real obstacle just because they are unsure whether it is a car or a truck.

## Worked Examples

**1. Free-space imbalance and weight rebalancing.** Consider a grid of $1{,}000$ voxels with $920$ free voxels and $80$ occupied voxels. Predicting free everywhere achieves $\frac{920}{1{,}000} = 92\%$ voxel accuracy while missing every obstacle. Assigning $w_{\text{free}} = 0.1$ to free voxels and $w = 1$ to occupied voxels gives:

- Total free weight: $920 \times 0.1 = 92$.
- Total occupied weight: $80 \times 1 = 80$.
- Free share of total weight:

$$
\frac{92}{92 + 80} = \frac{92}{172} \approx 0.535
$$

Down-weighting reduces the free-space share of total gradient weight from $0.920$ to $0.535$.

**2. Factorized loss versus joint cross-entropy on one voxel.** Suppose a voxel's true class is car, and the model predicts $p_{\text{free}} = 0.02$ with conditional occupied probabilities $p(\text{car} \mid \text{occ}) = 0.5$ and $p(\text{truck} \mid \text{occ}) = 0.5$.

$$
L_{\text{geo}} = -\ln(1 - 0.02) = -\ln(0.98) \approx 0.0202
$$

$$
L_{\text{sem}} = -\ln(0.5) \approx 0.6931
$$

With $\lambda = 1$:

$$
L = 0.0202 + 0.6931 = 0.7133 \approx 0.713
$$

Compare with joint cross-entropy using $p(\text{car}) = (1 - 0.02) \times 0.5 = 0.49$:

$$
L_{\text{joint}} = -\ln(0.49) \approx 0.7133 \approx 0.713
$$

At $\lambda = 1$ with hard labels, both values match. Setting $\lambda = 0.5$ lowers the semantic confusion penalty relative to geometry:

$$
L_{\lambda=0.5} = 0.0202 + 0.5 \times 0.6931 = 0.0202 + 0.3466 \approx 0.367
$$

**3. Lovasz-Softmax target overlap.** For a semantic class with $\text{TP} = 30$, $\text{FP} = 10$, and $\text{FN} = 10$:

$$
\text{IoU} = \frac{30}{30 + 10 + 10} = \frac{30}{50} = 0.60, \qquad 1 - \text{IoU} = 0.40
$$

Lovasz-Softmax provides a smooth, differentiable surrogate approximating $1 - \text{IoU} = 0.40$ that decreases as volumetric overlap improves.

**4. Visibility mask coverage.** In a $1{,}000$-voxel region containing $200$ visible occupied voxels, $300$ ray-verified free voxels, and $500$ unknown voxels, visibility masking assigns $w_v = 0$ to all $500$ unknown voxels. Only $200 + 300 = 500$ voxels ($50\%$ of the grid) contribute gradients to the loss.

## Practice Questions

**Q1.** Why does an unweighted loss collapse on a 3D occupancy grid, and how does weighted cross-entropy fix it?

> **Answer:** Because more than $90\%$ of voxels are empty air, predicting free everywhere achieves low unweighted loss and high voxel accuracy (for example, $92\%$ accuracy on $920$ free and $80$ occupied voxels) without detecting a single obstacle. Weighted cross-entropy assigns smaller weights to free voxels and larger penalties to rare occupied classes (and normalizes free and occupied contributions), lowering the free-space share of total weight (from $0.92$ to $0.535$ when $w_{\text{free}} = 0.1$ and $w_{\text{occ}} = 1 $).

**Q2.** Write the factorized occupancy loss and explain its motivation.

> **Answer:** $L = L_{\text{geo}}(1 - p_{\text{free}}, o_v) + \lambda L_{\text{sem}}(p_{c \mid \text{occ}}, q_v)$. $L_{\text{geo}}$ scores binary obstacle presence, and $L_{\text{sem}}$ scores semantic class given occupancy (with soft semantic distributions normalized over occupied classes only). Separating the terms prevents semantic uncertainty (such as $50/50$ car vs. truck) from pushing the network to predict free space when geometry is confident.

**Q3.** For hard labels and $\lambda = 1$, how does the factorized occupancy loss compare with joint cross-entropy, and when do they diverge?

> **Answer:** The factorized terms $-\ln(1 - p_{\text{free}})$ and $-\ln(p_{c \mid \text{occ}})$ sum to $-\ln((1 - p_{\text{free}}) p_{c \mid \text{occ}})$, which equals joint cross-entropy for hard labels at $\lambda = 1$. They diverge when $\lambda \neq 1$, when terms are masked separately, or when semantic distributions are normalized over occupied classes only.

**Q4.** What does the Lovasz-Softmax loss optimize, and why is it paired with cross-entropy?

> **Answer:** Lovasz-Softmax is a continuous, differentiable surrogate for $1 - \text{IoU}$. Cross-entropy treats voxels independently, whereas occupancy evaluation scores volumetric overlap with IoU. Because IoU is discrete and non-differentiable, the Lovasz extension lets gradient descent optimize set overlap directly.

**Q5.** Explain how visibility masking assigns voxel weights and what it requires from ground-truth occupancy labels.

> **Answer:** Visibility masking sets $w_v = 0$ for unknown (occluded or unobserved) voxels and $w_v = w_{\text{free}}$ for ray-verified free voxels, so training uses only visible surfaces and verified free space. It requires the label generation pipeline to mark unobserved voxels explicitly as unknown; if they are labeled free, the mask cannot exclude them.

---

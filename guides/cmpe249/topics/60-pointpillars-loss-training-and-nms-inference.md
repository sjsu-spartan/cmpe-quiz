# PointPillars Loss, Training Loop, and NMS Inference

> **Final exam weight:** Module 3, 3D LiDAR Object Detection and Multi-Benchmark Evaluation: **15% of the exam** (post-midterm), the instructor's figure. Topic: PointPillars and CenterPoint, about **7.5% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M3 | phase=post | topic="PointPillars and CenterPoint" | weight=15.0% -->

## Overview

Training PointPillars combines a focal classification loss, a SmoothL1 3D box regression loss, and a cross-entropy direction loss over assigned anchors. At inference time, the detector converts dense predictions from hundreds of thousands of anchors into a compact set of 3D bounding boxes via sigmoid scoring, residual decoding, score thresholding, and non-maximum suppression (NMS).

## Key Concepts

- **Multi-task total loss.** PointPillars optimizes a weighted sum of classification, box regression, and direction classification losses:

$$
L = L_{\text{cls}} + \beta L_{\text{box}} + \lambda_{\text{dir}} L_{\text{dir}}
$$

  Some references denote the direction weight by $\gamma$, which collides symbolically with the focal-loss focusing exponent below; the two are distinct, independent hyperparameters and are named separately in configuration files.
- **Focal classification loss.** In a dense grid of $321,408$ anchors, over $99\%$ are background negatives. Focal loss adds a modulating factor $(1 - p_t)^\gamma$ to cross-entropy:

$$
\text{FL}(p_t) = -\alpha_t (1 - p_t)^\gamma \ln(p_t)
$$

  For well-classified easy negatives ($p_t \to 1 $), $(1 - p_t)^\gamma \to 0$, preventing easy background anchors from drowning out gradients from rare positive and hard negative anchors. Setting $\gamma = 0$ recovers $\alpha$-weighted standard cross-entropy.
- **Box regression loss (SmoothL1).** Applied strictly to positive anchors over the $7$ residual targets $(t_x, t_y, t_z, t_l, t_w, t_h, t_\theta)$, with heading error often wrapped via $\sin(\Delta \theta)$. Standard SmoothL1 (transition at $1 $) is quadratic near zero and linear for large errors:

$$
\text{SmoothL1}(x) =
\begin{cases}
0.5 x^2 & \text{if } \lvert x \rvert < 1 \\
\lvert x \rvert - 0.5 & \text{if } \lvert x \rvert \ge 1
\end{cases}
$$

  This gives smooth gradients near zero while limiting sensitivity to large outlier errors.
- **Direction classification loss.** Standard cross-entropy over the $2$ discretized orientation bins (applied to positive anchors) resolves the $180^\circ$ heading ambiguity that continuous angle regression leaves open.
- **Training loop structure.** One training iteration executes:
  1. Forward pass through the voxel/pillar feature encoder (PFN/VFE), BEV scatter, 2D backbone, and anchor head.
  2. Anchor-to-ground-truth target assignment (positive, negative, ignored masks).
  3. Computation of $L_{\text{cls}}$, $L_{\text{box}}$, and $L_{\text{dir}}$, summed into a single scalar total loss (`rpn_loss` in OpenPCDet) for `loss.backward()`, while individual components are stored in a separate logging dictionary (`tb_dict`) for monitoring only.
  4. Backpropagation and optimizer step.
- **Inference and NMS pipeline.** Dense anchor outputs ($321,408$ candidates per frame) are converted to final detections (`pred_boxes`, `pred_scores`, `pred_labels`) by:
  1. Applying sigmoid to class logits and taking the maximum class score (and corresponding class label) per anchor.
  2. Filtering low-confidence candidates below a score threshold.
  3. Decoding residual box predictions and direction bin outputs into metric boxes $[x, y, z, l, w, h, \theta]$.
  4. Running BEV or 3D NMS (class-agnostic or per-class) to retain the highest-scoring box and suppress overlapping duplicates around the same object.
- **NMS threshold trade-off.** Lowering the NMS IoU threshold suppresses more nearby boxes, eliminating duplicates at the risk of suppressing closely spaced true objects (such as pedestrians walking side by side). Raising it retains closely spaced objects at the risk of duplicate false positives.

### ELI5: why focal loss needs the modulating factor

Suppose $99$ out of $100$ anchors are empty road and the model already predicts background with $0.90$ confidence. Under plain cross-entropy, those $99$ easy anchors still generate a combined loss large enough to overwhelm the single car anchor. Multiplying each anchor's loss by $(1 - p_t)^\gamma$ shrinks confident correct anchors by roughly $100\times$ (at $\gamma = 2 $), focusing gradient updates on the rare objects and hard boundary cases.

## Worked Examples

**Focal loss on easy versus hard anchors.** Using $\alpha_t = 1$ and $\gamma = 2$:

- Easy anchor ($p_t = 0.9 $): $(1 - 0.9)^2 \cdot (-\ln 0.9) = 0.01 \times 0.1054 \approx 0.00105$.
- Hard anchor ($p_t = 0.1 $): $(1 - 0.1)^2 \cdot (-\ln 0.1) = 0.81 \times 2.3026 \approx 1.865$.

The hard anchor contributes roughly $1,770\times$ more loss than the easy anchor. Under plain cross-entropy ($\gamma = 0 $), the ratio is only $2.3026 / 0.1054 \approx 21.9\times$. The modulating factor amplifies the hard-to-easy ratio by $0.81 / 0.01 = 81\times$.

**SmoothL1 in quadratic versus linear regimes.** With transition threshold $1$:

- Small residual ($x = 0.5$, $\lvert x \rvert < 1 $): $0.5 \times 0.5^2 = 0.125$.
- Large residual ($x = 2.5$, $\lvert x \rvert \ge 1 $): $2.5 - 0.5 = 2.0$ (compared with $0.5 \times 2.5^2 = 3.125$ for pure quadratic L2).

**BEV NMS overlap.** Consider two axis-aligned BEV boxes $A = [0, 4] \times [0, 2]$ (area $8 $) and $B = [1, 5] \times [0, 2]$ (area $8 $). Their intersection is $[1, 4] \times [0, 2]$ with area $6$, and their union is $8 + 8 - 6 = 10$:

$$
\text{IoU}(A, B) = \frac{6}{10} = 0.60
$$

Under an NMS IoU threshold of $0.50$, the lower-scoring box is suppressed because $0.60 > 0.50$. Under a threshold of $0.70$, both boxes survive.

## Practice Questions

**Q1.** Write the three-term PointPillars total loss, identify what each term supervises, and explain why focal loss is used for $L_{\text{cls}}$.

> **Answer:** The total loss is $L = L_{\text{cls}} + \beta L_{\text{box}} + \lambda_{\text{dir}} L_{\text{dir}}$. $L_{\text{cls}}$ supervises foreground/background class prediction across positive and negative anchors via focal loss, $L_{\text{box}}$ supervises the 7-D box residuals on positive anchors via SmoothL1, and $L_{\text{dir}}$ supervises the 2-bin heading orientation on positive anchors via cross-entropy. Focal loss is needed because dense BEV grids contain hundreds of thousands of anchors, almost all of which are easy background negatives that would otherwise dominate standard cross-entropy gradients.

**Q2.** Why does focal loss with $\gamma = 2$ give a hard anchor far more loss than an easy anchor, compared with plain cross-entropy?

> **Answer:** The factor $(1 - p_t)^\gamma$ is close to $0$ for a confident, correct anchor ($p_t \to 1$) and close to $1$ for a hard anchor ($p_t$ small). Cross-entropy alone already gives the hard anchor more loss, and the modulating factor widens that gap further, so rare foreground and hard anchors dominate the gradient instead of easy background anchors. With $\gamma = 0$ the factor is $1$ and the loss reduces to $\alpha$-weighted cross-entropy.

**Q3.** Why is SmoothL1 box regression loss applied only to positive anchors, and why is SmoothL1 preferred over pure L2 loss for box residuals?

> **Answer:** Only positive anchors are matched to a ground-truth object and have defined residual targets; negative anchors represent empty space. SmoothL1 is preferred over pure L2 because it behaves quadratically for small errors ($\lvert x \rvert < 1$, giving smooth convergence near zero) but grows linearly for large errors ($\lvert x \rvert \ge 1$, preventing outlier boxes from producing exploding gradients).

**Q4.** Trace one PointPillars training iteration from raw point cloud input to optimizer update, specifying where target assignment happens and what quantity is differentiated.

> **Answer:** The forward pass runs pillarization and the PFN/VFE, scatters pillar vectors to the 2D BEV pseudo-image, extracts multi-scale features in the 2D backbone, and produces dense anchor logits and residuals in the head. Next, anchor-to-ground-truth IoU matching assigns positive, negative, and ignored labels. The loss module then computes $L_{\text{cls}}$, $L_{\text{box}}$, and $L_{\text{dir}}$ and combines them into a single scalar total loss (`rpn_loss`) passed to `backward()`, followed by the optimizer step.

**Q5.** Why is a logging dictionary (`tb_dict`) kept separate from the scalar training loss (`rpn_loss`), and what happens if NMS is omitted at inference?

> **Answer:** `tb_dict` stores detached scalar metrics (`cls`, `loc`, `dir`, `total`) for monitoring and cannot be differentiated by autograd; `rpn_loss` is the live differentiable scalar tensor used for backpropagation. If NMS is omitted at inference, a dense anchor head outputs clusters of dozens of overlapping high-scoring boxes around every object, severely degrading precision and downstream tracking.

---

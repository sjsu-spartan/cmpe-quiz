# CenterPoint: Heatmap Detection and Box Regression

> **Final exam weight:** Module 3, 3D light detection and ranging (LiDAR) Object Detection and Multi-Benchmark Evaluation: **15% of the exam** (post-midterm), the instructor's figure. Topic: PointPillars and CenterPoint, about **7.5% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

## Overview

CenterPoint (Yin et al., CVPR 2021) replaces dense 3D anchor grids with an anchor-free, center-based detection framework. Given a bird's-eye view (BEV) feature map from a pillar or sparse-voxel backbone, CenterPoint predicts one center heatmap per object class where local peaks indicate object centers. A lightweight regression head then extracts features directly at each detected peak to regress the 3D bounding box dimensions, elevation, yaw orientation, and velocity.

## Key Concepts

- **Class-specific center heatmaps.** Each semantic class has its own 2D BEV heatmap channel. Ground-truth targets place a 2D Gaussian kernel around every projected object center $(x_c, y_c)$:

$$
H(x, y) = \exp\!\left(-\frac{(x - x_c)^2 + (y - y_c)^2}{2\sigma_c^2}\right)
$$

  The target equals $1$ at the exact center and decays smoothly toward $0$ with distance.
- **Object-size-dependent Gaussian radius.** The Gaussian spread $\sigma_c$ scales with the physical footprint of the object (following CenterNet's IoU-derived radius rule), giving larger vehicles wider target peaks than pedestrians.
- **Peak extraction and lightweight deduplication.** At inference, a $3 \times 3$ max-pooling filter retains only local maxima on each heatmap, and the top-$K$ peaks (for example, $K = 500 $) are selected as candidate detections. Because center points rarely overlap compared with dense rotated anchors, post-processing needs far less aggressive non-maximum suppression (NMS), though lightweight NMS or local max-pooling still removes adjacent duplicate peaks.
- **Per-center regression head.** At each positive center location, parallel $1 \times 1$ regression heads predict the sub-cell horizontal refinement $(\delta_x, \delta_y)$, vertical center $z$, 3D dimensions $(w, l, h)$, yaw $\theta$ (typically via $\sin \theta, \cos \theta $), and BEV velocity $(v_x, v_y)$. This yields a $9$-parameter state vector:

$$
b = (x, y, z, w, l, h, \theta, v_x, v_y)
$$

- **Multi-task total loss.** Training combines heatmap classification with box and velocity regression losses:

$$
L = L_{\text{heatmap}} + \lambda_{\text{box}} L_{\text{box}} + \lambda_{\text{vel}} L_{\text{vel}}
$$

- **Modified focal loss for heatmaps.** Let $y \in [0, 1]$ be the ground-truth Gaussian target, $\hat{y} \in (0, 1)$ the predicted probability, and $N$ the number of ground-truth objects in the frame:

$$
L_{\text{heatmap}} = -\frac{1}{N} \sum_{x, y}
\begin{cases}
(1 - \hat{y})^\alpha \ln(\hat{y}) & \text{if } y = 1 \\
(1 - y)^\beta \hat{y}^\alpha \ln(1 - \hat{y}) & \text{otherwise}
\end{cases}
$$

  Standard CenterNet hyperparameters are $\alpha = 2$ and $\beta = 4$.
- **Near-miss forgiveness.** For non-center pixels ($y < 1 $), the factor $(1 - y)^\beta$ shrinks the false-positive penalty near an object center where $y$ is close to $1$, while imposing full penalty far away where $y = 0$.
- **Anchor-free versus anchor-based heads.** Anchor-based heads (such as PointPillars) place multiple class- and rotation-specific boxes at every BEV cell and require hand-tuned anchor sizes, yaw priors, and intersection over union (IoU) matching thresholds. Anchor-free center heads predict one heatmap channel per class, replace anchor priors with a Gaussian target radius, and naturally support velocity estimation and center-based tracking.

### ELI5: find the peak of a hill, then read the box at the summit

Instead of testing hundreds of thousands of pre-drawn 3D templates across the road, CenterPoint treats each object as a smooth heat hill on a bird's-eye map. First, the detector locates the summit of each hill. Then, reading only the features at that summit, it outputs the object's exact dimensions, height, heading, and speed.

## Worked Examples

**Gaussian target decay.** Take $\sigma_c = 2$ cells. At distance $d$ cells from the center along one axis:

$$
H(d) = \exp\!\left(-\frac{d^2}{2 \cdot 2^2}\right) = \exp\!\left(-\frac{d^2}{8}\right)
$$

- At $d = 1$ cell: $\exp(-1/8) \approx 0.8825$.
- At $d = 2$ cells: $\exp(-4/8) = \exp(-0.5) \approx 0.6065$.

The difference between $1$ cell and $2$ cells is $0.8825 - 0.6065 = 0.2760$.

**Modified focal loss on exact center, near miss, and far miss.** Using $\alpha = 2$, $\beta = 4$, and a constant predicted probability $\hat{y} = 0.6$ (before the $1/N$ normalization):

- Exact center ($y = 1 $): $(1 - 0.6)^2 \cdot (-\ln 0.6) = 0.16 \times 0.5108 \approx 0.0817$.
- Near miss ($y = 0.8 $): $(1 - 0.8)^4 \cdot 0.6^2 \cdot (-\ln 0.4) = 0.0016 \times 0.36 \times 0.9163 \approx 0.000528$.
- Far miss ($y = 0 $): $(1 - 0)^4 \cdot 0.6^2 \cdot (-\ln 0.4) = 1 \times 0.36 \times 0.9163 \approx 0.330$.

At the same predicted confidence $\hat{y} = 0.6$, a far miss costs $1 / (1 - 0.8)^4 = 1 / 0.0016 = 625\times$ more than a near miss at $y = 0.8$.

**Top-$K$ sparsity.** On a $496 \times 432$ BEV grid ($214,272$ cells per class), selecting the top $K = 500$ peaks retains $500 / 214,272 \approx 0.23\%$ of cells for box decoding.

## Practice Questions

**Q1.** Why does CenterPoint supervise its heatmap with a 2D Gaussian around each object center instead of a binary $1$ at the center pixel and $0$ everywhere else?

> **Answer:** A binary one-hot target penalizes a prediction one pixel off-center just as harshly as a false positive across the scene, creating brittle gradients around discrete grid quantization boundaries. A smooth 2D Gaussian assigns intermediate values ($0 < y < 1 $) to adjacent pixels, and the $(1 - y)^\beta$ factor in the modified focal loss strongly reduces penalties for near misses while keeping full penalty on distant false positives.

**Q2.** How does the Gaussian target change with distance from an object center, and what controls how quickly it decays?

> **Answer:** The target equals $1$ at the center and decays smoothly toward $0$ as $\exp(-d^2 / (2\sigma_c^2))$, so a cell nearer the center always has a higher target than a farther one. The spread $\sigma_c$ controls the decay rate and scales with the physical size of the object.

**Q3.** Why does CenterPoint greatly reduce the burden on NMS compared with dense anchor-based detectors, and why is lightweight peak filtering still needed?

> **Answer:** Because objects are represented by single center peaks rather than multiple overlapping rotated anchors per cell, predictions naturally cluster around one point per object. However, flat or broad heatmap ridges can still yield adjacent high-scoring pixels on the same object, so $3 \times 3$ max-pooling and optional lightweight NMS remove neighboring duplicates.

**Q4.** A student claims that CenterPoint is an anchor-based detector that simply places one anchor per cell instead of six. Correct this statement.

> **Answer:** CenterPoint is anchor-free and defines no pre-set anchor boxes or anchor yaw priors at all. It predicts a per-class center heatmap to localize object centers and regresses the full box geometry $(z, w, l, h, \theta)$ and velocity $(v_x, v_y)$ directly from features at each peak.

**Q5.** In $L = L_{\text{heatmap}} + \lambda_{\text{box}} L_{\text{box}} + \lambda_{\text{vel}} L_{\text{vel}}$, what does each weight control, and what happens to velocity estimation if $\lambda_{\text{vel}} = 0$?

> **Answer:** $\lambda_{\text{box}}$ scales the 3D box regression loss (local offset, height, dimensions, and yaw), and $\lambda_{\text{vel}}$ scales the BEV velocity regression loss $(v_x, v_y)$. If $\lambda_{\text{vel}} = 0$, the velocity head receives zero gradient during backpropagation and its weights never learn to predict motion, while center detection and static 3D box regression continue training normally.

---

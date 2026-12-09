# Anchor Target Assignment and Residual Box Coding

> **Final exam weight:** Module 3, 3D LiDAR Object Detection and Multi-Benchmark Evaluation: **15% of the exam** (post-midterm), the instructor's figure. Topic: PointPillars and CenterPoint, about **7.5% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M3 | phase=post | topic="PointPillars and CenterPoint" | weight=15.0% -->

## Overview

A dense 3D anchor head generates hundreds of thousands of candidate boxes per LiDAR frame, almost all of which correspond to background. Training requires two mechanisms: an assignment rule that determines which anchors supervise which ground-truth objects, and a residual parameterization that converts absolute 3D bounding boxes into scale-normalized regression targets. PointPillars combines two-threshold BEV IoU matching with normalized anchor-relative box coding and a separate direction classifier.

## Key Concepts

- **Three-way IoU target assignment.** Each anchor is matched to ground-truth boxes using rotated BEV IoU against class-specific thresholds $\tau_{\text{pos}}$ and $\tau_{\text{neg}}$ (with $\tau_{\text{neg}} \le \tau_{\text{pos}} $):
  - **Positive anchors** ($\text{IoU} \ge \tau_{\text{pos}}$, plus highest-IoU fallback matches per ground truth) receive the object's class label and 7-D box regression targets.
  - **Negative anchors** ($\text{IoU} \le \tau_{\text{neg}}$ against all ground-truth boxes) contribute only to background classification loss.
  - **Ignored anchors** ($\tau_{\text{neg}} < \text{IoU} < \tau_{\text{pos}} $) are masked out of all loss terms so ambiguous boundary overlaps do not inject noisy gradients.
- **Class- and dataset-dependent priors.** Anchor dimensions $(l_a, w_a, h_a)$, default BEV yaw orientations ($0^\circ$ and $90^\circ $), and matching thresholds $(\tau_{\text{pos}}, \tau_{\text{neg}})$ depend on the dataset and class because cars, pedestrians, and cyclists differ sharply in physical footprint and aspect ratio.
- **Residual position encoding.** Rather than regressing absolute coordinates, PointPillars normalizes center offsets by the anchor's horizontal footprint diagonal $d_a = \sqrt{l_a^2 + w_a^2}$ and vertical anchor height $h_a$:

$$
t_x = \frac{x_g - x_a}{d_a}, \qquad t_y = \frac{y_g - y_a}{d_a}, \qquad t_z = \frac{z_g - z_a}{h_a}
$$

- **Log-ratio size and heading encoding.** Dimension targets use natural log ratios so size errors are multiplicative, and heading targets use the yaw difference:

$$
t_l = \ln\!\left(\frac{l_g}{l_a}\right), \qquad t_w = \ln\!\left(\frac{w_g}{w_a}\right), \qquad t_h = \ln\!\left(\frac{h_g}{h_a}\right), \qquad t_\theta = \theta_g - \theta_a
$$

- **Residual decoding at inference.** Predicted residuals are inverted back to metric 3D boxes:

$$
x = t_x d_a + x_a, \qquad y = t_y d_a + y_a, \qquad z = t_z h_a + z_a
$$

$$
l = e^{t_l} l_a, \qquad w = e^{t_w} w_a, \qquad h = e^{t_h} h_a, \qquad \theta = t_\theta + \theta_a
$$

- **Why scale normalization matters.** Normalizing $(x, y)$ by $d_a$, $z$ by $h_a$, and $(l, w, h)$ in log space places cars, pedestrians, and cyclists on comparable, dimensionless target scales so a shared multi-class regression head trains stably.
- **Why direction classification is separate.** A 3D box rotated by $180^\circ$ ($\pi$ radians) occupies the exact same 3D volume and has identical IoU. Continuous yaw regression alone (such as $\sin(\theta_g - \theta_a) $) cannot distinguish opposite headings separated by $\pi$. Adding a two-bin direction classifier resolves whether the object faces forward or backward along its axis.

### ELI5: why a box is encoded relative to its anchor

Predicting an absolute statement like "the car center is at $41.27\text{ m}$ and its length is $4.5\text{ m}$" forces the network to handle wildly different numerical ranges across distances and object classes. Predicting a relative correction like "shift $0.19$ anchor-diagonals forward and scale length by $+15\%$" keeps targets small, dimensionless, and consistent across large and small objects. The anchor handles coarse placement, and the network learns only the refinement.

## Worked Examples

Consider an illustrative car anchor with $l_a = 3.9\text{ m}$, $w_a = 1.6\text{ m}$, $h_a = 1.56\text{ m}$, and $\theta_a = 0\text{ rad}$.

**Diagonal normalizer.**

$$
d_a = \sqrt{3.9^2 + 1.6^2} = \sqrt{15.21 + 2.56} = \sqrt{17.77} \approx 4.2154\text{ m}
$$

**Position residual and decoding.** If the ground-truth center lies $0.8\text{ m}$ ahead of the anchor center in $x$:

$$
t_x = \frac{0.8}{4.2154} \approx 0.1898
$$

Decoding recovers $x = 0.1898 \times 4.2154 + x_a = 0.8 + x_a$.

**Length residual and decoding.** If the ground-truth length is $l_g = 4.5\text{ m}$:

$$
t_l = \ln\!\left(\frac{4.5}{3.9}\right) = \ln(1.1538) \approx 0.1431
$$

Decoding recovers $l = e^{0.1431} \times 3.9 = 1.1538 \times 3.9 = 4.5\text{ m}$. Because the encoding is logarithmic, a $15.4\%$ length increase yields $t_l \approx 0.1431$ whether the object is a $0.8\text{ m}$ pedestrian or a $3.9\text{ m}$ car.

**Heading residual and decoding.** If $\theta_a = 0\text{ rad}$ and $\theta_g = 0.3\text{ rad}$, then $t_\theta = 0.3 - 0 = 0.3\text{ rad}$, and decoding gives $\theta = 0.3 + 0 = 0.3\text{ rad}$.

**IoU assignment labels.** Using illustrative thresholds $\tau_{\text{pos}} = 0.6$ and $\tau_{\text{neg}} = 0.45$:

- An anchor with $\text{IoU} = 0.72$ is **positive** (classification + box + direction supervision).
- An anchor with $\text{IoU} = 0.31$ is **negative** (background classification supervision only).
- An anchor with $\text{IoU} = 0.50$ falls in $(0.45, 0.6)$ and is **ignored** (masked out of loss).

## Practice Questions

**Q1.** Describe how positive, negative, and ignored anchors are treated during training. Which group receives box regression loss?

> **Answer:** Positive anchors ($\text{IoU} \ge \tau_{\text{pos}} $) receive a foreground class label, box regression targets, and direction targets. Negative anchors ($\text{IoU} \le \tau_{\text{neg}} $) receive only a background classification label. Ignored anchors ($\tau_{\text{neg}} < \text{IoU} < \tau_{\text{pos}} $) are masked out of all loss terms. Only positive anchors contribute to the box regression loss.

**Q2.** Why are horizontal offsets $(x, y)$ normalized by $d_a = \sqrt{l_a^2 + w_a^2}$ while the vertical offset $z$ is normalized by $h_a$?

> **Answer:** Dividing horizontal offsets by the ground-plane footprint diagonal $d_a$ scales $(t_x, t_y)$ relative to the object's horizontal extent regardless of orientation ($0^\circ$ or $90^\circ $). Dividing vertical offset by $h_a$ scales $t_z$ relative to the object's vertical height, which is decoupled from its horizontal footprint.

**Q3.** Why are box sizes encoded as log ratios relative to the anchor, and how does decoding recover the metric length?

> **Answer:** The target $t_l = \ln(l_g / l_a)$ depends only on the ratio of ground-truth length to anchor length, so the same relative change gives the same target for a pedestrian and a car. Decoding inverts it with $l = e^{t_l} l_a$, which also keeps the decoded length positive.

**Q4.** Why does a $180^\circ$ rotation create an ambiguity for continuous heading regression alone, and how does the two-bin direction classifier solve it?

> **Answer:** Rotating a 3D box by $180^\circ$ ($\pi\text{ rad} $) yields the exact same occupied volume and identical 3D IoU. A regression loss like $\sin(\theta_g - \theta_a)$ vanishes at both $0$ and $\pi$, leaving heading flipped by $180^\circ$ unpenalized. A two-bin direction classifier predicts which half-circle the object faces, selecting the correct orientation between $\theta$ and $\theta + \pi$.

**Q5.** Suppose a configuration mistakenly sets $\tau_{\text{pos}} = 0.45$ and $\tau_{\text{neg}} = 0.60$. What goes wrong during anchor assignment?

> **Answer:** Because $\tau_{\text{neg}} > \tau_{\text{pos}}$, the positive condition ($\text{IoU} \ge 0.45 $) and negative condition ($\text{IoU} \le 0.60 $) overlap on the interval $[0.45, 0.60]$. No ignore band exists, and every anchor in $[0.45, 0.60]$ satisfies both rules simultaneously, making labels order-dependent and corrupting training targets. Valid three-way partitioning requires $\tau_{\text{neg}} \le \tau_{\text{pos}}$.

---

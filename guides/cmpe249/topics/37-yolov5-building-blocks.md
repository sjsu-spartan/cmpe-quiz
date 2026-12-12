# YOLOv5 Building Blocks (Focus, C3, SPP/SPPF, PAN Head)

> **Final exam weight:** Module 1, Modern 2D Object Detection and Transformer Detectors: **20% of the exam** (pre-midterm), the instructor's figure. Topic: Convolutional neural network (CNN) backbones and feature aggregation, about **6.7% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

## Overview

YOLOv5 preserves the anchor-based, multi-scale P3/P4/P5 detection structure of YOLOv3 and YOLOv4 while streamlining PyTorch engineering and deployment (Focus/Conv stem, C3 Cross-Stage Partial (CSP) bottlenecks, Spatial Pyramid Pooling Fast (SPPF) pooling, PAN neck) and fixing two numerical flaws in anchor box decoding: grid sensitivity and dimension instability.

**Grid sensitivity fix.** YOLOv2 and YOLOv3 decode the box center as:

$$
b_x = \sigma(t_x) + c_x, \qquad b_y = \sigma(t_y) + c_y
$$

This restricts the center to the open interval $(c_x, c_x + 1)$ strictly inside one cell. Because the sigmoid saturates near $0$ and $1$, predicting an object center close to a cell boundary requires extreme logit magnitudes, biasing centers inward. YOLOv5 replaces this with:

$$
b_x = (2\sigma(t_x) - 0.5) + c_x, \qquad b_y = (2\sigma(t_y) - 0.5) + c_y
$$

Since $\sigma(t_x) \in (0, 1)$, the offset $2\sigma(t_x) - 0.5$ spans $(-0.5, 1.5)$, so $b_x \in (c_x - 0.5, c_x + 1.5)$. Predicted centers can smoothly reach and cross cell edges using moderate logits.

**Dimension stability fix.** YOLOv2 through YOLOv4 decode width and height via $b_w = p_w e^{t_w}$ and $b_h = p_h e^{t_h}$. Because $e^{t_w}$ is unbounded, early training logits can trigger exploding box dimensions and unstable gradients. YOLOv5 bounds dimensions with a squared sigmoid:

$$
b_w = p_w (2\sigma(t_w))^2, \qquad b_h = p_h (2\sigma(t_h))^2
$$

Since $2\sigma(t_w) \in (0, 2)$, squaring maps the multiplier into $(0, 4)$, bounding $b_w \in (0, 4 p_w)$ and $b_h \in (0, 4 p_h)$.

**Ratio-based anchor matching.** Instead of IoU-threshold matching, YOLOv5 matches a ground-truth box to an anchor when $\max(w_{\text{gt}} / p_w,\; p_w / w_{\text{gt}},\; h_{\text{gt}} / p_h,\; p_h / h_{\text{gt}}) < 4.0$. The threshold $4.0$ matches the exact $(0, 4p_w)$ regression upper bound so anchors are never assigned targets they cannot decode.

**Multi-cell positive assignment.** Because center offsets span $(-0.5, 1.5)$, each ground-truth object is assigned not only to its center cell $(c_x, c_y)$ but also to up to two nearest neighboring cells along the closer horizontal and vertical edges (up to $3$ cells per matched anchor), roughly tripling positive training samples per object.

**Scale-aware objectness loss weighting.** PyTorch averages binary cross-entropy over all cells at each scale. Because P3 ($80 \times 80 $) has $16 \times$ more cells than P5 ($20 \times 20 $), each positive small object's objectness gradient at P3 is diluted across many more negative background cells. YOLOv5 applies balance weights of $4.0$ to P3, $1.0$ to P4, and $0.4$ to P5 so fine-scale small-object gradients are not drowned out by coarse scales.

## Key Concepts

- **Focus vs. ordinary Conv stem:** Early YOLOv5 used a Focus layer that slices pixels spatially (e.g., mapping $640 \times 640 \times 3$ into $320 \times 320 \times 12 $) followed by a convolution to cut early floating-point operations (FLOPs). Later versions replaced Focus with a single stride-$2$ $6 \times 6$ Conv layer for simpler Open Neural Network Exchange (ONNX) and TensorRT deployment.
- **C3 block (CSP Bottleneck with 3 convolutions):** Splits the input into a bottleneck stack path (`cv1`) and a parallel shortcut path (`cv2`), then concatenates both and projects with `cv3`, maintaining gradient diversity at lower compute.
- **Spatial Pyramid Pooling (SPP) vs. SPPF (Spatial Pyramid Pooling Fast):** SPP runs parallel max-pooling branches ($5 \times 5$, $9 \times 9$, $13 \times 13 $) to enlarge the receptive field. SPPF achieves an equivalent receptive field by chaining three sequential $5 \times 5$ max-pooling layers (two chained $5 \times 5$ pools equal $9 \times 9$; three equal $13 \times 13 $), running faster at inference.
- **Matching consistency with box bounds:** The anchor ratio cutoff ($< 4.0 $) and squared-sigmoid box ceiling ($4 p_w $) are coupled by design so training targets lie strictly within the decoder's reachable range.
- **Deployment workflow:** Practical YOLOv5 deployment pairs ONNX/TensorRT export with pruning or INT8/FP16 quantization and operating-point tuning of confidence and non-maximum suppression (NMS) thresholds.

### Intuition: Why Grid Sensitivity Matters in Practice

When an object's true center sits on the border between two cells, the old formula $\sigma(t_x) + c_x \in (c_x, c_x + 1)$ forces $t_x \to \pm \infty$ to reach the border, where sigmoid gradients vanish. Expanding the range to $(c_x - 0.5, c_x + 1.5)$ places the cell edges well inside the active linear region of the sigmoid, letting the network predict boundary centers cleanly and enabling adjacent cells to share positive supervision.

### ELI5

YOLOv5 keeps YOLOv3's anchors and three grids but fixes two math problems. The old box-center formula could not reach the edge of a cell without extreme values, so the new one lets the center range from half a cell before the cell to half a cell after it. The old width and height formula could blow up, so the new one caps a box at four times its anchor size. Anchors are matched to objects by size ratio, and the cap of four is the same limit the decoder can reach. Weights on the three grids keep small objects from being drowned out.

## Worked Examples

**Dimension-stability bound derivation:**

For any real logit $t_w \in (-\infty, \infty)$:

$$
0 < \sigma(t_w) < 1 \implies 0 < 2\sigma(t_w) < 2 \implies 0 < (2\sigma(t_w))^2 < 4
$$

Multiplying by anchor width $p_w$ yields $b_w \in (0, 4 p_w)$, and symmetrically $b_h \in (0, 4 p_h)$. This bound directly explains YOLOv5's anchor-matching cutoff $\max(w_{\text{gt}} / p_w,\; p_w / w_{\text{gt}}) < 4.0$.

**Grid-sensitivity range derivation:**

For any real logit $t_x$:

$$
0 < \sigma(t_x) < 1 \implies -0.5 < 2\sigma(t_x) - 0.5 < 1.5
$$

Adding grid cell index $c_x$ yields $b_x \in (c_x - 0.5, c_x + 1.5)$, extending half a cell past both boundaries of the current cell.

## Practice Questions

**Q1.** Write YOLOv5's grid-sensitivity formula for $b_x$, and state the resulting range relative to grid cell index $c_x$.
> **Answer:** $b_x = (2\sigma(t_x) - 0.5) + c_x$. Because $\sigma(t_x) \in (0, 1)$, the offset spans $(-0.5, 1.5)$, so $b_x \in (c_x - 0.5, c_x + 1.5)$. This allows predicted centers to cross cell boundaries without saturating the sigmoid.

**Q2.** Derive YOLOv5's bounded width formula for $b_w$ and contrast it with YOLOv3's exponential decoding.
> **Answer:** $b_w = p_w (2\sigma(t_w))^2$. Since $\sigma(t_w) \in (0, 1)$, $(2\sigma(t_w))^2 \in (0, 4)$, so $b_w$ is strictly bounded in $(0, 4 p_w)$. YOLOv3 uses $b_w = p_w e^{t_w}$, which is unbounded above and can produce exploding widths and gradients early in training.

**Q3.** How does YOLOv5's anchor matching differ from Faster Regions with Convolutional Neural Networks (R-CNN)'s Region Proposal Network (RPN) matching, and why is the ratio threshold set to $4.0$?
> **Answer:** Faster R-CNN assigns anchors via intersection over union (IoU) thresholds ($0.7$ positive, $0.3$ negative). YOLOv5 matches anchors by dimension ratio, keeping pairs with $\max(w_{\text{gt}}/p_w, p_w/w_{\text{gt}}, h_{\text{gt}}/p_h, p_h/h_{\text{gt}}) < 4.0$. The value $4.0$ aligns with the decoder's $(0, 4p_w)$ upper bound so anchors are only assigned ground-truth boxes they can represent.

**Q4.** How does SPPF match SPP's receptive field while running faster?
> **Answer:** Instead of running parallel $5 \times 5$, $9 \times 9$, and $13 \times 13$ max-pooling layers, SPPF applies three sequential $5 \times 5$ max-pooling layers and concatenates the input with each stage's output. Two chained $5 \times 5$ pools produce an effective $9 \times 9$ receptive field and three produce $13 \times 13$, with lower compute overhead.

**Q5.** Why does YOLOv5 apply objectness loss weights of $4.0$ (P3), $1.0$ (P4), and $0.4$ (P5)?
> **Answer:** Objectness binary cross-entropy (BCE) loss is averaged over all cells in each feature map. Because P3 ($80 \times 80 $) has $16 \times$ more cells than P5 ($20 \times 20 $), most P3 cells are easy background negatives, diluting the mean gradient contributed by positive small objects. Up-weighting P3 ($4.0\times $) and down-weighting P5 ($0.4\times $) balances objectness supervision across object scales.

---

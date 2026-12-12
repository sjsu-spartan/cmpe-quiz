# YOLOv3 Architecture (Darknet-53, Multi-Scale Prediction)

> **Final exam weight:** this topic is not named in the instructor's final-exam outline, so it carries no stated weight. It is kept for cumulative review.

## Overview

YOLOv1 and YOLOv2 use a single-scale output (a $7 \times 7$ grid for PASCAL VOC in v1, or a $13 \times 13$ grid for $416 \times 416$ COCO-style input in v2). A single grid size cannot represent objects spanning vastly different scales within the same image: small pedestrians, medium cars, and large trucks require different spatial resolutions. YOLOv3 (Redmon and Farhadi, 2018) addresses this by predicting at three scales simultaneously using Darknet-53 and a feature-pyramid-style neck.

**Three output scales for a $416 \times 416$ input image:**

1. **P5 (large objects, stride $32 $):** $13 \times 13$ feature map ($416 / 32 = 13 $). Each cell spans $32 \times 32$ input pixels and targets large objects such as nearby cars and trucks.
2. **P4 (medium objects, stride $16 $):** $26 \times 26$ feature map ($416 / 16 = 26 $). Each cell spans $16 \times 16$ input pixels and targets medium-sized objects.
3. **P3 (small objects, stride $8 $):** $52 \times 52$ feature map ($416 / 8 = 52 $). Each cell spans $8 \times 8$ input pixels and targets small objects such as distant pedestrians and traffic signs.

(At a $640 \times 640$ input size, the same strides $8$, $16$, and $32$ yield $80 \times 80$ for P3, $40 \times 40$ for P4, and $20 \times 20$ for P5.)

**Output tensor dimensions.** Each scale predicts $k = 3$ anchors per spatial location, and each anchor outputs $(t_x, t_y, t_w, t_h, \text{objectness}, 80 \text{ class logits}) = 85$ values on COCO. Total channels per scale are $3 \times 85 = 255$, giving tensor shapes $13 \times 13 \times 255$ (P5), $26 \times 26 \times 255$ (P4), and $52 \times 52 \times 255$ (P3) at $416 \times 416$ input.

**Total candidate boxes across all scales at $416 \times 416$:**

$$
13^2 \times 3 + 26^2 \times 3 + 52^2 \times 3 = 507 + 2{,}028 + 8{,}112 = 10{,}647
$$

At $640 \times 640$ input, the same three scales produce:

$$
3 \times (80^2 + 40^2 + 20^2) = 3 \times (6{,}400 + 1{,}600 + 400) = 25{,}200
$$

**Why three scales are necessary.** On a single $13 \times 13$ grid (stride $32 $), each cell covers $32 \times 32$ pixels. A $16 \times 16$ pixel pedestrian occupies only one quarter of a single cell, leaving too little spatial detail for reliable localization. On the $52 \times 52$ grid (stride $8 $), each cell covers $8 \times 8$ pixels, so the same $16 \times 16$ object spans $2 \times 2$ cells and is far better represented.

YOLOv3 uses independent binary cross-entropy (BCE) per class rather than softmax, supporting multi-label datasets where categories can overlap (such as "person" and "pedestrian").

## Key Concepts

- **Strides and scale assignment:** The three output strides from fine to coarse are $8$ (P3, small), $16$ (P4, medium), and $32$ (P5, large).
- **Why scale-specific heads improve regression conditioning and recall:** Pairing small objects with stride $8$ (`P3`, $80 \times 80$ at $640 \times 640$, retaining fine spatial detail) and large objects with stride $32$ (`P5`, $20 \times 20$, providing broader context) keeps each head's regression offsets close to its own anchor scale. This avoids forcing a single head to predict extreme regression targets across tiny-to-huge boxes and improves recall across all object sizes.
- **Anchor clustering across scales:** Each scale uses $k = 3$ anchors per location ($9$ total priors), selected via $k$-means clustering on the training set's ground-truth box shapes and partitioned from smallest to largest across P3, P4, and P5.
- **Box decoding and gradient stability:** YOLOv3 decodes box widths and heights via $b_w = p_w e^{t_w}$ and $b_h = p_h e^{t_h}$. Because the exponential function is unbounded, large raw predictions $t_w$ or $t_h$ can produce exploding box sizes and unstable gradients, motivating bounded parameterizations in later You Only Look Once (YOLO) designs.
- **Comparing anchor counts across detector families:** YOLOv3's $10{,}647$ candidate boxes at $416 \times 416$ should not be conflated with Faster Regions with Convolutional Neural Networks (R-CNN)'s roughly $16{,}650$ Region Proposal Network (RPN) anchors at $800 \times 600$ (stride $16 $). They belong to different detector families (one-stage multi-scale grid vs. two-stage single-scale RPN) evaluated at different input sizes.
- **YOLOv1 square-root coordinate loss:** Earlier YOLOv1 used $\sqrt{w}$ and $\sqrt{h}$ rather than raw $(w, h)$ in its squared-error coordinate loss to address relative scale sensitivity. A $5$-pixel error on a $15$-pixel box is a $33\%$ distortion, whereas the same $5$-pixel error on a $500$-pixel box is only $1\%$. Since $\frac{d}{dw}\sqrt{w} = \frac{1}{2\sqrt{w}}$, gradients are magnified for small $w$ relative to large $w$. The mechanism is relative scale weighting, not coordinate normalization or non-negativity enforcement.

### Intuition: Why Stride Matters for Small-Object Detection

Scanning a crowd from far away resembles a stride-$32$ ($13 \times 13 $) grid: the overall scene layout is clear, but distant pedestrians collapse into tiny dots within a single cell. Moving closer to inspect fine regions resembles a stride-$8$ ($52 \times 52 $) grid, where each cell covers $8 \times 8$ pixels so a $16$-pixel pedestrian spans $2 \times 2$ cells. Multi-scale prediction pairs each object size with an appropriate spatial stride so both small distant targets and large nearby vehicles receive accurate localization features.

**Architecture sketch:** Darknet-53 (a $53$-layer residual convolutional neural network (CNN) backbone optimized for detection) feeds a top-down feature-pyramid neck that merges deep semantic maps with shallower high-detail maps. Three independent $1 \times 1$ convolutional detection heads produce $255$-channel output tensors at strides $32$ (P5), $16$ (P4), and $8$ (P3).

### ELI5

A single grid cannot suit both a tiny distant pedestrian and a big nearby truck. YOLOv3 therefore looks at the image on three grids at once, coarse, medium, and fine. The fine grid has small cells, so a small object covers several cells and is easier to locate. The coarse grid has big cells that suit big objects. Each cell on each grid guesses three boxes, and each guess carries a box, an objectness score, and one score per class.

## Worked Examples

**Total candidate boxes at $416 \times 416$ ($k = 3$ anchors per scale):**

$$
13^2 \times 3 + 26^2 \times 3 + 52^2 \times 3 = 507 + 2{,}028 + 8{,}112 = 10{,}647
$$

Compared to YOLOv1 ($7 \times 7 \times 2 = 98 $) or single-scale YOLOv2 ($13 \times 13 \times 5 = 845 $), YOLOv3 increases raw candidate coverage substantially to handle small and medium objects alongside large ones.

**Cell stride (pixels per cell) for P3 at $416 \times 416$:**

$$
\text{stride} = \frac{\text{input size}}{\text{grid size}} = \frac{416}{52} = 8 \text{ pixels per cell}
$$

A $16 \times 16$ pixel object spans $(16 / 8) \times (16 / 8) = 2 \times 2$ cells at P3, whereas at P5 (stride $32 $) it spans only $0.5 \times 0.5$ of one cell (one quarter of a cell's area).

**Total raw output values at the P3 scale alone ($416 \times 416$, COCO $80$ classes):**

$$
52 \times 52 \times 3 \times 85 = 2{,}704 \times 255 = 689{,}520 \text{ values}
$$

The fine P3 branch alone generates nearly $700{,}000$ raw scalars before confidence thresholding and non-maximum suppression (NMS), illustrating the compute cost of fine-scale detection.

## Practice Questions

**Q1.** For a $416 \times 416$ image, what are the three output grid sizes in YOLOv3, and what object scale does each target?
> **Answer:** $13 \times 13$ (stride $32$, P5) targets large objects such as nearby cars and trucks; $26 \times 26$ (stride $16$, P4) targets medium objects; $52 \times 52$ (stride $8$, P3) targets small objects such as distant pedestrians and signs.

**Q2.** Why does YOLOv3 produce a fixed number of candidate boxes regardless of how many objects are in the image, and what does each anchor predict?

> **Answer:** Every cell at each of the three scales predicts for each of its $k = 3$ anchors, so the candidate count depends on input size and anchors per cell, not on the scene. Each anchor predicts $4$ box values, $1$ objectness score, and $80$ class logits ($85$ values), which gives $3 \times 85 = 255$ channels per scale on COCO.

**Q3.** Why is multi-scale detection necessary, and what fails if YOLOv3 uses only its coarsest $13 \times 13$ grid?
> **Answer:** Real scenes contain objects spanning wide size ranges. At $416 \times 416$, a $13 \times 13$ grid has stride $32$, so a $16$-pixel pedestrian fills only one quarter of one cell and cannot be localized reliably. Adding the $52 \times 52$ (stride $8 $) and $26 \times 26$ (stride $16 $) branches gives small and medium objects dedicated spatial detail.

**Q4.** For a $416 \times 416$ input, what is the spatial stride in pixels per cell for P3 ($52 \times 52 $), and how many cells does a $16 \times 16$ pixel object cover?
> **Answer:** The stride is $416 / 52 = 8$ pixels per cell. A $16 \times 16$ pixel object covers $2 \times 2$ cells ($16 / 8 = 2$ along each axis), compared to $0.5 \times 0.5$ of one cell at stride $32$.

**Q5.** Which of the three output scales contributes the most raw predictions in YOLOv3, and why does this matter for small objects?

> **Answer:** The finest scale, P3 (stride $8$), has the largest grid and therefore contributes the most predictions. This dense coverage gives small, distant objects such as pedestrians and signs several cells each, which the coarser scales cannot provide.

**Q6.** Why did YOLOv1 apply $\sqrt{w}$ and $\sqrt{h}$ instead of raw $(w, h)$ in its coordinate loss, and what common misconception should be avoided?
> **Answer:** Because standard squared error treats a $5$-pixel error identically on a $15$-pixel box ($33\%$ error) and a $500$-pixel box ($1\%$ error). Differentiating $\sqrt{w}$ gives $\frac{1}{2\sqrt{w}}$, which magnifies gradients for small boxes relative to large boxes. A common incorrect claim is that the square root normalizes coordinates or enforces non-negativity.

---

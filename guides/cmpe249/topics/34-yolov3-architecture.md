# YOLOv3 Architecture (Darknet-53, Multi-Scale Prediction)

## Overview

YOLOv1 and YOLOv2 use a single-scale output (a 7x7 grid for PASCAL VOC in v1, or a 13x13 grid for 416x416 COCO-style input in v2). This is insufficient for detecting objects at vastly different scales within the same image: small pedestrians, medium cars, and large buildings cannot all be represented well by one grid resolution. YOLOv3 (Redmon and Farhadi, 2018) solves this by predicting at three different scales simultaneously, using a feature-pyramid-style structure.

**Three output scales, for a 416x416 input image:**
1. P5 (large objects, stride 32): 13x13 feature map. Each cell covers 32x32 pixels of the input image (receptive field 416/32 = 13). Detects large objects such as cars and trucks.
2. P4 (medium objects, stride 16): 26x26 feature map. Each cell covers 16x16 pixels (416/16 = 26). Detects medium-sized objects.
3. P3 (small objects, stride 8): 52x52 feature map. Each cell covers 8x8 pixels (416/8 = 52). Detects small objects such as pedestrians and small animals.

**Output tensor dimensions.** Each scale predicts 3 anchors per location, and each anchor predicts (x, y, w, h, objectness, 80 class logits) = 85 values. Total channels per scale: 3 anchors x 85 values = 255 channels. Tensor shapes: 13x13x255 (P5), 26x26x255 (P4), 52x52x255 (P3).

**Total candidate boxes across all scales:** 13^2 x 3 + 26^2 x 3 + 52^2 x 3 = 507 + 2,028 + 8,112 = 10,647 total predictions for a 416x416 input.

**Why three scales are necessary.** A single 13x13 grid (stride 32) means each cell covers 32x32 pixels. A 16-pixel-wide pedestrian occupies only about a quarter of one cell, making detection unreliable because the object is badly underrepresented relative to the cell's receptive field. Using a 52x52 grid (stride 8) instead, each cell covers only 8x8 pixels, so the same 16-pixel object now occupies about 2x2 cells, far more representable for the network to learn from.

YOLOv3 also uses binary cross-entropy per class rather than softmax, which allows multi-label predictions (an object can, in principle, belong to more than one overlapping class category).

## Key Concepts

- The three strides to remember, from fine to coarse, are 8, 16, and 32, corresponding to the P3 (small), P4 (medium), and P5 (large) scales respectively.
- Each scale uses k=3 anchors per location, chosen via k-means clustering on the target dataset's ground-truth box shapes (inherited conceptually from YOLOv2's anchor-clustering idea, but now split across three scales rather than one).
- The 10,647 total predictions for YOLOv3 at 416x416 should not be confused with Faster R-CNN's roughly 16,650 anchors at 800x600, stride 16: these come from fundamentally different detector families (one-stage grid-based multi-scale versus two-stage single-scale RPN), use different image sizes, and are not directly comparable counts.
- YOLOv1's loss function used sqrt(w) and sqrt(h) instead of raw (w, h) in its coordinate loss term, specifically to address relative scale sensitivity: a 5-pixel error on a 15-pixel small box is a 33 percent distortion, essentially catastrophic for detection, while the same 5-pixel error on a 500-pixel large box is only a 1 percent error, nearly imperceptible. Standard squared error treats both errors identically because it only measures absolute difference. The derivative of sqrt(w) with respect to w is 1/(2*sqrt(w)), which is large for small w and small for large w. This magnifies the gradient signal for small-box errors relative to large-box errors, forcing the model to localize small objects more precisely rather than letting large objects dominate the training signal. This square-root trick is specific to YOLOv1's original loss design and is a common exam trap: students often guess "to normalize coordinates" or "to ensure non-negative values," both of which are incorrect; the real reason is this relative-scale-sensitivity argument.

### ELI5: why stride matters for small-object detection

Looking for people in a crowd, there are two strategies. Standing far away and viewing the whole crowd from one spot is like a stride-32, 13x13 grid: the general layout is visible, but individual people look like tiny dots and facial features cannot be distinguished. Walking closer and examining smaller sections in detail is like a stride-8, 52x52 grid: now a person occupies a much larger portion of the view, and finer detail becomes visible.

In YOLOv1 and v2's single-scale approach (stride 32), each grid cell covers 32x32 pixels, so a 16-pixel pedestrian is tiny, occupying only about a quarter of a cell, and the model struggles because the object is badly underrepresented. In YOLOv3, adding a 52x52 grid (stride 8) allows fine-grained detection of small objects: the same 16-pixel pedestrian now occupies about 2x2 cells, large enough for the model to extract meaningful features from. This is why multi-scale prediction is critical: different object sizes genuinely need different spatial resolutions to be detected reliably.

**Architecture sketch:** a CNN backbone (Darknet-53) feeds into a feature-pyramid-style structure, which branches into three independent detection heads, one per scale (13x13 for P5/large, 26x26 for P4/medium, 52x52 for P3/small). Each head is an independent 1x1 convolution producing 255 output channels.

## Worked Examples

**Total candidate boxes at 416x416, k=3 anchors per scale:**
13^2 x 3 + 26^2 x 3 + 52^2 x 3 = 507 + 2,028 + 8,112 = 10,647 total predictions. Compare this to YOLOv1's 7x7x2 = 98 predictions, or YOLOv2's single-scale 13x13x5 = 845 predictions (with k=5 anchors): YOLOv3's multi-scale design increases the raw prediction count substantially, trading more compute for much better coverage of object scales.

**Receptive field (pixels per cell) for the P3 scale at 416x416:** receptive field = input_size / grid_size = 416 / 52 = 8 pixels per cell. A 16-pixel object would occupy a 2x2 region of cells (16/8 = 2), a major improvement over the 13x13 grid, where the same object would occupy only about a quarter of a single cell (16/32 = 0.5).

**Total output values at the P3 scale alone:** with 3 anchors per location and 85 values per anchor, 52 x 52 x 3 x 85 = 2,704 x 255 = 689,520 values, equivalently expressed as the tensor shape 52x52x255 = 52x52x(3x85) = 689,520. This illustrates why multi-scale detection is computationally heavier than single-scale: the fine-resolution P3 branch alone produces nearly 700,000 raw output values before any post-processing or NMS.

## Practice Questions

**Q1.** For a 416x416 image, what are the three output grid sizes in YOLOv3, and what object scale does each one target?
> **Answer:** 13x13 (stride 32) targets large objects such as cars and buildings; 26x26 (stride 16) targets medium objects; 52x52 (stride 8) targets small objects such as pedestrians and small animals.

**Q2.** How many total candidate boxes does YOLOv3 produce at 416x416 resolution, and what is the per-scale channel count that leads to this total?
> **Answer:** 13^2 x 3 + 26^2 x 3 + 52^2 x 3 = 507 + 2,028 + 8,112 = 10,647 total predictions. Each scale has 3 anchors x 85 values per anchor (4 box coordinates, 1 objectness score, 80 class logits) = 255 channels, giving tensor shapes of 13x13x255, 26x26x255, and 52x52x255.

**Q3.** Why is multi-scale detection necessary, and what would happen if YOLOv3 used only its coarsest (13x13) grid?
> **Answer:** Objects in real images span vastly different physical sizes, and a single grid resolution cannot represent all of them well. A 13x13 grid (stride 32) means each cell covers 32x32 pixels, far too coarse to reliably detect small objects like a 16-pixel-wide pedestrian, which would occupy less than one full cell. Using only the 13x13 grid would lead to poor localization and many missed detections for small objects. The 52x52 grid (stride 8) gives small objects far more spatial resolution to be represented and detected accurately.

**Q4.** For a 416x416 input, what is the receptive field, in pixels per cell, for the P3 (52x52) scale, and what does this imply for a 16-pixel object?
> **Answer:** Receptive field = 416 / 52 = 8 pixels per cell. A 16-pixel object would occupy a 2x2 region of cells (16/8 = 2), compared to only about a quarter of a single cell at the 13x13 scale (16/32 = 0.5), which is why the fine P3 scale is essential for small-object detection.

**Q5.** With 3 anchors per location at the 52x52 (P3) scale, and each anchor producing 85 values, what is the total number of output values at that scale alone?
> **Answer:** 52 x 52 x 3 x 85 = 2,704 x 3 x 85 = 689,520 values, equivalently the tensor shape 52x52x255. This shows multi-scale detection's compute cost: the finest-resolution branch alone produces nearly 700,000 raw output values.

**Q6.** YOLOv1's original loss function used sqrt(w) and sqrt(h) in its coordinate-error term instead of raw (w, h). Explain the actual reason for this choice, and name a common incorrect explanation students give.
> **Answer:** The real reason is relative scale sensitivity: a fixed absolute pixel error is far more damaging to a small box than to a large box (a 5-pixel error is 33 percent of a 15-pixel box but only 1 percent of a 500-pixel box), yet standard squared error treats both the same since it only measures absolute difference. The derivative of sqrt(w) with respect to w, which is 1/(2*sqrt(w)), is larger for small w, magnifying the gradient for small-box errors relative to large-box errors and forcing the model to localize small objects more precisely. A common incorrect explanation students give is that the square root "normalizes coordinates" or "ensures non-negative values," neither of which is the actual mechanism at work.

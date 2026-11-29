# YOLOv5 Building Blocks (Focus, C3, SPP/SPPF, PAN Head)

## Overview

YOLOv5 keeps YOLOv3/v4's general anchor-based, multi-scale detection framework but fixes two specific numerical issues in how boxes are parameterized relative to their anchors and grid cells: grid sensitivity and dimension instability.

**Grid sensitivity fix.** YOLOv2 and v3 predict the box center as b_x = sigmoid(t_x) + c_x, which constrains the center to the half-open range (c_x, c_x + 1), that is, strictly within the current grid cell. This causes boxes to cluster unnaturally near cell centers and makes it hard for the model to predict a center that should legitimately sit very close to a cell boundary, since sigmoid saturates near 0 and 1.

YOLOv5 instead uses b_x = (2 * sigmoid(t_x) - 0.5) + c_x. Since sigmoid(t_x) is in (0, 1), the term (2 * sigmoid(t_x) - 0.5) is in (-0.5, 1.5), so b_x now ranges over (c_x - 0.5, c_x + 1.5). This lets predicted box centers cross cell boundaries, reducing the unnatural center-clustering effect and making it easier to represent objects that straddle two adjacent cells.

**Dimension stability fix.** Versions v1 through v4 compute width and height as w = p_w * exp(t_w), which is unbounded: for a sufficiently large t_w, the predicted width can grow arbitrarily, which can destabilize training, especially early on when the network's raw outputs are not yet well-calibrated.

YOLOv5 instead uses b_w = p_w * (2 * sigmoid(t_w))^2 and b_h = p_h * (2 * sigmoid(t_h))^2. Since sigmoid(t_w) is in (0, 1), 2 * sigmoid(t_w) is in (0, 2), and squaring gives (2 * sigmoid(t_w))^2 in (0, 4). This bounds b_w to the range (0, 4 * p_w) and b_h to (0, 4 * p_h), preventing the kind of extreme, destabilizing predictions that an unbounded exponential allows.

**Anchor matching.** Rather than using an IoU threshold to decide whether an anchor is responsible for a ground-truth box (as in Faster R-CNN's RPN), YOLOv5 declares a match positive if max(width_ratio, height_ratio) is below 4.0, where the ratios compare the ground-truth box's dimensions to the anchor's dimensions. This directly reflects the (0, 4*p_w) and (0, 4*p_h) bound established by the dimension-stability fix above: an anchor can only be matched to ground truth it could plausibly ever regress to, given the fix's own bounding range.

**Multi-cell assignment.** Each ground-truth object can be assigned to up to 3 grid cells (not just the single cell whose center contains the object, as in earlier YOLO versions), effectively tripling the number of positive training samples per object and improving training signal density.

**Scale-aware objectness loss weighting.** Because the P3 (small-object, fine-resolution) scale has far more grid cells than P5 (large-object, coarse-resolution), its objectness loss is weighted differently to balance gradient contribution across scales: P3 gets a 4.0x weight, P4 gets 1.0x, and P5 gets 0.4x. This compensates for P3 having roughly 16x more cells than P5, which would otherwise let P3's loss dominate training purely due to cell count rather than importance.

## Key Concepts

- The grid-sensitivity and dimension-stability fixes both share the same underlying pattern: replace an unbounded or overly constrained transformation (plain sigmoid, or unbounded exponential) with a bounded, shifted-and-scaled version that gives the network more flexibility where it is needed (crossing cell boundaries) while still preventing runaway predictions (bounded width and height growth).
- The anchor-matching threshold of 4.0 for max(width_ratio, height_ratio) is a direct numerical consequence of the dimension-stability bound of (0, 4*p_w): the design intentionally keeps these two numbers consistent, so an anchor is only ever matched to ground truth it is mathematically capable of regressing toward.
- Multi-cell assignment (up to 3 cells per object) is a training-time data-efficiency trick distinct from the inference-time box-decoding formulas; it increases the number of positive training examples per ground-truth object without changing how a matched cell's prediction is decoded into a final box.
- Scale-aware loss weighting (4.0x/1.0x/0.4x for P3/P4/P5) exists purely to correct for the unequal cell counts across scales; without it, the sheer number of P3 cells would cause its objectness loss term to dominate total loss regardless of how informative those gradients actually are.

### ELI5: why the grid-sensitivity fix matters in practice

If a box's true center should sit almost exactly at the edge between two grid cells, the old formula (sigmoid(t_x) + c_x, confined to (c_x, c_x+1)) forces the network to push its raw output to an extreme value to get close to that edge, since sigmoid saturates slowly near 0 and 1. This makes training harder and biases predicted centers toward the middle of cells. YOLOv5's (2*sigmoid(t_x) - 0.5 + c_x) formula gives the center room to range half a cell-width beyond either edge, so predicting a center near a cell boundary, or even technically just outside the matched cell, requires only a moderate raw output rather than an extreme one.

## Worked Examples

**Dimension-stability bound derivation:** sigmoid(t_w) is in the open interval (0, 1) for any real t_w. Therefore 2 * sigmoid(t_w) is in (0, 2), and squaring a value in (0, 2) gives a result in (0, 4). So b_w = p_w * (2*sigmoid(t_w))^2 is in (0, 4*p_w), and symmetrically b_h is in (0, 4*p_h). This is exactly where the anchor-matching threshold of max(width_ratio, height_ratio) < 4.0 comes from: it is the boundary of what the box-decoding formula can ever actually produce.

**Grid-sensitivity range derivation:** sigmoid(t_x) is in (0, 1), so 2*sigmoid(t_x) is in (0, 2), and 2*sigmoid(t_x) - 0.5 is in (-0.5, 1.5). Adding the cell's top-left corner c_x gives b_x in (c_x - 0.5, c_x + 1.5), a range that straddles the current cell's boundaries on both sides, compared to the old formula's tightly confined (c_x, c_x + 1).

## Practice Questions

**Q1.** Write YOLOv5's grid-sensitivity formula for b_x, and state the range of b_x relative to the grid cell's corner c_x.
> **Answer:** b_x = (2 * sigmoid(t_x) - 0.5) + c_x. Since sigmoid(t_x) is in (0, 1), the term (2*sigmoid(t_x) - 0.5) is in (-0.5, 1.5), so b_x ranges over (c_x - 0.5, c_x + 1.5), allowing the predicted center to cross outside the strict boundaries of the matched grid cell in either direction.

**Q2.** Derive YOLOv5's dimension-stability formula for b_w and show why it is bounded, unlike the formula used in YOLOv1 through v4.
> **Answer:** b_w = p_w * (2 * sigmoid(t_w))^2. Since sigmoid(t_w) is in (0, 1), 2*sigmoid(t_w) is in (0, 2), and squaring gives (2*sigmoid(t_w))^2 in (0, 4), so b_w is in (0, 4*p_w). By contrast, YOLOv1 through v4 use w = p_w * exp(t_w), which is unbounded above as t_w grows, since the exponential function has no upper limit.

**Q3.** How does YOLOv5's anchor-matching rule differ from Faster R-CNN's IoU-based anchor assignment, and why is the specific threshold of 4.0 used?
> **Answer:** Faster R-CNN's RPN assigns anchors as positive, negative, or neutral based on IoU overlap thresholds (0.7 and 0.3) with ground-truth boxes. YOLOv5 instead checks whether max(width_ratio, height_ratio) is below 4.0, comparing the ground-truth box's dimensions directly to the anchor's dimensions, with no IoU computation involved. The threshold of 4.0 is chosen to match the dimension-stability fix's own bound of (0, 4*p_w): an anchor is only matched to ground truth that its box-decoding formula could plausibly ever produce, keeping the matching rule consistent with the regression range.

**Q4.** What is multi-cell assignment in YOLOv5, and what problem does it solve?
> **Answer:** Multi-cell assignment lets each ground-truth object be assigned to up to 3 grid cells, rather than only the single cell whose center contains the object (as in earlier YOLO versions). This increases the number of positive training samples per object, improving training signal density and making better use of the available ground-truth annotations without requiring more labeled data.

**Q5.** Why does YOLOv5 apply different objectness loss weights (4.0x, 1.0x, 0.4x) to the P3, P4, and P5 scales respectively?
> **Answer:** The P3 (fine, small-object) scale has far more grid cells than the P5 (coarse, large-object) scale, roughly 16 times more. Without rebalancing, P3's objectness loss would numerically dominate the total loss simply because it sums over many more cells, not because its gradient signal is inherently more important. Weighting P3 down relative to its raw cell count (while weighting P5 up) balances the gradient contribution across scales so that no single scale dominates training purely due to its grid resolution.

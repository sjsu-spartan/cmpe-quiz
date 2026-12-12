# Classification vs. Detection, and the Detector Design Space

> **Final exam weight:** this topic is not named in the instructor's final-exam outline, so it carries no stated weight. It is kept for cumulative review.

## Overview

Image classification and object detection frequently share the exact same convolutional neural network (CNN) backbone, yet they diverge sharply in how they consume that backbone's outputs. In the classification pathway, the deepest backbone stage $C_5$ passes through global adaptive average pooling ($\text{AdaptiveAvgPool2d}(1, 1) $), which collapses the entire 2D spatial grid down to a single scalar per channel. The resulting tensor is flattened and passed through a fully connected linear layer to emit one vector of class logits per image. By design, global pooling removes spatial position information because whole-image classification asks only "what is in this image" rather than "where are all the objects."

The object detection pathway preserves and aggregates spatial geometry across multiple scales. Instead of taking only $C_5$, a detector extracts intermediate stages $C_3$, $C_4$, and $C_5$ and feeds them through a multi-scale neck such as Feature Pyramid Network (FPN), Path Aggregation Network (PANet), or Bidirectional Feature Pyramid Network (BiFPN). The fused pyramid maps feed into dense anchor heads, anchor-free point/center heads, or sparse Transformer object queries, outputting many localized bounding boxes and class scores per image rather than a single global vector.

Within object detection itself, modern architectures span a broad **detector design space** defined by how candidate objects are represented and decoded:
- **Two-stage region-proposal detectors** (Regions with Convolutional Neural Networks (R-CNN), Fast R-CNN, Faster R-CNN): generate candidate regions first, then pool per-region features for classification and box refinement.
- **Anchor-based one-stage detectors** (Single Shot MultiBox Detector (SSD), RetinaNet, YOLOv3 to YOLOv5): tile predefined anchor boxes across every pyramid grid cell and predict offsets and classes in one pass.
- **Anchor-free detectors** (FCOS, CenterNet, YOLOv8): represent objects directly by spatial points or object centers and regress distances to box edges or width/height, eliminating hand-tuned anchor hyperparameters.
- **Query-based Transformer detectors** (detection transformer (DETR), Deformable DETR, DINO): use learned object queries with cross-attention and bipartite matching to predict an unordered set of boxes directly, modeling global scene context.

In production autonomous driving stacks, no single point in this design space dominates every perception requirement. Consequently, autonomous vehicle (AV) perception systems commonly deploy **hybrid architectures**: dense convolutional heads handle latency-critical 2D/3D object detection, Transformer query heads supply global scene context and cross-camera association, and task-specific heads produce non-box outputs such as lane geometry, dense depth, and 3D occupancy.

## Key Concepts

- **Classification pathway:** $C_5 \to \text{AdaptiveAvgPool2d}(1, 1) \to \text{Flatten} \to \text{Linear (FC logits)}$, outputting one class-score vector per image.
- **Detection pathway:** $C_3, C_4, C_5 \to \text{FPN/PAN/BiFPN neck} \to \text{Dense anchors, center points, or queries}$, outputting many localized bounding boxes per image.
- **Core structural divergence:** Classification discards spatial coordinates via global average pooling to make one image-level decision; detection preserves multi-scale spatial grids to make many localized decisions.
- **Anchor-free detection (FCOS, CenterNet):** Predicts object classes and box extents directly from spatial grid points or object centers instead of predefined multi-scale anchor templates.
- **Hybrid AV perception stacks:** Combine dense heads (low-latency detection), Transformer heads (global scene context), and task-specific heads (lanes, depth, occupancy) on top of shared multi-scale backbones.

### ELI5

A classifier answers one question about a whole photo: what is in it? To do that it averages away all position information and outputs one list of scores. A detector has to say what is where, for many objects at once, so it keeps the position grids from several depths and mixes them in a neck. It then makes many box guesses per image. There are several ways to organize those guesses: proposals first, anchors, center points, or learned queries. Real driving systems often mix more than one.

## Worked Examples

**Tensor-shape divergence on a $640 \times 640$ input image.** Assume a ResNet-50 backbone extracts $C_3$ ($[1, 512, 80, 80] $), $C_4$ ($[1, 1024, 40, 40] $), and $C_5$ ($[1, 2048, 20, 20] $) for a $10$-class driving dataset:

- **Classification branch:**
  1. Take $C_5$ of shape $[1, 2048, 20, 20]$.
  2. Apply $\text{AdaptiveAvgPool2d}(1, 1) \to [1, 2048, 1, 1]$.
  3. Flatten $\to [1, 2048]$, then linear layer $(2048 \to 10) \to [1, 10]$.
  4. Result: $1$ vector of $10$ class logits; all $20 \times 20 = 400$ spatial locations are averaged away.

- **Detection branch (FPN neck at $256$ channels, $A = 3$ anchors per cell):**
  1. Project and fuse $C_3, C_4, C_5$ into $P_3$ ($80 \times 80 $), $P_4$ ($40 \times 40 $), and $P_5$ ($20 \times 20 $), each with $256$ channels.
  2. Total spatial locations across the three scales:

$$
N_{\text{cells}} = 80^2 + 40^2 + 20^2 = 6{,}400 + 1{,}600 + 400 = 8{,}400
$$

  3. With $A = 3$ anchors per cell, the dense head evaluates $8{,}400 \times 3 = 25{,}200$ localized candidate boxes per image (each with box coordinates and class scores) before confidence thresholding and non-maximum suppression (NMS).

## Practice Questions

**Q1.** What happens to spatial geometry in the classification pathway that does not happen in the object detection pathway?

> **Answer:** The classification pathway passes $C_5$ through $\text{AdaptiveAvgPool2d}(1, 1)$ and flattening, collapsing the entire 2D spatial grid into one image-level vector and erasing object locations. The detection pathway instead preserves spatial grids across $C_3$, $C_4$, and $C_5$, fuses them via a feature pyramid neck, and predicts many localized bounding boxes per image.

**Q2.** Why does object detection pull $C_3$, $C_4$, and $C_5$ from the backbone rather than using only $C_5$ as classification does?

> **Answer:** Classification requires one global semantic label per image, so the semantically richest stage $C_5$ suffices. Object detection must locate objects spanning huge scale differences, requiring the fine spatial resolution of $C_3$ alongside the deeper semantics of $C_4$ and $C_5$ fused through an FPN, PANet, or BiFPN neck.

**Q3.** How do anchor-free detectors such as FCOS and CenterNet represent objects differently from anchor-based detectors?

> **Answer:** Instead of tiling predefined anchor boxes of fixed scales and aspect ratios at every feature cell and regressing offsets from them, anchor-free detectors represent objects directly via spatial points or object centers and predict box distances or dimensions directly from those locations.

**Q4.** Why do production autonomous driving stacks combine hybrid heads across the detector design space rather than using one uniform head architecture?

> **Answer:** Different driving perception tasks have conflicting demands: dense convolutional heads deliver predictable low latency for 2D/3D object detection, Transformer heads capture global cross-object and multi-camera context, and task-specific heads represent structured non-box outputs such as lanes, dense depth, and 3D occupancy.

**Q5.** Why does a dense single-point head across $P_3$, $P_4$, and $P_5$ make many more predictions than a classification head, and which level contributes the most?

> **Answer:** A dense head predicts at every grid cell of every pyramid level, so the number of predictions is the total cell count across levels, while a classification head makes one prediction per image. The finest level, $P_3$ (stride $8$), contributes the most cells because its grid is the largest, which is also why it handles small objects.

---

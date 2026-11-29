# Fast R-CNN: Sharing Computation and End-to-End Training

## Overview

Fast R-CNN (Girshick 2015) unifies the SVM plus regression pipeline into a single multi-task loss and makes the entire detection pipeline differentiable. It sits in the evolution between SPP-Net (which solved redundant computation but could not fine-tune the CNN) and Faster R-CNN (which removes the dependency on external region proposals).

**SPP-Net's contribution first:** R-CNN's bottleneck is redundant computation, every region proposal requires a full forward pass through the CNN, but many regions overlap in the original image. SPP-Net's key innovation is to run the CNN once on the full image, then extract features for each region from the precomputed feature map using spatial pyramid pooling (SPP). SPP pools an arbitrary-sized feature map at multiple scales (for example 4x4, 2x2, and 1x1 grids), producing a fixed-length vector regardless of region size. Consequence: one forward pass instead of 2,000, a 10 to 100x speed improvement. Limitation: SPP-Net still cannot fine-tune convolutional layers, because backpropagation through SPP across proposals from different images was infeasible with the methods available at the time.

**Fast R-CNN's key changes:**
1. Replace SPP with RoI Pooling: a simpler fixed-grid pooling (for example 7x7) applied per region. RoI Pooling computes max-pooling within each grid cell.
2. A single unified loss combining classification and bounding-box regression: L = L_cls(p, u) + lambda * [u >= 1] * L_loc(t^u, v).
3. End-to-end training: gradients flow from the loss all the way back to the CNN backbone.

**Multi-task loss design:**
- L_cls: cross-entropy for class prediction (C+1 classes including background).
- L_loc: smooth-L1 loss for the four bounding-box coordinates (x, y, w, h).
- The indicator [u >= 1] restricts localization loss to positive (foreground) regions only; u is the true class, and u = 0 means background.

**Smooth-L1 loss** prevents gradient explosion from bad proposals:
smooth_L1(x) = 0.5 * x^2 if |x| < 1, else |x| - 0.5.

Fast R-CNN achieves roughly a 170x speedup over the original R-CNN.

## Key Concepts

- RoI Pooling divides a region's feature-map crop into a fixed H x W grid (commonly 7x7) and max-pools within each cell, regardless of the original region's size.
- RoI Pooling is simpler than SPP (one grid size instead of multiple pyramid scales) and, critically, is fully differentiable, which is what enables true end-to-end training.
- The indicator [u >= 1] matters: without it, the model would waste gradients trying to refine background boxes, which have no object to localize.
- Why smooth-L1 instead of plain L2: for large residual errors, L2's squared penalty and gradient both grow without bound (for example an error of 10 gives L2 loss 100 and gradient 20), while smooth-L1's gradient is clamped to plus-or-minus 1 once |x| exceeds 1. This keeps training stable even when some proposals are very bad.
- Fast R-CNN still depends on an external proposal mechanism (Selective Search) for its region candidates; it does not yet generate its own proposals. That final piece is what Faster R-CNN adds.

### ELI5: what RoI Pooling does, and why it beats SPP

Imagine a feature map as a 64x64 grid of numbers. A region proposal might cover pixels 10 to 30 in x and 15 to 50 in y, an irregular shape. A fixed-size feature vector must be extracted from this region to feed the classifier.

RoI Pooling does this by: (1) mapping the region onto the feature map approximately, (2) dividing the region into a fixed grid (for example 7x7), (3) max-pooling within each grid cell, and (4) outputting a 7x7 grid, or 49 cells, of features.

No matter the region's original size, whether 10 pixels or 1,000 pixels, the output is always 7x7. Unlike SPP, RoI Pooling is fully differentiable, allowing backpropagation through it.

SPP-Net tried a related idea but used multiple scales (4x4, 2x2, 1x1), which made backpropagation much harder to implement correctly. Fast R-CNN simplified this to a single fixed grid size, which is what made the whole pipeline trainable end-to-end.

## Worked Examples

**SPP fixed-length vector example.** For a region covering 63x63 features, pooled at 4x4, 2x2, and 1x1:
- 4x4 pooling: 16 pools of about 15x15 each, giving 16 values per channel.
- 2x2 pooling: 4 pools of about 31x31 each, giving 4 values per channel.
- 1x1 pooling: 1 pool, giving 1 value per channel.
- Total: (16 + 4 + 1) x channels = 21 x channels, a fixed-length vector regardless of the original 63x63 region size.

**RoI Pooling example.** A region covering 63x63 features divided into a 7x7 grid gives 49 cells of roughly 9x9 each. Max-pooling within each cell produces a 7x7 x channels output, simpler than SPP's multi-scale concatenation.

**Smooth-L1 versus L2 gradient comparison.** For a residual error of x = 10:
- L2 loss: x^2 = 100, gradient = 2x = 20 (large).
- Smooth-L1 loss: |x| - 0.5 = 9.5, gradient = plus-or-minus 1 (clamped).

This clamping is what prevents a single bad proposal, with a huge coordinate error, from dominating the training gradient and destabilizing the whole network.

## Practice Questions

**Q1.** What problem does SPP-Net solve relative to R-CNN, and why can't SPP-Net support fine-tuning of the CNN?
> **Answer:** SPP-Net solves the redundant forward-pass problem by running the CNN once on the full image, then extracting features for all regions from a single shared feature map. It cannot support CNN fine-tuning because backpropagation through SPP across regions drawn from different images in a batch was infeasible with the techniques available at the time, since gradient computation would need to coordinate updates across regions at different spatial positions in different source images.

**Q2.** What is the key change in Fast R-CNN that enables end-to-end training?
> **Answer:** Fast R-CNN unifies classification and bounding-box regression into a single differentiable multi-task loss, L = L_cls + lambda * L_loc. This lets gradients flow from the loss all the way back to the CNN backbone, enabling true backpropagation through the entire network. The indicator [u >= 1] ensures the localization loss only applies to positive (object) regions.

**Q3.** In the Fast R-CNN multi-task loss, why is the indicator [u >= 1] necessary?
> **Answer:** The indicator restricts localization loss to positive (foreground) regions only. Background regions (u = 0) should not incur bounding-box regression loss, since there is no object there to localize. Without this indicator, the model would waste gradient signal trying to refine meaningless background boxes.

**Q4.** Why is RoI Pooling considered an improvement over SPP-Net for training a detector?
> **Answer:** RoI Pooling is simpler, using a single fixed grid (such as 7x7) instead of SPP's multiple pyramid scales, and it is fully differentiable, which allows gradients to flow back to the CNN backbone during end-to-end training. SPP-Net's multi-scale pooling made backpropagation complex and impractical at the time, so Fast R-CNN's simplification to one fixed grid enabled the first truly end-to-end trainable two-stage detector.

**Q5.** Derive the smooth-L1 loss and explain why it is preferred over plain L2 loss for bounding-box regression.
> **Answer:** smooth_L1(x) = 0.5 * x^2 if |x| < 1, else |x| - 0.5, with gradient equal to x for |x| < 1 and plus-or-minus 1 for |x| >= 1. L2 loss's gradient grows linearly without bound (for x = 10, gradient = 20), while smooth-L1's gradient is capped at plus-or-minus 1 for large residuals. This prevents gradient explosion from a single bad region proposal (for example one with a huge coordinate offset from Selective Search), making training far more stable, especially since most region proposals in a typical image are background with potentially large, meaningless coordinate residuals.

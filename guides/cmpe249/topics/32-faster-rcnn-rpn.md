# Faster R-CNN and the Region Proposal Network (RPN)

## Overview

Faster R-CNN (Ren et al. 2016) removes the dependency on the external Selective Search algorithm by learning to generate proposals with a trained Region Proposal Network (RPN). This is the final piece needed to make a two-stage detector fully end-to-end: R-CNN was slow and non-differentiable, SPP-Net fixed redundant computation but not fine-tuning, Fast R-CNN made the classification and regression head end-to-end but still depended on external proposals, and Faster R-CNN makes proposal generation itself learned and differentiable.

**RPN architecture.** A small 3x3 convolution is applied densely to the CNN feature map, with shared weights across all spatial locations. At each location, the RPN predicts:
- 2k objectness scores (object vs. background) for k anchors at that location.
- 4k bounding-box adjustments (regression targets) for the same k anchors.

**Anchor design.** Each anchor is defined by a scale and an aspect ratio.
- Scales (three, covering small to large objects): s = 128 (area 128x128), s = 256 (area 256x256), s = 512 (area 512x512).
- Aspect ratios (three, covering different object shapes): r = 1:1 (square), r = 1:2 (tall), r = 2:1 (wide).
- Total anchors per spatial location: k = 3 scales x 3 ratios = 9.
- Each anchor's width and height: w = s * sqrt(1/r), h = s * sqrt(r). Example (s=256, r=1:1): w=256, h=256. Example (s=256, r=1:2): w=181, h=256. Example (s=256, r=2:1): w=256, h=181.

**Computing total anchors for a given image.** The RPN runs on a feature map produced by the CNN backbone at a fixed stride (commonly 16 for ResNet-50 in Faster R-CNN). Feature map size: H_feat = floor(H / stride), W_feat = floor(W / stride). Total anchors = H_feat x W_feat x k.

**Anchor assignment during training** (critical for computation questions):
- Positive: IoU >= 0.7 with any ground-truth box, OR the single anchor with the highest IoU for a given ground-truth box (even if that IoU is below 0.7, to guarantee every ground-truth object has at least one positive anchor).
- Negative: IoU < 0.3 with all ground-truth boxes.
- Neutral: IoU in [0.3, 0.7). These are ignored entirely in the loss.

**Bounding-box regression targets (log-space for width and height):**
- t_x = (x - x_a) / w_a, t_y = (y - y_a) / h_a (linear, relative to anchor center and size).
- t_w = ln(w / w_a), t_h = ln(h / h_a) (log-space).
- Inversion at test time: x = t_x * w_a + x_a, y = t_y * h_a + y_a, w = exp(t_w) * w_a, h = exp(t_h) * h_a.

**RPN loss (multi-task):** L_RPN = sum_i L_cls(p_i, label_i) + lambda * sum_i p_i_star * L_reg(t_i, t_i_star), where L_cls is binary cross-entropy (object vs. background) and L_reg is smooth-L1 on the four box coordinates. Lambda is typically set around 10 (tuned for balance between the two loss terms).

**Training pipeline.** Historically trained in two stages: first train the RPN end-to-end using the anchor assignment rule, then use the trained RPN's proposals to train the Fast R-CNN detection head. Some implementations train both jointly with a shared backbone.

**Speed.** About 20ms per image on GPU (real-time), compared to roughly 45 seconds for R-CNN.

## Key Concepts

- Faster R-CNN's single biggest innovation is that proposals are now learned and differentiable, rather than hand-crafted by Selective Search; every component of the pipeline can now be trained end-to-end.
- Why log-space for width and height but linear for x, y: log-space guarantees a positive result after exponentiating at inference time (w = exp(t_w) * w_a is always positive), whereas a naive linear adjustment could in principle produce a negative width or height, which is invalid.
- RPN output tensor shape for an H_feat x W_feat feature map: objectness map is H_feat x W_feat x 2k, bbox regression map is H_feat x W_feat x 4k, often described combined as H_feat x W_feat x 6k (54 channels when k=9).
- After the RPN generates roughly 16,650 anchors (for an 800x600 image at stride 16), these are filtered by non-maximum suppression down to about 2,000 proposals before being passed to the Fast R-CNN detection head. This intermediate NMS step is easy to forget.
- During training, the RPN samples a balanced mini-batch of anchors (commonly 256 per image: 128 positive, 128 negative) rather than using all ~16,650, because the vast majority of anchors are negative (background), and training on all of them would bias the model toward always predicting background.

### ELI5: why anchor count matters for memory and speed

For 16,650 anchors, the RPN predicts 2 values (object or background scores) and 4 values (box adjustments) per anchor, for a total of 16,650 x 6 = 99,900 output values. During training, IoU must be computed between every anchor and every ground-truth box to assign positive, negative, or neutral labels, and the assignment must be stored for every anchor, though loss is only computed on the sampled subset (for example 256 anchors per image).

If the anchor count doubles (from a larger feature map or more scales), memory and computation roughly quadruple, because feature map area scales with the square of 1/stride. This is the core design tension: too many anchors causes a memory and compute explosion, too few anchors fails to cover all the object scales and aspect ratios present in real images. Modern detectors resolve this with multi-scale pyramids (for example YOLOv3's P3, P4, P5 levels), spreading the anchor budget across resolutions tuned to different object sizes.

## Worked Examples

**Standard case: 800x600 image, stride 16, k=9.**
- Feature map: floor(800/16) x floor(600/16) = 50 x 37 = 1,850 spatial locations.
- Anchors per location: k = 9.
- Total anchors: 1,850 x 9 = 16,650.
- Objectness output: 1,850 x 9 x 1 = 16,650 values (or expressed as 50x37x18 for the 2k-channel objectness map).
- Bbox regression output: 1,850 x 9 x 4 = 66,600 values (or 50x37x36 for the 4k-channel regression map).
- Combined RPN output tensor: 50 x 37 x 54 (54 = 2k + 4k = 18 + 36).

**Smaller image: 640x480, stride 16, k=9.**
- Feature map: floor(640/16) x floor(480/16) = 40 x 30 = 1,200 spatial locations.
- Total anchors: 1,200 x 9 = 10,800.

**Smaller image: 600x400, stride 16, k=9.**
- Feature map: floor(600/16) x floor(400/16) = 37 x 25 = 925 spatial locations.
- Total anchors: 925 x 9 = 8,325.

**Doubling the image size: 800x600 versus 1600x1200, same stride 16.**
- Original: 50 x 37 x 9 = 16,650.
- Doubled: 100 x 75 x 9 = 67,500.
- Ratio: 67,500 / 16,650 is approximately 4.05, roughly 4x. This confirms anchor count grows quadratically with linear image size, since both height and width feature-map dimensions double.

**Gradient explosion example for a very mismatched anchor and ground truth** (illustrates why log-space and smooth-L1 both matter): an anchor at (100,100) with width 50, height 50, matched to a ground truth at (10,10) with width 200, height 200. Residuals: delta-x = 10 - 100 = -90, delta-w = ln(200/50) = ln(4) is about 1.4. Under L2 loss, (delta-x)^2 = 8,100, giving a gradient proportional to 2 x 8,100 = 16,200, far too large. Under smooth-L1, since |delta-x| = 90 > 1, loss = 90 - 0.5 = 89.5 with gradient clamped to plus-or-minus 1; since |delta-w| = 1.4 > 1, loss = 1.4 - 0.5 = 0.9 with gradient also clamped to plus-or-minus 1. The maximum gradient from this very bad match is capped at 1.0, preventing training instability even when a poorly-matched anchor produces a huge raw coordinate residual.

## Practice Questions

**Q1.** For an input image of 600x400 pixels with stride 16 and k=9 anchors per location, how many total anchors are there?
> **Answer:** Feature map: floor(600/16) x floor(400/16) = 37 x 25 = 925 spatial locations. Total anchors: 925 x 9 = 8,325.

**Q2.** What are the three scales and three aspect ratios used in Faster R-CNN's standard anchor design, and how many total anchors per location does this produce?
> **Answer:** Scales: 128, 256, and 512 pixels, covering small, medium, and large objects. Aspect ratios: 1:1 (square), 1:2 (tall), and 2:1 (wide). Total: k = 3 x 3 = 9 anchors per spatial location.

**Q3.** If the RPN produces a 50x37 feature map with 9 anchors per location, what are the shapes of the two RPN output maps?
> **Answer:** Objectness scores: 50 x 37 x 9 (one score per anchor at each location, or equivalently 50x37x18 if counting both object and background logits separately), giving 16,650 anchor-level scores. Bbox regression: 50 x 37 x 36 (4 coordinates x 9 anchors per location), giving 66,600 values. Combined, the RPN output tensor is 50 x 37 x 54.

**Q4.** If you double the input image size from 800x600 to 1600x1200 while keeping stride 16 fixed, how does the anchor count change, and by what factor?
> **Answer:** Original: (800/16) x (600/16) x 9 = 50 x 37 x 9 = 16,650. New: (1600/16) x (1200/16) x 9 = 100 x 75 x 9 = 67,500. The factor is 67,500 / 16,650, approximately 4.05, roughly 4x. Anchor count grows quadratically with linear image size because feature-map area scales with the square of the linear scale factor.

**Q5.** In Faster R-CNN training, the RPN samples 256 anchors per image (128 positive, 128 negative) out of roughly 16,650 total. Why is this sampling necessary?
> **Answer:** There is severe class imbalance: the vast majority of anchors are negative (background), with only a small fraction positive (sufficient overlap with a ground-truth object). Training on all 16,650 anchors would heavily weight the background class, causing the model to become overconfident in predicting "no object" and to miss real objects. Sampling an equal number of positive and negative anchors (128 each) balances the training signal so gradients from both classes contribute equally, preventing the model from collapsing toward always predicting background.

**Q6.** Explain the RPN anchor assignment rule (positive, negative, neutral). Why use three categories instead of a simple positive/negative split?
> **Answer:** Positive: IoU >= 0.7 with any ground truth, meaning the anchor is well-explained by that object. Negative: IoU < 0.3 with all ground truths, meaning the anchor is far from any object and should be trained as background. Neutral: IoU in [0.3, 0.7), an ambiguous zone excluded from the loss entirely. Three categories prevent anchors with ambiguous overlap (for example IoU = 0.5) from sending conflicting gradient signals, since such an anchor could plausibly be argued as either a weak positive or a weak negative.

**Q7.** Why are the bounding-box regression targets t_w and t_h expressed in log-space rather than linearly?
> **Answer:** Log-space guarantees positive dimensions after inversion. If width and height adjustments were predicted linearly and simply added to the anchor's width and height, a large negative adjustment could produce an invalid negative width or height. Using w = exp(t_w) * w_a guarantees w > 0 for any real-valued t_w, since the exponential function is always positive. This is both numerically more stable and structurally prevents invalid box predictions. Note that x and y targets remain linear since center coordinates do not have this positivity constraint.

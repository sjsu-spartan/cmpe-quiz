# PointPillars BEV Backbone and Anchor Head

> **Final exam weight:** Module 3, 3D LiDAR Object Detection and Multi-Benchmark Evaluation: **15% of the exam** (post-midterm), the instructor's figure. Topic: PointPillars and CenterPoint, about **7.5% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M3 | phase=post | topic="PointPillars and CenterPoint" | weight=15.0% -->

## Overview

After scatter, PointPillars holds a dense BEV pseudo-image of shape $[1, 64, 496, 432]$. A 2D convolutional BEV backbone converts this pseudo-image into a multi-scale feature map by downsampling across three stride levels and upsampling them back to a common resolution. A lightweight anchor head made of three parallel $1 \times 1$ convolutions then predicts, at every BEV output cell and for every anchor, class scores, 3D box residuals, and orientation direction bins.

## Key Concepts

- **Three downsampling blocks.** The 2D backbone applies three sequential top-down blocks using $3 \times 3$ convolutions (each block starts with a stride-2 $3 \times 3$ convolution followed by stride-1 $3 \times 3$ convolutions: 3 extra layers in Block 1, and 5 extra layers in Blocks 2 and 3). Relative to the $496 \times 432$ input:
  - Block 1 outputs $64$ channels at stride $2$ ($248 \times 216 $).
  - Block 2 outputs $128$ channels at stride $4$ ($124 \times 108 $).
  - Block 3 outputs $256$ channels at stride $8$ ($62 \times 54 $).
- **Upsampling deblocks.** Three transposed convolutions map each scale to the common $248 \times 216$ resolution with $128$ channels:
  - Deblock 1 uses a $1 \times 1$ transposed convolution with stride $1$ on Block 1 ($64 \to 128$ channels).
  - Deblock 2 uses a $2 \times 2$ transposed convolution with stride $2$ on Block 2 ($128 \to 128$ channels).
  - Deblock 3 uses a $4 \times 4$ transposed convolution with stride $4$ on Block 3 ($256 \to 128$ channels).
- **Multi-scale concatenation.** Concatenating the three $128$-channel upsampled maps along the channel axis produces `spatial_features_2d` of shape $[B, 384, 248, 216]$, combining fine spatial detail from Block 1 with wider receptive-field context from Blocks 2 and 3.
- **Anchor head convolutions.** Three parallel $1 \times 1$ convolutions run on the $384$-channel map. For $3$ classes (car, pedestrian, cyclist) and $2$ anchor rotations ($0^\circ$ and $90^\circ $), there are $A = 3 \times 2 = 6$ anchors per location:
  - `conv_cls` outputs $6 \times 3 = 18$ channels ($3$ class logits per anchor).
  - `conv_box` outputs $6 \times 7 = 42$ channels ($7$ box residuals per anchor: $x, y, z, l, w, h, \theta $).
  - `conv_dir_cls` outputs $6 \times 2 = 12$ channels ($2$ heading-direction bin logits per anchor).
- **Layout permutation and flattening.** Each head output is permuted from channel-first $[N, C, H, W]$ to channel-last $[N, H, W, C]$ via permutation $(0, 2, 3, 1)$, then reshaped across all spatial cells and anchors into `batch_cls_preds` of shape $[1, 321408, 3]$ and `batch_box_preds` of shape $[1, 321408, 7]$.
- **Class-specific anchor priors.** Anchor counts per BEV location follow $N_{\text{classes}} \times N_{\text{rotations}}$ when each class carries one canonical 3D box size prior. Anchor dimensions depend on the target dataset and object class.
- **Pitfall: BEV output stride doubles cell size.** Because the highest-resolution output map is at stride $2$ ($248 \times 216 $), each head location spans $0.32\text{ m} \times 0.32\text{ m}$ rather than the $0.16\text{ m}$ input pillar width. Small objects such as pedestrians cover only a few cells on this output grid.
- **Pitfall: output channels versus anchor count.** A head's output channel count equals anchors per location multiplied by values per anchor. An $18$-channel `conv_cls` output represents $6$ anchors with $3$ class logits each, not $18$ separate anchors.

### ELI5: why the head uses 1 x 1 convolutions

A $1 \times 1$ convolution inspects one BEV cell at a time and applies a shared linear map from its $384$ channels to the prediction channels without looking at neighboring cells. Because the multi-scale 2D backbone has already gathered neighborhood context into every cell's $384$-dimensional vector, the head only needs a compact per-location projection.

## Worked Examples

**Tensor shape trace.** Starting from a single-frame pseudo-image of shape $[1, 64, 496, 432]$:

- Block 1 (stride 2): $[1, 64, 248, 216]$
- Block 2 (stride 4): $[1, 128, 124, 108]$
- Block 3 (stride 8): $[1, 256, 62, 54]$
- Deblocks 1, 2, and 3: each outputs $[1, 128, 248, 216]$
- Concatenated `spatial_features_2d`: $[1, 384, 248, 216]$

**Final BEV cell size.** On a $69.12\text{ m} \times 79.36\text{ m}$ scene, the $248 \times 216$ head grid has cell width:

$$
\Delta x = \frac{69.12}{216} = 0.32\text{ m}, \qquad \Delta y = \frac{79.36}{248} = 0.32\text{ m}
$$

This is twice the $0.16\text{ m}$ pillar width.

**Anchor and prediction counts.** The output grid contains $248 \times 216 = 53,568$ spatial locations. With $6$ anchors per location:

- Total anchors per frame: $53,568 \times 6 = 321,408$
- Class logits: $321,408 \times 3 = 964,224$
- Box residual values: $321,408 \times 7 = 2,249,856$
- Direction logits: $321,408 \times 2 = 642,816$

**Head parameter count.** Each $1 \times 1$ convolution with $C_{\text{in}}$ inputs, $C_{\text{out}}$ outputs, and bias has $C_{\text{in}} C_{\text{out}} + C_{\text{out}}$ parameters:

- `conv_cls`: $384 \times 18 + 18 = 6,930$
- `conv_box`: $384 \times 42 + 42 = 16,170$
- `conv_dir_cls`: $384 \times 12 + 12 = 4,620$
- Total across all three heads: $6,930 + 16,170 + 4,620 = 27,720$ parameters (excluding the backbone)

## Practice Questions

**Q1.** Trace the tensor shape from the $[1, 64, 496, 432]$ pseudo-image through Blocks 1 to 3, Deblocks 1 to 3, and the concatenated BEV feature map.

> **Answer:** The input is $[1, 64, 496, 432]$. Block 1 downsamples to $[1, 64, 248, 216]$, Block 2 to $[1, 128, 124, 108]$, and Block 3 to $[1, 256, 62, 54]$. Deblock 1 ($1 \times 1$, stride $1 $) maps Block 1 to $[1, 128, 248, 216]$; Deblock 2 ($2 \times 2$, stride $2 $) upsamples Block 2 to $[1, 128, 248, 216]$; Deblock 3 ($4 \times 4$, stride $4 $) upsamples Block 3 to $[1, 128, 248, 216]$. Concatenating the three maps along the channel dimension yields $[1, 384, 248, 216]$.

**Q2.** Deblock 3 uses a $4 \times 4$ transposed convolution with stride $4$. Why does this align Block 3 with Block 1 without overlapping output kernels?

> **Answer:** Block 3 has spatial resolution $62 \times 54$. Applying stride $4$ yields $62 \times 4 = 248$ and $54 \times 4 = 216$, matching Block 1 exactly. Choosing kernel size equal to stride ($4 \times 4$ with stride $4 $) tiles each upsampled $4 \times 4$ output patch without overlap, avoiding checkerboard overlap artifacts from uneven kernel summation.

**Q3.** Explain how $6$ anchors per BEV location arise in a $3$-class KITTI PointPillars model and why `conv_box` outputs $42$ channels.

> **Answer:** Each of the $3$ classes (car, pedestrian, cyclist) has its own size prior placed at $2$ yaw orientations ($0^\circ$ and $90^\circ $), producing $3 \times 2 = 6$ anchors per BEV cell. Because each anchor regresses $7$ box residual parameters $(x, y, z, l, w, h, \theta)$, `conv_box` requires $6 \times 7 = 42$ output channels.

**Q4.** Why are $1 \times 1$ convolutions sufficient for the PointPillars anchor head even though they have a $1 \times 1$ receptive field?

> **Answer:** Spatial context across multiple scales has already been aggregated into each cell's $384$-channel vector by the three $3 \times 3$ downsampling blocks and upsampling deblocks. A $1 \times 1$ convolution applies a shared per-cell linear projection to produce class, box, and direction outputs while keeping head cost low ($27,720$ parameters total).

**Q5.** Suppose a detector keeps the same BEV output grid and backbone, adds a fourth class (one size prior per class), and keeps $2$ rotations. Which of the three head convolutions change width, and why?

> **Answer:** All three change. Anchors per location rise because they equal classes times rotations. `conv_cls` width is anchors times class logits per anchor, so both factors grow. `conv_box` width is anchors times $7$, and `conv_dir_cls` width is anchors times $2$, so each grows only through the anchor count. The $384$-channel backbone input is unchanged.

---

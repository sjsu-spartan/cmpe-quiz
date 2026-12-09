# Lift-Splat-Shoot Code Walkthrough: Frustum, Depth Distribution, and Voxel Pooling

> **Final exam weight:** Module 5, Multi-Camera 3D Perception and 3D Occupancy Networks: **15% of the exam** (post-midterm), the instructor's figure. Topic: Multi-camera BEV paradigms, about **7.5% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M5 | phase=post | topic="Multi-camera BEV paradigms" | weight=15.0% -->

## Overview

Part 64 introduced depth bins and the lift to BEV, and Part 69 compared LSS, BEVDet, and BEVDepth at the idea level. This note follows the Lecture 20 code slides line by line and attaches concrete tensor shapes, point counts, and memory sizes to each step. For a camera image of $128 \times 352$ with a stride of 16, the feature map is $8 \times 22$. With 41 depth bins the frustum holds $7{,}216$ points per camera, and with six cameras and a batch of four the pooling step handles $173{,}184$ points. Those numbers explain why LSS needs a fast pooling routine and why the pooled BEV tensor is about the same size as the lifted tensor.

The deck also shows PanopticBEV (Freiburg), which produces dense panoptic maps in BEV from monocular frontal images with a dense transformer instead of an explicit frustum. It is covered briefly as a contrast to the LSS computation graph. Query-based alternatives to explicit lifting are in Parts 71 to 75. The deck calls the LSS pipeline an explicit computation graph: each stage is a named tensor operation with a known shape, which is what makes the arithmetic below possible.

## Key Concepts

- **Four stages of the LSS forward pass** (deck, Lecture 20, PDF pages 5 to 12, 14): image encoder, lift, splat, shoot. The code in `class LiftSplatShoot` calls `get_voxels` (geometry, camera features, voxel pooling) and then `bevencode`.
- **`create_frustum` (deck page 7).** Builds a fixed grid of points in image coordinates plus depth, shared by all cameras.
  - Input image $H = 128$, $W = 352$, downsample $16$, so $f_H = 128/16 = 8$ and $f_W = 352/16 = 22$.
  - The depth grid is `[4, 45, 1]`, meaning 4 m to 45 m in 1 m steps, giving $D = 41$ bins.
  - `xs`, `ys`, and `ds` each have shape $D \times f_H \times f_W$, and `torch.stack((xs, ys, ds), -1)` gives a frustum of shape $[41, 8, 22, 3]$.
  - The last axis holds the pixel column, the pixel row, and the depth of each point.
  - Note on the slide text: the `ys` line says "divide H:128 into fH(22) grid". That is a typo. The row grid has $f_H = 8$ entries, which is the only value consistent with the $[41, 8, 22, 3]$ shape on the same slide.
  - Note on extraction: the text extracted from the code pages (7 and 8) separates the shape comments from the code lines they annotate. On page 8 the `-layout` text drops the shape comments out of line. Page coordinates (`pdftotext -bbox-layout`) put each comment on its line: `[4, 6, 41, 8, 22, 3]` after `get_geometry`, `[4, 6, 41, 8, 22, 64]` after `get_cam_feats`, and `[4, 64, 200, 200]` after `voxel_pooling`. The shapes also agree with the arithmetic in Worked Examples.
  - Note on the range: 4 to 45 in steps of 1 is a half-open range, so it holds 41 values (4, 5, ..., 44). A closed range from 4 to 45 would hold 42. The deck's count of 41 is correct.
- **`get_geometry` (deck page 9).** Maps the frustum into the ego frame for every camera and sample.
  - Inputs: `rots` $[4,6,3,3]$, `trans` $[4,6,3]$, `intrins` $[4,6,3,3]$, `post_rots` $[4,6,3,3]$, `post_trans` $[4,6,3]$. The image batch is `x` $[4,6,3,128,352]$.
  - `post_rots` and `post_trans` undo the image augmentation (resize, crop, flip) so frustum pixels are placed correctly. This role is background, not on the slides.
  - Output: $[B, N, D, f_H, f_W, 3] = [4, 6, 41, 8, 22, 3]$, the $(x, y, z)$ ego-frame location of every frustum point.
  - The geometry has no learned parameters. Only the calibration inputs change it.
- **`get_cam_feats` (deck page 10).** Produces the features to place at those points.
  - The encoder is EfficientNet-B0. The deck lists its levels: level0 $(16, H/2, W/2)$, level1 $(24, H/4, W/4)$, level2 $(40, H/8, W/8)$, level3 $(112, H/16, W/16)$, level4 $(320, H/32, W/32)$, each with a leading $B \cdot N$ axis.
  - The last two levels are fused to $(B \cdot N, 512, H/16, W/16)$. Background, not on the slides: the inputs have $112$ and $320$ channels, so a concatenation gives $432$, and a following layer maps it to $512$.
  - `depthnet` maps $512 \to D + C = 41 + 64 = 105$ channels per pixel. The first 41 channels are depth logits, the next 64 are context features.
  - A softmax over the 41 logits gives the depth distribution $p(d_k \mid u, v)$.
  - The outer product `depth.unsqueeze(1) * feats.unsqueeze(2)` multiplies $[B N, 1, 41, h, w]$ by $[B N, 64, 1, h, w]$ and gives $[B N, 64, 41, h, w]$. After reshape and permute the shape is $[4, 6, 41, 8, 22, 64]$.
- **Lift formula** (deck page 14):

$$
F_{\text{frustum}}(u, v, k) = f(u, v) \cdot p(d_k \mid u, v)
$$

  - Here $f(u,v) \in \mathbb{R}^{64}$ is the context vector and $p(d_k \mid u,v)$ is a scalar, so each frustum point carries a scaled copy of the pixel feature.
  - Because $\sum_k p(d_k \mid u,v) = 1$, summing a pixel's frustum points over $k$ returns $f(u,v)$ (same identity as in Part 69).
- **`voxel_pooling` (deck page 11).** The splat step. Comments in the code give the order of operations:
  - Flatten the features to $N' \times C$ with $N' = B \cdot N \cdot D \cdot f_H \cdot f_W$.
  - Flatten the point indices, filter out points outside the box, and sort so points in the same voxel sit next to each other.
  - Sum the features per voxel. The slide comments do not spell out this step. Background, not on the slides: the reference code uses a cumsum trick (see Worked Examples). After sorting, a running cumulative sum is taken and each voxel's total is read off as a difference of cumulative values, which avoids a scatter-add.
  - Griddify to $B \times C \times Z \times X \times Y$ and collapse $Z$, giving $[4, 64, 200, 200]$.
  - The slide deck calls this pillar pooling after PointPillars: a pillar is a voxel with unbounded height, so every point in a column of cells, whatever its height, lands in the same BEV cell.
- **Splat formula** (deck page 14): $F_{\text{BEV}}(i,j) = \sum F_{\text{frustum}}(u,v,k)$, summed over all frustum points whose ego-frame $(x, y)$ falls in cell $(i, j)$. The deck says all projected points landing in a cell are aggregated, and its page 6 says sum pooling.
- **`BevEncode` (deck page 12).** A ResNet18-based head on the BEV tensor.
  - Levels: level0 $(64, 100, 100)$, level1 $(128, 50, 50)$, level2 $(256, 25, 25)$.
  - Fusion: upsample level2 by $4\times$ to $(256, 100, 100)$, concatenate with level0 to get $256 + 64 = 320$ channels, convolve to $256$, upsample $2\times$ and project to $(1, 200, 200)$.
  - The single output channel is a binary BEV segmentation map.
- **Shoot (deck page 6).** Planning by "shooting" template trajectories, scoring each, and acting on the lowest cost one. Planning is framed as classification over $K$ template trajectories. The code slides cover only the BEV segmentation head, not the shoot head.
- **Generalization claims** (deck page 13). Camera dropout removes different cameras at test time. Training on nuScenes and testing on Lyft gives outputs the deck calls fuzzy but still meaningful.
- **Pros and cons** (deck page 14). Pros: interpretable geometry, efficient pooling, easy multi-task heads. Cons: depth-bin discretization and pooling can blur thin or distant structures.
- **PanopticBEV (deck pages 2 and 3).** From Freiburg (2021). The deck calls it the first end-to-end approach that generates dense panoptic segmentation maps in BEV from monocular frontal-view images. A modified EfficientDet backbone gives four feature maps with strides 4, 8, 16, and 32. A dense transformer converts each stride to BEV independently. Semantic and instance heads follow, then an adaptive panoptic fusion module forms the final map. The deck lists KITTI-360 and nuScenes as datasets.
  - Contrast with LSS: LSS takes any number of cameras with calibration and builds geometry explicitly. PanopticBEV, as described on these slides, takes one frontal image and learns the transform with a dense transformer. Panoptic outputs are covered in Part 93.

### ELI5

Every pixel in every camera guesses how far away it is, and it spreads copies of what it sees along its line of sight, with bigger copies at the likelier distances. All those copies from all cameras are then dropped onto one top-down grid, and each grid square adds up the copies that land in it. A small network then reads the top-down grid and draws the map.

## Worked Examples

**Example 1: Point counts, memory, and the geometry tensor.**

Frustum points per camera:

$$
D \cdot f_H \cdot f_W = 41 \times 8 \times 22 = 328 \times 22 = 7{,}216
$$

Six cameras for one sample, then batch 4:

$$
7{,}216 \times 6 = 43{,}296, \qquad 43{,}296 \times 4 = 173{,}184 = N'
$$

Cross-check: $4 \times 6 \times 41 \times 8 \times 22 = 24 \times 7{,}216 = 173{,}184$. Features per point are $C = 64$, so the lifted tensor for one sample has

$$
43{,}296 \times 64 = 2{,}770{,}944 \text{ values}
$$

As float32 (4 bytes each):

$$
2{,}770{,}944 \times 4 = 11{,}083{,}776 \text{ bytes} \approx 11.08 \text{ MB} \;(\approx 10.57 \text{ MiB})
$$

For the full batch of four the lifted tensor holds $173{,}184 \times 64 = 11{,}083{,}776$ values, which is $44{,}335{,}104$ bytes $\approx 44.3$ MB. The geometry tensor $[4,6,41,8,22,3]$ holds $173{,}184 \times 3 = 519{,}552$ values, or $2{,}078{,}208$ bytes $\approx 2.08$ MB. The input images $[4,6,3,128,352]$ hold $4 \times 6 \times 3 \times 128 \times 352 = 3{,}244{,}032$ values ($12.98$ MB as float32), so the lifted tensor is $11{,}083{,}776 / 3{,}244{,}032 \approx 3.4$ times the size of the input images. These sizes are for the forward activations only and ignore gradients and intermediate encoder activations.

**Example 2: Shape check from image to BEV logits.**

Feature map size: $128 / 16 = 8$ rows and $352 / 16 = 22$ columns. At stride 32 the last encoder level is $128/32 = 4$ by $352/32 = 11$. Depthnet output per pixel is $41 + 64 = 105$ channels, so for $B N = 24$ images the depthnet output has $24 \times 105 \times 8 \times 22 = 443{,}520$ values. The outer product expands the 64 context channels across 41 bins:

$$
24 \times 64 \times 41 \times 8 \times 22 = 11{,}083{,}776 \text{ values}
$$

which matches Example 1. The shapes through the pipeline are:

- Images: `[4, 6, 3, 128, 352]`
- After depthnet: `[24, 105, 8, 22]`
- After outer product and permute: `[4, 6, 41, 8, 22, 64]`
- After voxel pooling: `[4, 64, 200, 200]`
- BevEncode level shapes: `(64, 100, 100)`, `(128, 50, 50)`, `(256, 25, 25)`, then concatenated `(320, 100, 100)`
- Output: `[4, 1, 200, 200]`

The pooled tensor holds $64 \times 200 \times 200 = 2{,}560{,}000$ values per sample (10.24 MB as float32), so the lifted tensor is only $2{,}770{,}944 / 2{,}560{,}000 \approx 1.08$ times larger than the pooled one. Pooling changes how values are mixed, not how many are stored.

**Example 3: Outer product, then splat two points into one cell.**

A pixel has a depth distribution over three bins $\mathbf{p} = (0.1, 0.7, 0.2)$ (sums to $1.0$) and a 2-channel feature $\mathbf{f} = (4.0, -2.0)$. Each bin receives $p_k \mathbf{f}$:

- Bin 1: $0.1 \times (4.0, -2.0) = (0.4, -0.2)$
- Bin 2: $0.7 \times (4.0, -2.0) = (2.8, -1.4)$
- Bin 3: $0.2 \times (4.0, -2.0) = (0.8, -0.4)$

Check: $0.4 + 2.8 + 0.8 = 4.0$ and $-0.2 - 1.4 - 0.4 = -2.0$, which recovers $\mathbf{f}$.

Now suppose the bin 2 point lands in BEV cell $(i, j)$, and a point from a second camera also lands there. The second pixel has feature $(1.0, 3.0)$ and probability $0.5$ at its bin, so it contributes $(0.5, 1.5)$. Sum pooling gives

$$
(2.8, -1.4) + (0.5, 1.5) = (3.3, \; 0.1)
$$

Mean pooling would give $(1.65, 0.05)$. The deck's pooling is a sum, so cells hit by many points get larger feature magnitudes than cells hit by few.

**Example 4: The BEV grid (assumed resolution).**

The deck gives the pooled shape $200 \times 200$ but does not state the cell size on these pages. As an assumed example, let the grid cover $100$ m in each direction with $x$ from $-50$ m to $50$ m. Then the cell size is $100 / 200 = 0.5$ m, and the grid has $200 \times 200 = 40{,}000$ cells. Using the quantization rule from Part 69, a point at $x = -3.2$ m falls in column $\lfloor (-3.2 + 50) / 0.5 \rfloor = \lfloor 93.6 \rfloor = 93$, and a point at $y = 7.9$ m falls in row $\lfloor (7.9 + 50) / 0.5 \rfloor = \lfloor 115.8 \rfloor = 115$.

The average number of frustum points per cell is at most $43{,}296 / 40{,}000 \approx 1.08$ for one sample, and that is an upper bound because pooling drops points outside the box. Background, not on the slides: the real density is very uneven. Frustum points are packed near the camera and sparse far away because rays diverge with depth, so near cells collect many points while distant cells collect few. This is one source of the blur on thin or distant structures that the deck lists as a con.

**Example 5: The cumsum trick on five points (background).**

Suppose five points have been sorted by voxel ID, with one feature channel:

- Voxel IDs: $[7, 7, 7, 12, 12]$
- Values: $[1.0, 2.0, 0.5, 3.0, 1.0]$

The cumulative sum is $[1.0, 3.0, 3.5, 6.5, 7.5]$. Keep the entries at the last point of each voxel run: position 3 ($3.5 $) and position 5 ($7.5 $). The sum for voxel 7 is $3.5$. The sum for voxel 12 is the difference $7.5 - 3.5 = 4.0$. A direct check gives $1.0 + 2.0 + 0.5 = 3.5$ and $3.0 + 1.0 = 4.0$. The sort is what makes this work: without points in the same voxel adjacent, a running difference would mix voxels.

## Practice Questions

**Q1.** With input images of $128 \times 352$, a downsample factor of 16, and depth bins from 4 m to 45 m in 1 m steps (41 bins), what is the frustum shape, and how many frustum points does one camera produce?

> **Answer:** The feature map is $128/16 = 8$ by $352/16 = 22$, so the frustum has shape $[41, 8, 22, 3]$, where the last axis holds column, row, and depth. One camera produces $41 \times 8 \times 22 = 7{,}216$ points.

**Q2.** What does $N'$ count in `voxel_pooling`, and why are the points sorted by voxel before they are summed?

> **Answer:** $N' = B \cdot N \cdot D \cdot f_H \cdot f_W$ counts every frustum point across the batch, cameras, depth bins, and feature-map locations, before the filter removes points outside the box. Sorting puts points of the same voxel next to each other. Background, not on the slides: a running cumulative sum then gives each voxel's total as a difference of cumulative values, with no scatter-add.

**Q3.** Describe what `get_cam_feats` does between the encoder output and the tensor of shape $[4, 6, 41, 8, 22, 64]$.

> **Answer:** The encoder output is fused to 512 channels at $H/16 \times W/16$. Depthnet maps it to $41 + 64$ channels. A softmax over the 41 depth logits gives the depth distribution, and an outer product with the 64 context channels gives $[24, 64, 41, 8, 22]$. Reshaping to $[4, 6, \ldots]$ and permuting puts the channels last: $[4, 6, 41, 8, 22, 64]$.

**Q4.** Why does summing a pixel's lifted frustum points over all depth bins return its context vector, and how does the splat step combine points that land in one BEV cell?

> **Answer:** Each frustum point is the context vector scaled by the bin probability, and the softmax probabilities sum to 1, so the scaled copies add back up to the original vector. The splat step sum-pools: all points whose ego-frame position falls in a cell are added, so cells hit by many points get larger magnitudes than cells hit by few.

**Q5.** Name two limits of the LSS design that the deck lists, and say which step of `voxel_pooling` or `get_cam_feats` each one comes from.

> **Answer:** The deck says depth-bin discretization and pooling can blur thin or distant structures. Discretization comes from the 41 fixed 1 m depth bins in the frustum and the softmax over them. Pooling comes from `voxel_pooling`, where all points in a cell are summed, so features from different objects, heights, and depths in one cell are mixed.

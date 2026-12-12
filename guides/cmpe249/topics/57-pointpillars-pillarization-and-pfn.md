# PointPillars: Pillarization and the Pillar Feature Net

> **Final exam weight:** Module 3, 3D light detection and ranging (LiDAR) Object Detection and Multi-Benchmark Evaluation: **15% of the exam** (post-midterm), the instructor's figure. Topic: PointPillars and CenterPoint, about **7.5% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

## Overview

PointPillars (Lang et al., CVPR 2019) detects oriented 3D bounding boxes from LiDAR point clouds by removing the vertical spatial dimension early in the pipeline. The horizontal $x$-$y$ plane is divided into a regular 2D grid where each cell spans the full vertical range as a column called a pillar. Each non-empty pillar is encoded into a fixed-length feature vector by a lightweight PointNet-style module, then scattered back onto the 2D grid to form a dense bird's-eye-view (BEV) pseudo-image.

From that pseudo-image onward, a standard 2D convolutional backbone and detection head process the scene. This design delivers high inference speed and simple 2D tensor layouts at the cost of compressing vertical geometric structure inside each column.

## Key Concepts

- **Grid discretization.** Each 3D point $(x, y, z)$ inside the detection bounds is mapped to a 2D cell index by $i_x = \lfloor (x - x_{\min}) / v_x \rfloor$ and $i_y = \lfloor (y - y_{\min}) / v_y \rfloor$. A standard KITTI configuration uses $v_x = v_y = 0.16\text{ m}$, $x \in [0, 69.12]\text{ m}$, and $y \in [-39.68, 39.68]\text{ m}$, with a single vertical bin $z \in [-3, 1]\text{ m}$ ($v_z = 4\text{ m} $).
- **Range masking.** Points outside the configured $(x, y, z)$ bounds are discarded before pillar assignment so that every retained point produces a valid grid index inside the BEV canvas.
- **Why one vertical bin.** Height is not discretized into stacked 3D voxels. Instead, each grid cell forms one full-height column, and the network learns height cues from per-point vertical offsets inside each pillar.
- **Sparsity caps and dense tensor packing.** Only non-empty pillars are encoded. A frame is capped at $P$ non-empty pillars and $N$ points per pillar, producing a fixed-size padded tensor of shape $(D, P, N)$ (or $[P, N, D]$ in channel-last implementations). Common settings include $P = 12,000, N = 100$ in the original paper and $P = 16,000, N = 32$ in OpenPCDet KITTI training configurations.
- **Augmented point features.** Each raw LiDAR point $(x, y, z, r)$ (where $r$ is reflectance/intensity) is augmented with offsets from the arithmetic mean of all points in its pillar $(x_c, y_c, z_c)$ and offsets from the pillar's geometric horizontal center $(x_p, y_p)$, yielding $D = 9$ features. OpenPCDet implementations also append the offset from the pillar's vertical center $z_p$, yielding $D = 10$ features.
- **Pillar Feature Net (PFN).** Each augmented point $p_i \in \mathbb{R}^D$ passes through a shared linear layer, batch normalization, and rectified linear unit (ReLU): $h_i = \text{ReLU}(\text{BN}(W p_i)) \in \mathbb{R}^C$. Max pooling over the points in the pillar produces the pillar descriptor $f_p = \max_i h_i$. Because max is symmetric, the descriptor is invariant to point ordering.
- **Scatter to BEV pseudo-image.** Each pillar vector $f_p \in \mathbb{R}^C$ is written back to its 2D grid location using the flat index $\text{index} = i_x + i_y N_x + i_z N_x N_y$ (with $i_z = 0$ for a single $z$-bin). Empty cells remain zero, yielding a dense tensor of shape $[B, C, N_y, N_x]$.
- **Pitfall: symmetry alone does not uniquely select max.** Mean and sum pooling are also permutation invariant. Max pooling is an architectural choice inherited from PointNet, not the only symmetric aggregation.
- **Pitfall: vertical compression.** Collapsing all points in a column into one vector compresses vertical structure, which degrades localization in tall or vertically layered scenes (such as pedestrians under overhangs or stacked structures).

### ELI5: a pillar is a stack of points summarized into one vote

Picture a vertical column of LiDAR returns rising above one square tile on the ground. The Pillar Feature Net inspects every point in that column, computes per-channel responses, and keeps the strongest response per channel across the column. That tile then holds one summary vector instead of raw points, so a 2D convolutional neural network (CNN) can read the whole scene like a multi-channel image.

## Worked Examples

**Grid dimensions and canvas size.** For $x \in [0, 69.12]\text{ m}$ and $v_x = 0.16\text{ m}$:

$$
N_x = \frac{69.12}{0.16} = 432
$$

For $y \in [-39.68, 39.68]\text{ m}$ (span $79.36\text{ m} $) and $v_y = 0.16\text{ m}$:

$$
N_y = \frac{79.36}{0.16} = 496
$$

With $z \in [-3, 1]\text{ m}$ and $v_z = 4\text{ m}$, $N_z = 1$. The BEV grid has $432 \times 496 = 214,272$ cells. With $C = 64$ channels, a single-frame pseudo-image has shape $[1, 64, 496, 432]$, or $13,713,408$ entries.

**Grid occupancy.** Suppose a LiDAR frame yields $M = 14,290$ non-empty pillars on this $214,272$-cell grid:

$$
\text{Occupancy} = \frac{14,290}{214,272} \approx 6.67\%
$$

About $93.3\%$ of BEV cells are empty, which is why computing the PFN only on non-empty pillars saves substantial compute.

**Range-mask retention.** Suppose a raw scan has $113,898$ points and $61,340$ fall inside the $(x, y, z)$ bounds:

$$
\text{Retained} = \frac{61,340}{113,898} \approx 53.9\%, \qquad \text{Removed} = \frac{113,898 - 61,340}{113,898} \approx 46.1\%
$$

Across $14,290$ non-empty pillars, the average is $61,340 / 14,290 \approx 4.3$ points per non-empty pillar.

**Flat scatter index.** For a pillar at $(i_x, i_y, i_z) = (100, 200, 0)$ with $N_x = 432$:

$$
\text{index} = 100 + 200 \times 432 + 0 = 86,500
$$

**PFN tensor sizes.** For $M = 14,290$ pillars, $N = 32$ points per pillar, and $4$ raw features, the raw voxel tensor holds $14,290 \times 32 \times 4 = 1,829,120$ values. After augmenting to $D = 10$ features, the PFN input holds $14,290 \times 32 \times 10 = 4,572,800$ values. After the shared multilayer perceptron (MLP) ($10 \to 64 $) and max pooling over the $32$-point axis, the PFN output has shape $[14,290, 64]$.

## Practice Questions

**Q1.** Why does PointPillars use a single $z$-bin per grid cell, and what does the representation give up in exchange?

> **Answer:** A single $z$-bin turns every grid cell into a full-height vertical column, so scattering pillar features produces a 2D BEV pseudo-image that a fast 2D CNN can process without 3D convolutions. In exchange, the representation gives up explicit vertical discretization. Height cues survive only through the per-point vertical offsets ($z_c, z_p $) learned before max pooling, so vertical structure is compressed in tall or multi-layered scenes.

**Q2.** What determines the number of cells along each BEV axis, and what does the flat scatter index do with $i_y$?

> **Answer:** The cell count along an axis is the detection range along that axis divided by the pillar size (for example $N_x = 69.12 / 0.16$ on the KITTI configuration). The flat scatter index $i_x + i_y N_x + i_z N_x N_y$ multiplies $i_y$ by $N_x$ because each step in $y$ skips one whole row of $N_x$ cells in the flattened grid. The $i_z$ term vanishes with a single $z$-bin.

**Q3.** A colleague claims that PointPillars must use max pooling inside the PFN because sum pooling is not permutation invariant. Evaluate this claim.

> **Answer:** The claim is incorrect. Sum pooling and mean pooling are also symmetric functions and therefore permutation invariant. Symmetry alone does not force the choice of max pooling; max pooling is a specific PointNet design choice that selects the strongest per-channel point response inside each pillar.

**Q4.** Why is range masking necessary before pillar assignment and scatter?

> **Answer:** Only points within $[x_{\min}, x_{\max}] \times [y_{\min}, y_{\max}] \times [z_{\min}, z_{\max}]$ map to valid cell indices on the fixed BEV canvas. Out-of-range points would produce out-of-bounds indices or consume pillar slots outside the detection region, so they are discarded first.

**Q5.** A tall pedestrian stands next to an overhang inside the same BEV pillar cell, while a nearby parked car occupies cells with points concentrated near one height band. Which object suffers more from pillar compression, and why?

> **Answer:** The tall pedestrian under the overhang suffers more. Because a pillar collapses all vertical levels into a single feature vector via channel-wise max pooling, returns from the overhang and the pedestrian's head and torso are mixed into one descriptor. The parked car's returns occupy a narrower, isolated height band without competing vertical structures, so collapsing the vertical axis causes less ambiguity.

---

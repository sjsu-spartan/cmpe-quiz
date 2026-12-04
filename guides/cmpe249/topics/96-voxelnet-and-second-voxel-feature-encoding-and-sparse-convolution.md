# VoxelNet and SECOND: Voxel Feature Encoding and Sparse 3D Convolution

> **Final exam weight:** Module 3, 3D LiDAR Object Detection and Multi-Benchmark Evaluation: **15% of the exam** (post-midterm), the instructor's figure. Topic: PointPillars and CenterPoint, about **7.5% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

## Overview

VoxelNet (Zhou and Tuzel, CVPR 2018) is an end-to-end trainable 3D detector that learns its own features from raw LiDAR points instead of hand-crafted bird's-eye-view (BEV) channels. It cuts space into equal voxels, groups the points inside each voxel, encodes each group with stacked Voxel Feature Encoding (VFE) layers, runs 3D convolutions over the resulting voxel tensor, and finishes with a Region Proposal Network (RPN) that predicts boxes. The cost is that most voxels are empty, so dense 3D convolution wastes work on air.

SECOND (Yan et al., Sensors 2018) keeps the VoxelNet layout and fixes two problems the deck names: the high computational requirement and the huge loss for 3D boxes in the opposite direction. It replaces dense 3D convolution with sparse convolution that only computes where voxels are active, and it replaces the raw angle loss with a sine-based angle loss plus a direction classifier. It also adds focal loss and data augmentation. In the deck's family tree (Lecture 18, pages 17 to 29) these two methods sit between MV3D and PointPillars. PointPillars (Parts 57 to 60) then removes the vertical voxel axis altogether, and CenterPoint (Part 61) moves to center-based heads. Part 62 compares the representations, and Part 59 covers the anchor-side direction classifier in detail. This note covers what is specific to the voxel route.

## Key Concepts

- **Deck pipeline (pages 19 and 21).** Voxelization, then voxel feature encoding, then a sparse 3D convolution backbone, then a BEV detection head. The deck's one-line summary of VoxelNet: the feature learning network partitions space into voxels and turns the points in each voxel into a vector. The space is a sparse 4D tensor, the convolutional middle layers aggregate spatial context, and an RPN produces the detections.
- **Voxel partition (page 22).** The 3D range is $D \times H \times W$ along the $Z$, $Y$, $X$ axes. With voxel sizes $v_D, v_H, v_W$ the grid has

$$
D' = \frac{D}{v_D}, \qquad H' = \frac{H}{v_H}, \qquad W' = \frac{W}{v_W}
$$

  voxels per axis, and $D' H' W'$ voxels in total.
- **Grouping and random sampling (page 22).** Each point is assigned to the voxel it falls in. Voxels differ a lot in point count: the deck's figure shows one voxel with many points, others with few, and one with none. To bound the work, VoxelNet randomly samples a fixed number $T$ of points from every voxel that has more than $T$ points. The deck does not give a value of $T$.
  - Background, not on the slides: voxels with fewer than $T$ points are padded to a fixed size in batched implementations. The padded entries must be masked so they do not affect the max pool.
- **Stacked VFE (page 22).** For the points $p_i$ in a non-empty voxel $V$:
  - Compute the local mean (centroid) of the points in $V$.
  - Augment each point with its offset from the centroid, so the input feature set has the raw coordinates plus the offsets.
  - Pass each point through a fully connected network (FCN) to get a point-wise feature $f_i$.
  - Apply element-wise max pooling across all $f_i$ in $V$ to get the locally aggregated feature $\tilde f$.
  - Concatenate $\tilde f$ onto every $f_i$, giving the point-wise concatenated feature. If $f_i$ and $\tilde f$ have $m$ channels, the concatenated feature has $2m$.
  - Stacking VFE layers repeats this. The last step reduces the voxel to one vector.
  - Max pooling gives a vector of fixed size regardless of how many points fall in the voxel, and it does not depend on point order.
- **Sparse tensor representation (page 22).** Only non-empty voxels are processed. The result is a list of voxel features, each tied to the coordinates of one non-empty voxel. Viewed as a tensor it is a sparse 4D tensor $C \times D' \times H' \times W'$, where $C$ is the channel count.
- **Convolutional middle layers (page 23).** Each layer applies 3D convolution, batch normalization (BN), and ReLU, in that order. The receptive field grows layer by layer, which adds context to the shape description.
- **Region Proposal Network (page 23).** The RPN input is the feature map from the middle layers. It has three blocks of fully convolutional layers. The first layer of each block downsamples by half with a stride-2 convolution, followed by a sequence of stride-1 convolutions ($\times q$ means the layer is applied $q$ times). BN and ReLU follow every convolution.
- **SECOND's sparse convolution (page 24).** Sparse convolution computes only at active coordinates $A$, the voxels that contain LiDAR points:

$$
Y_o = \sum_{k \in K,\; o+k \in A} W_k \, X_{o+k}
$$

  - $Y_o$ is the output feature at coordinate $o$. $W_k$ is the filter weight at kernel offset $k$, and $K$ is the whole kernel space. $X_{o+k}$ is the input at coordinate $o+k$.
  - A term is added only when the input location $o+k$ is active. Empty input voxels are skipped.
  - The formula restricts the inputs of the sum. It does not say which output coordinates $o$ are evaluated. That choice is a rule-book decision (see the worked example on the sparse count).
  - Background, not on the slides: libraries such as spconv provide two common rules. Regular sparse convolution evaluates every output that at least one active input reaches, so the active set grows ("dilates"). Submanifold sparse convolution evaluates outputs only at the existing active sites, so the active set stays fixed.
- **What SECOND added (page 24).** Sparse convolution in place of 3D convolution, a direction classifier, focal loss, and data augmentation. The deck links the official code, which also includes PointPillars.
  - Focal loss (see Part 60 for the detector-level treatment). Background, not on the slides: $\text{FL}(p_t) = -\alpha_t (1 - p_t)^{\gamma} \log p_t$ down-weights easy negatives.
  - Background, not on the slides: the SECOND paper's augmentation includes pasting ground-truth boxes from a database into training scenes.
- **VoxelNet's angle loss problem (page 25).** A 3D box is described by 7 numbers: center $(x_c, y_c, z_c)$, size $(l, w, h)$, and heading $\theta$. The deck says VoxelNet used a standard Smooth L1 loss on $\theta$. That gives a very large loss when the box is physically aligned but the heading is reversed by $\pi$ (180 degrees).
- **SECOND's two-part fix (page 25).**
  - Sine-error angle loss, with Smooth L1 defined as $0.5x^2$ for $\lvert x \rvert < 1$ and $\lvert x \rvert - 0.5$ otherwise (the $\beta = 1$ form):

$$
L_\theta = \text{SmoothL1}\big(\sin(\theta_p - \theta_t)\big)
$$

  - $\theta_p$ is the predicted angle and $\theta_t$ the ground-truth angle. A reversed box has $\theta_p - \theta_t = \pi$, so $\sin(\pi) = 0$ and the loss is zero.
  - That is the new problem the deck points out: the loss treats the front and the back of a car as the same. The auxiliary direction classifier recovers which way the box faces. Part 59 explains how its two bins are built and used.
- **Tradeoff and legacy (page 24).** The deck says sparse 3D CNNs keep height and shape detail, but memory bandwidth and sparse-kernel implementation dominate runtime, and performance depends strongly on voxel size and active voxel count. Sparse convolution reduced wasted computation, enabled faster LiDAR detectors, inspired the OpenPCDet and spconv ecosystem, and became a backbone for later detectors.
- **Contrast with PointPillars (pages 26 to 29).** PointPillars grids only the $x$-$y$ plane. All points in a vertical column form one pillar, so no 3D sparse convolution is needed. Each point is augmented to $D = 9$ values, the number of non-empty pillars is capped at $P = 12000$, the points per pillar at $N = 100$, and the dense tensor is $(D, P, N)$. The backbone is 2D convolution on a BEV pseudo-image. Parts 57 and 58 give the details.
- **Where the deck is loose.** Two statements should not be taught as written.
  - Page 24 says that by avoiding computation on empty space the network "runs exponentially faster". The saving is not exponential. The work scales with the number of active input-output pairs, so the gain depends on occupancy and voxel size. The deck's own tradeoff box on the same page says performance depends strongly on voxel size and active voxel count.
  - Page 21's diagram labels the VoxelNet middle stage "Sparse3DConv" and says it skips the empty voxels. Page 20 says dense 3D convolution is inefficient because most voxels are empty, and page 24 says SECOND uses sparse convolution to replace 3D convolution. Read together, the sparse convolution belongs to SECOND. Background, not on the slides: VoxelNet's middle layers are dense 3D convolutions applied to the tensor built from the non-empty voxels. VoxelNet's own savings come from running the VFE only on non-empty voxels.

### ELI5

Imagine the road scene as a huge box of tiny sugar cubes, where almost all cubes are empty air. VoxelNet and SECOND only look at the few cubes that have dots in them, and each such cube writes a short summary of its dots. SECOND also learned to tell a car's front from its back, because getting the box right but facing the wrong way is a bad answer.

## Worked Examples

**1. Voxel count and sparsity.** Take an illustrative grid with $x \in [0, 70.4]$ m, $y \in [-40, 40]$ m, $z \in [-3, 1]$ m, and voxel size $0.2 \times 0.2 \times 0.4$ m. The ranges are $W = 70.4$, $H = 80$, $D = 4$.

$$
W' = \frac{70.4}{0.2} = 352, \qquad H' = \frac{80}{0.2} = 400, \qquad D' = \frac{4}{0.4} = 10
$$

$$
D' H' W' = 10 \times 400 \times 352 = 1{,}408{,}000 \text{ voxels}
$$

Suppose a frame has 20,000 occupied voxels (an assumed number for this example, not from the deck). The occupied fraction is

$$
\frac{20{,}000}{1{,}408{,}000} \approx 0.0142 = 1.42\%
$$

so about $98.6\%$ of voxels are empty. The dense grid holds $1{,}408{,}000 / 20{,}000 = 70.4$ times as many cells as the sparse list.

Feature memory shows the gap. Assume $C = 128$ channels in float32 (4 bytes), also an assumption. Dense storage is $1{,}408{,}000 \times 128 \times 4 = 720{,}896{,}000$ bytes, about 721 MB. Sparse storage of the features is $20{,}000 \times 128 \times 4 = 10{,}240{,}000$ bytes, about 10.2 MB. The sparse list also needs 3 integer coordinates per voxel, which adds little ($20{,}000 \times 3 \times 4 = 240{,}000$ bytes). The ratio of feature memory equals the cell ratio, 70.4.

**2. Random sampling of $T$ points.** Assume $T = 35$ for this example (the deck leaves $T$ open).

- A voxel with 100 points has more than $T$, so 35 points are sampled at random and 65 are dropped. Each point is kept with probability $35/100 = 0.35$.
- A voxel with 20 points has fewer than $T$, so all 20 are kept (padded to 35 in a batch, with the padding masked).

The VFE input then holds at most $T$ points per voxel. If each point has 6 values (an assumed width: the raw $x, y, z$ plus three centroid offsets) and 20,000 voxels are occupied, the input has at most $20{,}000 \times 35 \times 6 = 4{,}200{,}000$ numbers. For contrast, the PointPillars tensor $(D, P, N) = (9, 12000, 100)$ holds $9 \times 12000 \times 100 = 10{,}800{,}000$ numbers. The two counts use different feature widths and caps, so this is a size comparison, not a speed comparison.

**3. One VFE layer on three points.** A voxel holds the points $(1, 2, 0)$, $(3, 2, 0)$, and $(2, 5, 3)$.

- Centroid: $\big(\tfrac{1+3+2}{3}, \tfrac{2+2+5}{3}, \tfrac{0+0+3}{3}\big) = (2, 3, 1)$.
- Offsets: $(-1, -1, -1)$, $(1, -1, -1)$, $(0, 2, 2)$. Each offset column sums to zero, a quick check on the centroid.
- Each point now has 6 inputs, such as $(1, 2, 0, -1, -1, -1)$.
- Suppose the FCN gives 3-channel features (made-up values): $f_1 = (2, 0, 1)$, $f_2 = (1, 3, 0)$, $f_3 = (0, 1, 4)$.
- Element-wise max: $\tilde f = (\max(2,1,0), \max(0,3,1), \max(1,0,4)) = (2, 3, 4)$.
- Concatenation: $[f_1; \tilde f] = (2, 0, 1, 2, 3, 4)$, and likewise for $f_2$ and $f_3$. Width goes from 3 to 6, which is $2m$ with $m = 3$.

**4. Sine angle loss versus raw Smooth L1.** Use Smooth L1 with $\beta = 1$: $0.5x^2$ if $\lvert x \rvert < 1$, else $\lvert x \rvert - 0.5$. Let $x = \theta_p - \theta_t$.

| $x$ | Raw Smooth L1 on $x$ | $\sin x$ | Sine loss: Smooth L1 of $\sin x$ |
| :--- | :--- | :--- | :--- |
| $0$ | $0$ | $0$ | $0$ |
| $\pi/4$ | $0.5(0.7854)^2 = 0.308$ | $0.7071$ | $0.5(0.7071)^2 = 0.25$ |
| $\pi/2$ | $1.5708 - 0.5 = 1.071$ | $1$ | $1 - 0.5 = 0.5$ |
| $3\pi/4$ | $2.3562 - 0.5 = 1.856$ | $0.7071$ | $0.25$ |
| $\pi$ | $3.1416 - 0.5 = 2.642$ | $\approx 0$ | $\approx 0$ |

- At $x = \pi$ the box is aligned but reversed. The raw loss is 2.642, the largest in the table. The sine loss is zero.
- The sine loss is bounded between 0 and 0.5, because $\lvert \sin x \rvert \le 1$.
- The identity $\sin(\pi - x) = \sin x$ explains why $\pi/4$ and $3\pi/4$ give the same sine loss, 0.25. The sine loss has two minima, at $x = 0$ and $x = \pi$ (mod $2\pi$), so it cannot say which one is the right heading. The direction classifier picks between them.

**5. Counting sparse convolution outputs.** This is an illustrative count. The deck formula restricts inputs only, so the output rule is stated here. Use an $8 \times 8$ grid, a $3 \times 3$ kernel (9 offsets), and 5 active sites at (row, column): $(1,1)$, $(1,2)$, $(2,2)$, $(5,5)$, $(5,6)$.

- **Dense convolution** (same padding) evaluates every grid site: $8 \times 8 = 64$ outputs, each with 9 taps, so $64 \times 9 = 576$ tap slots.
- **Regular sparse rule** (evaluate every output reached by an active input). Each active input reaches the 9 sites around it. The first cluster $\{(1,1), (1,2), (2,2)\}$ covers rows 0 to 2 by columns 0 to 3 (12 sites) plus row 3, columns 1 to 3 (3 sites), which is 15. The second cluster $\{(5,5), (5,6)\}$ covers rows 4 to 6 by columns 4 to 7, which is 12. Total outputs: $15 + 12 = 27$. Input-output pairs: $5 \times 9 = 45$ (all within the grid). The active set grows from 5 to 27.
- **Submanifold-style rule** (evaluate only at the 5 active sites). Count pairs where the neighbor $o + k$ is also active. Sites $(1,1)$, $(1,2)$, $(2,2)$ each see all three of the first cluster (3 pairs each, 9 total). Sites $(5,5)$ and $(5,6)$ each see both of the second cluster (2 pairs each, 4 total). Total: $9 + 4 = 13$ pairs, 5 outputs.

Summary: 64 dense outputs, 27 regular sparse outputs, 5 submanifold outputs, and 576, 45, and 13 tap computations. Real savings grow as the grid gets bigger and emptier, since the dense cost grows with grid size while the sparse cost grows with the active count. Stacking regular sparse layers dilates the active set each time, which is why submanifold layers are used for most of a deep backbone (background, not on the slides).

**6. RPN downsampling.** Suppose the RPN receives a $400 \times 352$ BEV map (an assumed input size, equal to $H' \times W'$ of Example 1). The first layer of each of the three blocks halves the map with a stride-2 convolution:

$$
400 \times 352 \;\to\; 200 \times 176 \;\to\; 100 \times 88 \;\to\; 50 \times 44
$$

The map after the third block has $50 \times 44 = 2200$ cells, which is $2200 / 140{,}800 = 1/64$ of the input cells ($1/4$ per halving, three times).

## Practice Questions

**Q1.** List the stages of VoxelNet in order and say what the stacked VFE does inside one voxel.

> **Answer:** Feature learning network (voxel partition, grouping, random sampling of at most $T$ points, stacked VFE), then convolutional middle layers (3D convolution, BN, ReLU), then the RPN with three blocks that output the 3D detections. Inside a voxel the VFE computes the centroid, appends each point's offset from it, passes each point through an FCN, max-pools element-wise across the points to get $\tilde f$, and concatenates $\tilde f$ onto each point-wise feature.

**Q2.** A grid covers $x \in [0, 51.2]$ m, $y \in [-25.6, 25.6]$ m, $z \in [-2, 2]$ m with voxel size $0.16 \times 0.16 \times 0.5$ m. How many voxels are there, and what fraction is occupied if 15,000 voxels contain points?

> **Answer:** $W' = 51.2 / 0.16 = 320$, $H' = 51.2 / 0.16 = 320$, $D' = 4 / 0.5 = 8$. Total $= 320 \times 320 \times 8 = 819{,}200$. Occupied fraction $= 15{,}000 / 819{,}200 \approx 0.0183$, about 1.8%.

**Q3.** A voxel contains 100 points and another contains 20. With $T = 35$, what does the sampling step keep from each, and why is the sampling needed?

> **Answer:** The 100-point voxel keeps 35 points chosen at random (each with probability $0.35$) and drops 65. The 20-point voxel keeps all 20, since the sampling applies only to voxels with more than $T$ points. Sampling bounds the per-voxel work and the tensor size, and reduces the imbalance between crowded and sparse voxels.

**Q4.** Compute the raw Smooth L1 loss and SECOND's sine loss for $\theta_p - \theta_t = \pi/2$ and $\pi$, with $\beta = 1$. What does the $\pi$ case imply about the direction classifier?

> **Answer:** At $\pi/2$: raw $= 1.5708 - 0.5 = 1.071$. Sine loss $= \text{SmoothL1}(1) = 0.5$. At $\pi$: raw $= 3.1416 - 0.5 = 2.642$. Sine loss $= \text{SmoothL1}(\sin \pi) \approx 0$. A box that is aligned but reversed gets a large raw loss and no sine loss. The sine loss therefore cannot tell front from back, so SECOND adds an auxiliary direction classifier to recover the facing direction.

**Q5.** On an $8 \times 8$ grid with a $3 \times 3$ kernel and active sites $(1,1)$, $(1,2)$, $(2,2)$, $(5,5)$, $(5,6)$, how many outputs does a dense convolution, a regular sparse rule, and a submanifold-style rule evaluate? Which parts of the deck formula does this use, and which parts does it not cover?

> **Answer:** Dense: $64$ outputs. Regular sparse (outputs wherever an active input reaches): $15 + 12 = 27$. Submanifold-style (outputs only at the 5 active sites): $5$ outputs, with $13$ active input-output pairs. The deck formula $Y_o = \sum_{o+k \in A} W_k X_{o+k}$ fixes only that inputs must be active. It does not say which output coordinates $o$ are evaluated, so the counts of 27 and 5 are illustrative choices of rule.

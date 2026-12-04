# MonoScene (FLoSP) and TPVFormer (Tri-Perspective View)

> **Final exam weight:** Module 5, Multi-Camera 3D Perception and 3D Occupancy Networks: **15% of the exam** (post-midterm), the instructor's figure. Topic: 3D occupancy networks, about **7.5% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

## Overview

Camera-based 3D semantic occupancy evolved in two clear steps: first proving that dense 3D semantic scenes can be inferred from 2D images without LiDAR priors, and then compressing the 3D representation to overcome the cubic memory bottleneck of dense voxel grids.

MonoScene (CVPR 2022) demonstrated monocular 3D semantic scene completion (SSC) from a single RGB image using Feature Line of Sight Projection (FLoSP), 3D spatial context reasoning, and a multi-objective affinity loss. However, applying 3D convolutions or attention directly over a dense voxel grid scales poorly in memory. TPVFormer (CVPR 2023) addresses this bottleneck by factorizing 3D space onto three orthogonal 2D planes ($XY$, $XZ$, and $YZ$), reducing spatial feature storage from $O(XYZ)$ to $O(XY + XZ + YZ)$ while reconstructing any 3D point feature by summing the three plane lookups.

## Key Concepts

- **MonoScene (CVPR 2022):** Tackles monocular 3D semantic scene completion (SSC), showing that a dense semantic 3D volume can be inferred directly from a single 2D camera image without LiDAR depth inputs.
- **FLoSP (Feature Line of Sight Projection):** A 2D backbone extracts image features $F_{\text{2D}}$. For every voxel center $(x, y, z)$ in an initialized 3D grid, the camera intrinsic matrix $K$ projects the voxel onto the image plane via $\pi_K$ and samples the 2D feature at that pixel:

$$f_{\text{3D}}(x, y, z) = F_{\text{2D}}\!\left(\pi_K(x, y, z)\right)$$

  Across multiple feature scales $s$, FLoSP sums the projected multi-scale features:

$$F_{\text{3D}}(\mathbf{x}_i) = \sum_{s} F_{\text{2D}, s}\!\left(\pi_s(\mathbf{x}_i)\right)$$

- **Ray ambiguity without explicit depth:** FLoSP does not estimate per-pixel depth. Consequently, every voxel lying along the same camera viewing ray projects to the exact same image pixel and receives identical sampled features.
- **3D Context Relation Prior (CRP) and occlusion reasoning:** Because ray-aligned voxels share the same lifted 2D feature, MonoScene adds a 3D context relation module (the 3D Context Relation Prior with spatial context reasoning) inside the 3D network to model relationships across spatial regions and infer which voxel along a ray holds the visible surface versus empty or occluded space behind it. A completion head then predicts a per-voxel probability distribution over semantic classes (including free space).
- **Multi-objective loss (Semantic SCAL and Geometric SCAL):** MonoScene trains with a five-term composite loss rather than plain per-voxel cross-entropy alone. Key components include **Semantic SCAL** (Scene-Class Affinity Loss), which optimizes class-wise precision, recall, and specificity across semantic categories, and **Geometric SCAL**, which separates binary geometric occupancy (where physical matter exists) from semantic identity (what class it belongs to).
- **Cubic memory bottleneck of dense voxel grids:** Operating with 3D convolutions or attention across a dense volume of size $N \times N \times N$ scales as $O(N^3)$, and even rectangular driving grids such as $200 \times 200 \times 16$ contain $640{,}000$ voxel locations, making full-volume processing expensive in memory and compute.
- **TPVFormer (CVPR 2023) tri-perspective factorization:** TPVFormer projects 3D space onto three orthogonal 2D planes: top ($XY$), side ($XZ$), and front ($YZ$), maintaining three query grids $Q_{xy}$, $Q_{xz}$, and $Q_{yz}$. To reconstruct the feature vector at any 3D point $p = (x, y, z)$, it samples each plane at the corresponding coordinate pair and sums the three vectors:

$$f_{\text{3D}}(x, y, z) = F_{xy}(x, y) + F_{xz}(x, z) + F_{yz}(y, z)$$

- **Deformable cross-attention lifting into TPV planes:** Each query on a TPV plane samples a pillar of 3D reference points along the collapsed orthogonal axis, projects those 3D points into each camera view $c$, and aggregates image features via deformable attention. For a query $q_{xy}$ on the $XY$ plane, lifting samples a vertical pillar along $z$:

$$q'_{xy} = \sum_{c} \sum_{z} \operatorname{DeformAttn}\!\left(q_{xy},\, \pi_c(x, y, z),\, F_c\right)$$

- **Memory complexity and aspect-ratio sensitivity:** Replacing a dense 3D tensor with three 2D planes reduces spatial feature locations from $O(XYZ)$ to $O(XY + XZ + YZ)$. Assuming equal channel width, the exact reduction factor depends strongly on the vertical dimension $Z$: a cubic $200 \times 200 \times 200$ grid drops by $66.7\times$ (roughly $67\times$), whereas a flattened driving grid of $200 \times 200 \times 16$ drops by $13.8\times$. Total network memory savings also depend on the 2D image backbone, cross-attention layers, and decoder heads.

### Common Pitfalls

- **Assuming FLoSP estimates depth per pixel:** FLoSP is purely geometric back-projection using camera intrinsics $K$; it copies the same 2D feature to all voxels along a ray and relies on downstream 3D context layers to disambiguate depth and occlusion.
- **Multiplying or averaging TPV plane features instead of summing:** TPVFormer reconstructs a 3D point feature by element-wise addition $F_{xy}(x, y) + F_{xz}(x, z) + F_{yz}(y, z)$, not by multiplication, max pooling, or averaging.
- **Quoting the $67\times$ reduction factor for a $200 \times 200 \times 16$ grid:** The $N/3 \approx 66.7\times$ ratio holds for a cubic $200 \times 200 \times 200$ grid; on a $200 \times 200 \times 16$ driving grid, the location ratio is $640{,}000 / 46{,}400 \approx 13.8\times$.
- **Confusing feature-location reduction with end-to-end GPU memory reduction:** The $O(XYZ) \to O(XY + XZ + YZ)$ ratio applies to the 3D scene representation tensors assuming identical channel width; image backbones and intermediate activations still consume substantial memory.

### ELI5

Storing a full 3D block of tiny cubes takes huge amounts of memory, like trying to hold every brick inside a solid Lego castle. TPVFormer instead stores three flat blueprints of the castle (top view, side view, and front view). Whenever you want to know what is at one exact 3D spot, you check that spot's coordinates on all three flat maps and add the three clues together.

## Worked Examples

**1. FLoSP ray ambiguity: two voxels mapping to one pixel.**

Assume a pinhole camera with $Y$ pointing downward and intrinsics $f_x = f_y = 1000$, $c_x = 800$, $c_y = 450$. Projection follows $u = f_x \frac{X}{Z} + c_x$ and $v = f_y \frac{Y}{Z} + c_y$.

- For voxel $A$ at $(X, Y, Z) = (2, 1, 10)\text{ m}$:

$$u_A = 1000 \cdot \frac{2}{10} + 800 = 1000, \qquad v_A = 1000 \cdot \frac{1}{10} + 450 = 550$$

- For voxel $B$ at $(X, Y, Z) = (4, 2, 20)\text{ m}$:

$$u_B = 1000 \cdot \frac{4}{20} + 800 = 1000, \qquad v_B = 1000 \cdot \frac{2}{20} + 450 = 550$$

Because $B = 2A$, both voxels lie on the same camera ray and project to pixel $(1000, 550)$, receiving identical FLoSP features. A 3D context module is therefore required to determine which voxel contains the actual surface.

**2. TPVFormer additive feature lookup.**

Suppose a 3D query point $(x, y, z)$ samples scalar feature values $F_{xy}(x, y) = 1.0$, $F_{xz}(x, z) = 0.5$, and $F_{yz}(y, z) = 0.25$ from the three planes. The reconstructed 3D feature is their sum:

$$f_{\text{3D}}(x, y, z) = 1.0 + 0.5 + 0.25 = 1.75$$

**3. TPV feature-location savings on $200 \times 200 \times 16$ vs. $200 \times 200 \times 200$.**

- **Driving grid ($200 \times 200 \times 16$):**

$$N_{\text{dense}} = 200 \times 200 \times 16 = 640{,}000$$

$$N_{\text{TPV}} = (200 \times 200) + (200 \times 16) + (200 \times 16) = 40{,}000 + 3{,}200 + 3{,}200 = 46{,}400$$

$$\text{Ratio} = \frac{640{,}000}{46{,}400} \approx 13.8\times$$

- **Cubic grid ($200 \times 200 \times 200$):**

$$N_{\text{dense}} = 200^3 = 8{,}000{,}000$$

$$N_{\text{TPV}} = 3 \times (200 \times 200) = 120{,}000$$

$$\text{Ratio} = \frac{8{,}000{,}000}{120{,}000} = \frac{200}{3} \approx 66.7\times$$

This comparison shows that the commonly cited $\approx 67\times$ reduction corresponds to a cubic $N = 200$ grid, not to a shallow $Z = 16$ driving grid.

## Practice Questions

**Q1.** Explain how FLoSP lifts 2D features into 3D and state what information it does not estimate.

> **Answer:** For each voxel center $(x, y, z)$ in a dense 3D grid, FLoSP projects the 3D coordinate onto the 2D image plane using camera intrinsics $K$ and samples the 2D feature map: $f_{\text{3D}}(x, y, z) = F_{\text{2D}}(\pi_K(x, y, z))$ (summed across feature scales). FLoSP does not estimate depth, so every voxel along the same viewing ray projects to the same pixel and receives identical image features; downstream 3D context reasoning must resolve which voxel is actually occupied.

**Q2.** Given pinhole intrinsics $f_x = f_y = 1000$, $c_x = 800$, $c_y = 450$, verify that voxels $(2, 1, 10)$ and $(4, 2, 20)$ receive the same FLoSP feature.

> **Answer:** For $(2, 1, 10)$, $u = 1000(2/10) + 800 = 1000$ and $v = 1000(1/10) + 450 = 550$. For $(4, 2, 20)$, $u = 1000(4/20) + 800 = 1000$ and $v = 1000(2/20) + 450 = 550$. Because $(4, 2, 20) = 2 \cdot (2, 1, 10)$, both points lie on the same camera ray and sample pixel $(1000, 550)$.

**Q3.** Write TPVFormer's 3D feature reconstruction rule and compare its spatial memory complexity against a dense voxel grid.

> **Answer:** TPVFormer reconstructs the feature at $(x, y, z)$ by summing lookups from three orthogonal planes: $f_{\text{3D}}(x, y, z) = F_{xy}(x, y) + F_{xz}(x, z) + F_{yz}(y, z)$. Spatial feature storage drops from $O(XYZ)$ for a dense 3D grid to $O(XY + XZ + YZ)$ for the three 2D planes.

**Q4.** Compute the ratio of dense voxel locations to TPV plane locations for $200 \times 200 \times 16$ and for $200 \times 200 \times 200$, and explain why the two ratios differ.

> **Answer:** For $200 \times 200 \times 16$, the dense grid has $640{,}000$ locations and the three planes have $40{,}000 + 3{,}200 + 3{,}200 = 46{,}400$ locations, a ratio of $13.8\times$. For $200 \times 200 \times 200$, the dense grid has $8{,}000{,}000$ locations and the planes have $120{,}000$, a ratio of $66.7\times$. Because TPV compresses along the third axis, the savings factor grows with the smallest dimension $Z$; when $Z = 16$ is shallow, the $XY$ plane alone already represents $1/16$ of the dense volume.

**Q5.** Why does MonoScene combine Semantic SCAL and Geometric SCAL inside a five-term composite loss instead of training with voxel-wise cross-entropy alone?

> **Answer:** 3D occupancy scenes suffer from severe class imbalance and ray ambiguity after FLoSP. Semantic SCAL directly optimizes class-wise precision, recall, and specificity across semantic categories, while Geometric SCAL decouples binary occupancy (where physical structure exists) from semantic classification (what object class it is). Combining these complementary objectives produces sharper geometry and stronger rare-class completion than cross-entropy alone.

---

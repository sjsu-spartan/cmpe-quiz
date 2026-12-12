# Efficient Occupancy: Lift-Splat Occupancy, BEVDet-Occ, FlashOcc, and PanoOcc

> **Final exam weight:** Module 5, Multi-Camera 3D Perception and 3D Occupancy Networks: **15% of the exam** (post-midterm), the instructor's figure. Topic: 3D occupancy networks, about **7.5% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

## Overview

Camera-based 3D occupancy models face a sharp memory and compute trade-off because dense 3D convolutions scale cubically with spatial resolution. Four representative architectures span this efficiency spectrum:

- **Lift-Splat Occupancy** lifts per-pixel image context features with a predicted depth distribution and splats them into a 3D voxel grid.
- **BEVDet-Occ** and **FlashOcc** keep processing inside a fast 2D bird's-eye view (BEV) trunk and recover the vertical $Z$ axis via a zero-parameter channel-to-height reshape.
- **Panoptic-FlashOcc** extends the 2D BEV trunk with BEV instance-center heads and parameter-free nearest-center assignment for panoptic occupancy.
- **PanoOcc** operates directly in 3D space using coarse-to-fine 3D voxel queries with self-attention and cross-attention, preserving explicit height modeling at higher memory cost.

## Key Concepts

- **Lift-Splat Occupancy (BEVDepth-style).** Combines an image encoder (such as ResNet-18 or frozen DINOv2) with a DepthNet that outputs a $D$-bin depth distribution (for example $D = 112$ bins) and a $C$-channel context vector per pixel.
  - *Lift:* Computes the outer product of the context vector and depth probabilities at every pixel, placing weighted features along the camera frustum.
  - *Splat:* Projects frustum points into ego coordinates using camera calibration and aggregates features into a voxel grid (such as $200 \times 200 \times 16 $) via `index_add`, followed by a 3D convolutional neural network (CNN) decoder predicting semantic logits (for example $18$ classes).
  - *Auxiliary depth supervision (BEVDepth trick):* Projects light detection and ranging (LiDAR) points into each camera to compute an auxiliary depth cross-entropy loss. Lecture 20 gives about $4\%$ to $5\%$ of image pixels receiving LiDAR depth in the KITTI setting. The deck does not give a coverage figure for a downsampled feature grid, so the $69\%$ used in the examples below is an assumed value. The auxiliary loss sharpens depth distributions; the deck does not report a measured mean intersection over union (mIoU) change.
- **BEVDet-Occ.** Retrofits occupancy prediction onto an existing 2D BEV detection pipeline without heavy 3D backbones.
  - *Pipeline:* Image backbone (ResNet-50 or Swin) $\rightarrow$ neck outputting image features $N \times 64 \times \frac{H}{16} \times \frac{W}{16}$ and depth distributions $N \times D \times \frac{H}{16} \times \frac{W}{16}$ $\rightarrow$ depth lift via outer product $\rightarrow$ BEVPool splat (collapsing vertical pillars along $Z$ into a 2D BEV grid, e.g., $64 \times 128 \times 128 $) $\rightarrow$ 2D BEV encoder (downsampling to $512 \times 32 \times 32$ and upsampling back to $256 \times 128 \times 128 $) $\rightarrow$ channel-to-height decode and head producing an $X \times Y \times Z \times C$ semantic grid.
  - *Shared infrastructure and pretraining guardrail:* 3D detection and occupancy share the same camera-to-BEV trunk. Public checkpoints pretrained with supervised Occ3D labels serve as an expensive-label upper bound, but they must never be used to initialize a method claiming to train without 3D labels, as doing so leaks 3D supervision into the proposed arm.
- **FlashOcc.** Replaces heavy 3D convolutions with 2D convolutions in the BEV encoder and substitutes a 3D occupancy head with a **channel-to-height** operator. The final 2D layer produces $C \cdot Z$ channels, and a zero-parameter tensor reshape restores height:

$$
F_{2\text{D}} \in \mathbb{R}^{(C \cdot Z) \times X \times Y} \;\longrightarrow\; F_{3\text{D}} \in \mathbb{R}^{C \times X \times Y \times Z}
$$

  An optional temporal fusion module provides short-term history. FlashOcc is fast, memory efficient, allows branching a 2D CenterHead prior to channel-to-height, and serves as a strong backbone for testing architecture-independent distillation or teacher gains.
- **Panoptic-FlashOcc.** Extends FlashOcc to panoptic occupancy by adding a Panoptic-DeepLab-inspired **centerness head** on the 2D BEV features:
  - A **center heatmap head** predicting instance center probability at every $H \times W$ BEV location.
  - A **center regression head** predicting 3D offsets (needed because a vehicle spans multiple $Z$ voxels).
  - A **parameter-free panoptic fusion block** extracting an $M \times 3$ list of instance centers and assigning every "thing" voxel to its nearest predicted center, while "stuff" classes retain semantic labels only.
- **PanoOcc.** Unifies dense semantic occupancy and sparse instance segmentation directly in 3D space using query-based attention.
  - *Pipeline:* Multi-frame camera features $\rightarrow$ coarse 3D voxel queries updated via voxel self-attention and deformable cross-attention to image features $\rightarrow$ temporal alignment and fusion using ego odometry $\rightarrow$ coarse-to-fine voxel upsampling with 3D deconvolution $\rightarrow$ dual task head.
  - *Dual head:* A dense semantic multilayer perceptron (MLP) branch predicts semantic occupancy, while a sparse instance branch applies voxel selection, pooling, and detection transformer (DETR) object queries; a refinement module merges both into semantic occupancy plus instance centers and offsets.
  - *Trade-off:* Explicit 3D queries model height and temporal completion directly, but remain memory intensive at high voxel resolutions compared to 2D-trunk designs like FlashOcc.

### Common Pitfalls

- **Assuming BEVPool preserves explicit 3D height features.** Splatting features into vertical pillars collapses the $Z$ axis into a 2D BEV map; BEVDet-Occ and FlashOcc rely on the 2D encoder learning channel encodings that unfold into height during channel-to-height reshaping.
- **Counting parameters for channel-to-height.** Channel-to-height is purely a tensor view/reshape operation with $0$ learnable parameters (all learned weights sit in the preceding 2D convolutional layers).
- **Assigning instance IDs to stuff classes.** In both Panoptic-FlashOcc and PanoOcc, only countable "thing" classes (cars, pedestrians, cyclists) receive instance identities; amorphous "stuff" classes (road, vegetation, buildings) remain semantic only.
- **Leaking 3D labels via pretrained checkpoints.** Initializing a self-supervised or 2D-supervised occupancy model from a public Occ3D-pretrained checkpoint invalidates any claim of being free of 3D labels.

### ELI5

Building a full 3D statue out of heavy clay blocks (3D convolutions and 3D voxel queries) is slow and uses a lot of memory. FlashOcc and BEVDet-Occ take a shortcut: they paint a flat 2D map with many layers of color channels and then unfold those stacked channels upward like a paper accordion to recover height at zero extra parameter cost. PanoOcc takes the direct route, sculpting the 3D volume directly with 3D attention queries, which keeps height explicit at the expense of higher memory usage.

## Worked Examples

**1. Lifted frustum tensor size.** Take $C = 64$ context channels and $D = 112$ depth bins on an $18 \times 50$ feature grid ($900$ feature pixels per camera):

- Values per pixel: $64 \times 112 = 7{,}168$.
- Values per camera frustum: $900 \times 7{,}168 = 6{,}451{,}200$.
- Memory per camera in `fp32` ($4\text{ bytes}$ per value):

$$
6{,}451{,}200 \times 4\text{ bytes} = 25{,}804{,}800\text{ bytes} \approx 25.8\text{ MB}
$$

- Across a $6$-camera surround rig: $6 \times 25.8\text{ MB} \approx 154.8\text{ MB}$ ($\approx 155\text{ MB} $) for the lifted frustums alone.

**2. Feature cells covered by one LiDAR sweep (assumed coverage).** On an $18 \times 50 = 900$-cell feature grid with an assumed $69\%$ sweep coverage:

$$
0.69 \times 900 = 621\text{ supervised cells}, \qquad 900 - 621 = 279\text{ unsupervised cells}
$$

**3. Channel-to-height tensor size versus a single 3D convolution.** With $C = 16$ classes and $Z = 16$ height bins on a $128 \times 128$ BEV grid, the final 2D layer outputs $16 \times 16 = 256$ channels:

- Element count before reshape: $256 \times 128 \times 128 = 4{,}194{,}304$.
- Element count after reshape ($C \times X \times Y \times Z $): $16 \times 128 \times 128 \times 16 = 4{,}194{,}304$.
- Added parameters for reshape: $0$.
- By contrast, a single $3 \times 3 \times 3$ convolution with $16$ input and $16$ output channels requires:

$$
3 \times 3 \times 3 \times 16 \times 16 = 27 \times 256 = 6{,}912\text{ weights}
$$

  (plus $16$ bias parameters if enabled).

**4. Nearest-center panoptic assignment.** A "thing" voxel lies at $(5, 5, 1)$, and two predicted instance centers lie at $p_1 = (4, 5, 1)$ and $p_2 = (9, 5, 1)$. The Euclidean distances are:

$$
d_1 = \sqrt{(5-4)^2 + 0 + 0} = 1, \qquad d_2 = \sqrt{(5-9)^2 + 0 + 0} = 4
$$

Because $d_1 < d_2$, the parameter-free assignment block assigns the voxel to instance center $p_1 = (4, 5, 1)$.

## Practice Questions

**Q1.** Describe the lift and splat steps in BEVDet-Occ, and explain what geometric dimension is collapsed during the splat.

> **Answer:** The lift computes an outer product between per-pixel image features ($N \times 64 \times \frac{H}{16} \times \frac{W}{16} $) and predicted depth probabilities ($N \times D \times \frac{H}{16} \times \frac{W}{16} $), forming a 3D feature frustum per camera mapped into ego coordinates via calibration. The splat (BEVPool) aggregates features falling into the same vertical pillar into a 2D BEV grid, collapsing the $Z$ (height) axis so height must be recovered later via channel-to-height decoding.

**Q2.** Explain the channel-to-height operator and why it reduces computation and parameter count.

> **Answer:** The 2D BEV encoder outputs $C \cdot Z$ channels, and a zero-parameter reshape transforms $F_{2\text{D}} \in \mathbb{R}^{(C \cdot Z) \times X \times Y}$ into $F_{3\text{D}} \in \mathbb{R}^{C \times X \times Y \times Z}$. Because it is purely a reshape, it adds zero parameters and replaces expensive 3D convolutions and 3D deconvolutions while preserving total element count (e.g., $256 \times 128 \times 128 = 16 \times 128 \times 128 \times 16 = 4{,}194{,}304 $).

**Q3.** Contrast FlashOcc and PanoOcc in how they handle 3D computation and representation.

> **Answer:** FlashOcc avoids 3D operations by running a 2D BEV convolutional trunk and recovering height through channel-to-height reshaping, yielding high speed and low memory usage at the cost of encoding height implicitly in channels. PanoOcc models 3D space directly with coarse-to-fine 3D voxel queries, voxel self-attention, image cross-attention, and 3D deconvolution, keeping height explicit at substantially higher memory cost at fine resolutions.

**Q4.** How does Panoptic-FlashOcc produce instance identities from a semantic occupancy volume?

> **Answer:** It adds a BEV center heatmap head (predicting center probability per $H \times W$ cell) and a center regression head (predicting 3D offsets). A parameter-free panoptic block constructs an $M \times 3$ list of instance centers and assigns every "thing" voxel to its nearest center, while "stuff" classes keep semantic labels only.

**Q5.** Why is it invalid to initialize a "3D-label-free" occupancy method with public Occ3D-pretrained checkpoints?

> **Answer:** Public Occ3D-pretrained checkpoints were trained with dense 3D occupancy supervision. Using them as an expensive-label upper bound is valid, but initializing a proposed label-free arm from those weights leaks 3D supervision into the model and invalidates the label-free claim.

---

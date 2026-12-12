# 3D Data Representations and LiDAR Detector Families

> **Final exam weight:** Module 2, light detection and ranging (LiDAR) Sensing Physics, 3D Segmentation and Panoptic Perception: **15% of the exam** (post-midterm), the instructor's figure. Topic: 3D representations and segmentation losses, about **5.0% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

## Overview

In 3D autonomous-driving perception, the choice of input representation shapes an architecture even more deeply than the loss function. The representation dictates what operators (2D convolutional neural networks (CNNs), 3D sparse convolutions, set multilayer perceptrons (MLPs), or transformers) can run on the data, how memory scales with range and resolution, and what geometric or semantic cues are discarded before the first learned layer. Comparing the six primary 3D representations and five LiDAR detector families clarifies where PointPillars and CenterPoint sit in the broader design space.

## Key Concepts

- **Six core 3D perception representations:**
  - **Raw points** ($N \times [x, y, z, r] $): Preserve exact 3D geometry without quantization, but points are unordered with irregular spatial density, requiring specialized set or neighbor-search operators (PointNet++, PointRCNN, PTv3).
  - **3D voxels**: Discretize space into a regular 3D grid with per-cell features. Retaining full 3D structure preserves fine height detail, but dense 3D convolutions incur cubic memory growth, so practical detectors rely on 3D sparse convolutions (VoxelNet, Sparsely Embedded Convolutional Detection (SECOND), CenterPoint).
  - **Pillars**: Collapse the vertical axis into a single bin per $(x, y)$ cell so a pure 2D CNN can run at high speed with simple tensor shapes, at the cost of compressing fine vertical structure (PointPillars).
  - **Range image**: Projects LiDAR returns into a dense 2D matrix indexed by laser beam (elevation) and azimuth angle. Standard 2D image CNNs run quickly on the native sensor layout, but physical object size shrinks dramatically with distance (RangeNet++, SalsaNext, RangeDet).
  - **Bird's-eye view (BEV) grid**: Top-down 2D feature map aligned directly with the motion planner's coordinate frame. It simplifies multi-sensor and temporal fusion, but squashes vertical geometry (BEVFusion, BEVFormer, Lift-Splat-Shoot (LSS)).
  - **Camera frustum**: Dense 2D image pixels representing camera rays with unknown depth. It delivers rich visual semantics at low sensor cost, but metric depth must be inferred (LSS, BEVDepth, Position Embedding Transformation (PETR)).
- **Sensor complementarity rule of thumb.** LiDAR provides direct metric 3D geometry without depth inference, whereas cameras provide dense visual semantics without an active range sensor. Multi-modal fusion combines both strengths in a shared space such as BEV.
- **Five LiDAR detector families and their primary engineering costs:**
  - **Voxel / sparse CNN** (SECOND, VoxelNeXt, LargeKernel3D): Strong 3D spatial fidelity; main cost is custom sparse convolution kernel engineering.
  - **Point-voxel hybrid** (PV-RCNN, VoxelRCNN): Combines fast voxel proposals with exact point-level refinement; main cost is two-stage pipeline complexity and latency.
  - **BEV center-based** (CenterPoint and variants): Clean anchor-free detection and velocity-assisted tracking; main cost is dependence on upstream BEV feature quality.
  - **Transformer / attention** (TransFusion, UniTR, DSVT): Flexible cross-modal fusion and long-range context; main cost is attention compute and latency.
  - **Temporal 4D multi-sweep** (multi-frame LiDAR and BEV detectors): Densifies sparse distant objects and improves velocity estimation; main cost is ego-motion temporal alignment and multi-frame latency.

### ELI5: representation decides what the network can see

A standard convolution operates over a regular grid. Because LiDAR arrives as an irregular cloud of points, the representation chooses how to place those points onto a grid, and every projection keeps some details while discarding others. Pillars keep ground layout and drop vertical slices; voxels keep vertical slices at higher memory cost; range images keep the sensor's native grid but distort apparent object scale with distance.

## Worked Examples

**Pillar versus 3D voxel column count.** Consider a $4\text{ m}$ vertical detection range ($z \in [-3, 1]\text{ m} $). A pillar uses $1$ vertical cell per $(x, y)$ column. An isotropic 3D voxel grid with $v_z = 0.16\text{ m}$ requires:

$$
N_z = \frac{4.0}{0.16} = 25\text{ cells per column}
$$

That is $25\times$ more grid cells along the vertical axis alone, explaining why dense 3D voxel grids scale cubically in memory and motivate sparse 3D convolutions or single-bin pillars.

**Relative range error sensitivity.** Suppose a depth or localization estimate has a $0.5\text{ m}$ error at $30\text{ m}$ range:

$$
\text{Relative error} = \frac{0.5}{30} \approx 0.0167 = 1.7\%
$$

Even a $1.7\%$ relative depth error corresponds to half a meter in world space, which can be large enough to shift a vehicle across a lane boundary or alter emergency braking decisions.

**LiDAR sensor density comparison (illustrative).** The per-sweep point counts for specific sensors are not given in the course decks, so the numbers below are an example of the method, not measured values. Take a sweep with $N_a = 34{,}720$ points for a $32$-beam sensor and $N_b = 115{,}603$ for a $64$-beam sensor:

$$
\frac{115,603}{34,720} \approx 3.33\times
$$

In this example the denser sensor gives about three times as many returns per frame. The ratio, not the absolute count, is the point.

## Practice Questions

**Q1.** Why does PointPillars collapse height into a single bin instead of using 3D voxels? Summarize the architectural trade-off.

> **Answer:** Collapsing height to one bin turns the scene into a 2D BEV grid, allowing standard, fast 2D CNNs with simple tensor layouts. Multi-bin 3D voxels preserve vertical geometry, but dense 3D convolutions suffer cubic memory growth, requiring complex sparse 3D convolution kernels. Pillars trade away fine vertical height detail in exchange for speed and engineering simplicity.

**Q2.** What geometric distortion makes 2D object detection difficult on a LiDAR range image, and why does it occur?

> **Answer:** Apparent object size varies sharply with distance (perspective/range scaling). Because a range image indexes points by beam elevation and azimuth angle, a car at $10\text{ m}$ subtends many more beams and azimuth columns than the exact same car at $60\text{ m}$, forcing a 2D range-image CNN to handle large scale variations that do not occur in metric BEV grids.

**Q3.** Explain the sensor complementarity principle between LiDAR and cameras in 3D autonomous perception, naming one concrete representational strength of each modality.

> **Answer:** LiDAR provides direct, accurate metric 3D geometry (exact $(x, y, z)$ coordinates in raw points or metric voxels) without needing to infer depth. Cameras provide dense, high-resolution visual semantics (appearance, traffic signs, lane markings, fine object categories in the camera frustum) at low cost, though depth must be inferred. Fusion combines metric 3D geometry with rich semantics.

**Q4.** Compare the primary engineering costs of a BEV center-based detector against a temporal 4D multi-sweep detector.

> **Answer:** A BEV center-based detector (such as CenterPoint) simplifies detection and tracking, but its accuracy depends heavily on the quality and spatial resolution of the upstream BEV feature map. A temporal 4D detector aggregates multiple sweeps to handle sparsity and estimate motion, but pays for ego-motion compensation (temporal alignment of past sweeps into the current frame) and higher compute latency.

**Q5.** A student claims that 3D voxel detectors are unusable on modern graphics processing units (GPUs) because dense 3D grids exhaust memory. Correct this statement.

> **Answer:** Dense 3D convolutions indeed exhibit cubic memory growth, which makes high-resolution dense 3D CNNs impractical. However, modern voxel detectors (such as SECOND, VoxelNeXt, and voxel-backbone CenterPoint) exploit the fact that over $90\%$ of 3D space is empty by using 3D sparse convolutions that compute only on occupied voxels, trading memory pressure for sparse kernel engineering complexity.

---

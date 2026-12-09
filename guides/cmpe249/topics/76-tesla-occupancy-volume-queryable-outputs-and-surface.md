# Tesla Occupancy Network: Volume Output, Queryable Outputs, and Surface Output

> **Final exam weight:** Module 5, Multi-Camera 3D Perception and 3D Occupancy Networks: **15% of the exam** (post-midterm), the instructor's figure. Topic: 3D occupancy networks, about **7.5% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M5 | phase=post | topic="3D occupancy networks" | weight=15.0% -->

## Overview

A 2D bird's-eye-view (BEV) representation flattens vertical geometry onto the ground plane, which makes overhanging structures, sloped terrain, and arbitrary 3D obstacles difficult to represent accurately. Tesla's occupancy network addresses this limitation by lifting surround-camera images directly into a 3D spatiotemporal representation that supports fast planner queries, smooth road-surface geometry, and a $360^\circ$ free-space distance field.

The pipeline runs from eight rectified surround cameras through RegNet backbones and BiFPN multi-scale fusion into a 3D spatial attention engine, followed by odometry-compensated temporal alignment into a 4D feature volume. From there, the system separates the expensive volume-generation step from cheap per-point queries, while branching parallel Hydra heads off the shared BiFPN features and deriving specialized surface and distance-field outputs for smooth trajectory planning and collision safety.

## Key Concepts

- **Limitations of 2D BEV alone:** Flattening space into a 2D plane struggles with three recurring driving scenarios: overhanging obstacles (tree branches, overhead signs, bridge clearances), variable ground elevation (hills, dips, banked turns), and arbitrary non-class objects (debris, overturned trucks). A volumetric 3D world model predicts occupancy across $(x, y, z)$ rather than only on a flat road plane.
- **Multi-camera input and feature extraction:** Eight surround cameras provide $360^\circ$ coverage using 4-channel raw images without a traditional image signal processor (ISP). Images are rectified and fed to RegNet backbones chosen for low latency and on-chip efficiency, followed by BiFPN layers that fuse high-resolution spatial detail with low-resolution semantic context so both small distant objects and large nearby structures are captured.
- **3D spatial attention lifting:** A spatial attention engine uses 3D spatial queries with multicamera query embeddings to identify which 2D features across cameras correspond to each 3D location. This produces an initial 3D feature cloud purely from camera inputs.
- **Temporal alignment and 4D feature volume:** Single-frame 3D estimates suffer from noise and transient occlusions. A temporal alignment module warps feature volumes from prior timesteps ($t-1$, $t-2$, and earlier) using ego-motion odometry, producing a 4D spatiotemporal feature volume of shape $[C, T, X, Y, Z]$ so a temporarily occluded car persists in memory.
- **Volume upsampling and embedded memory limits:** Upsampling a coarse volume of size $[C, T, X, Y, Z]$ by $16\times$ per spatial axis yields a high-resolution grid of size $16X \times 16Y \times 16Z$. However, storing an explicit $1000^3$ voxel grid exceeds embedded chip memory budgets, which motivates amortizing computation and using compact feature representations.
- **Build-once, query-many architecture:** Generating the high-resolution volume via 3D deconvolution takes roughly $10\text{ to }20\text{ ms}$, whereas evaluating a small query MLP at a single point takes only microseconds. Running the slow volume build once per frame lets the planner issue thousands of fast point queries across candidate trajectories.
- **Planner query mechanics:** To test whether a continuous point $(x, y, z)$ is occupied, the system looks up the surrounding cells in the precomputed feature volume, interpolates a continuous feature vector (via trilinear interpolation), and passes that vector through a lightweight MLP.
- **Explicit upsampled volume vs. implicit coarse feature grid:** Two architectural views of the stored state highlight an important memory-resolution tradeoff: holding an explicitly upsampled $16X \times 16Y \times 16Z$ volume in memory, or retaining a coarse 3D grid of abstract feature vectors decoded on demand by an MLP to support continuous ("infinite-resolution") queries from finite memory without jagged voxel boundaries.
- **Queryable volume outputs:** Querying the volume yields three primary signals: occupancy probability (whether space is blocked), occupancy flow (3D motion vectors distinguishing moving vehicles from parked ones), and sub-voxel shape (fine geometry smaller than a single voxel cell).
- **Parallel Hydra heads:** Task-specific heads such as traffic light recognition, lane-line detection, and static object detection branch directly off the shared BiFPN features in parallel with the 3D spatial attention pathway.
- **Road surface output:** Because driving over a discrete voxel grid produces blocky ground transitions, a dedicated 2D surface branch outputs a dense ground height map $z(x, y)$ together with road surface semantics (asphalt, grass, curb, painted lane lines) to handle hills, dips, speed bumps, and banked turns smoothly.
- **$360^\circ$ distance field:** Derived directly from the Occupancy block of the 3D volume outputs, this safety layer summarizes continuous free-space clearance around the vehicle using known occupied and empty voxels.

### Common Pitfalls

- **Confusing RegNet and BiFPN roles:** RegNet extracts raw visual features from each rectified camera image for low on-chip latency; BiFPN fuses those features across spatial scales.
- **Assuming the MLP runs before feature lookup:** A planner query follows a fixed order: look up the point $(x, y, z)$ in the volume, interpolate the local feature vector, and then run the small MLP decoder.
- **Treating the stored feature grid as raw occupancy probabilities:** In the implicit representation, the grid stores abstract learned feature vectors rather than scalar probabilities, allowing a small MLP to decode continuous occupancy, semantics, flow, and sub-voxel geometry at arbitrary coordinates.
- **Conflating the surface output with the 3D voxel volume:** The surface output is a specialized 2D ground representation (dense height map plus road semantics), whereas the volume output covers full 3D space above and around the road.

### ELI5

Imagine building a detailed 3D clay model of the entire intersection once every fraction of a second. Sculpting the model takes a moment, but once it sits on the table you can point a laser at thousands of spots along your planned path and get an instant yes-or-no collision check for every spot. On top of that, you smooth out the road floor separately so the car glides cleanly over hills and speed bumps instead of bouncing over blocky cubes.

## Worked Examples

**1. Voxel count and memory scaling after $16\times$ upsampling.**

Suppose a coarse feature grid has spatial dimensions $X = Y = Z = 10$ (illustrative). Upsampling by a factor of $16$ on each axis produces a grid of $160 \times 160 \times 160$:

$$N_{\text{coarse}} = 10^3 = 1{,}000 \text{ cells}, \qquad N_{\text{up}} = 160^3 = 4{,}096{,}000 \text{ voxels}$$

The voxel growth ratio is:

$$\frac{N_{\text{up}}}{N_{\text{coarse}}} = 16^3 = 4{,}096$$

Assuming $8$ feature channels stored in FP16 ($2\text{ bytes}$ per value):

$$\text{Memory}_{\text{coarse}} = 1{,}000 \times 8 \times 2 = 16{,}000\text{ bytes} = 16\text{ KB}$$

$$\text{Memory}_{\text{up}} = 4{,}096{,}000 \times 8 \times 2 = 65{,}536{,}000\text{ bytes} \approx 65.5\text{ MB}$$

By contrast, an explicit $1000^3$ grid contains $10^9$ voxels. With the same $8$ channels in FP16, it would require:

$$10^9 \times 8 \times 2 = 16 \times 10^9\text{ bytes} = 16\text{ GB}$$

which is far too large for an embedded automotive chip.

**2. 1D linear interpolation step inside trilinear lookup.**

Suppose a continuous query coordinate lies at $u = 0.25$ between two adjacent voxel centers at $0$ and $1$, whose feature values along one channel are $f(0) = 2.0$ and $f(1) = 4.0$. Linear interpolation yields:

$$f(0.25) = 2.0 \times (1 - 0.25) + 4.0 \times 0.25 = 2.0 \times 0.75 + 4.0 \times 0.25 = 1.5 + 1.0 = 2.5$$

Trilinear interpolation repeats this weighted averaging across all three axes ($x$, $y$, $z $) to produce the continuous feature vector fed into the query MLP.

**3. Amortizing deconvolution latency across planner queries.**

Take $15\text{ ms}$ for the 3D deconvolution step (midway in the $10\text{ to }20\text{ ms}$ range) and an illustrative $2\,\mu\text{s}$ per MLP point query. Evaluating $1{,}000$ trajectory points against a shared precomputed volume takes:

$$T_{\text{total}} = 15\text{ ms} + 1{,}000 \times 0.002\text{ ms} = 15\text{ ms} + 2\text{ ms} = 17\text{ ms}$$

Without sharing the precomputed volume, repeating a $15\text{ ms}$ build for each of the $1{,}000$ queries would take:

$$1{,}000 \times 15\text{ ms} = 15{,}000\text{ ms} = 15\text{ s}$$

## Practice Questions

**Q1.** Name three failure cases of 2D BEV representations and explain how a 3D volumetric occupancy output addresses each one.

> **Answer:** The three failure cases are overhanging obstacles (branches, signs), variable ground elevation (hills, dips), and arbitrary unclassified objects (debris, overturned vehicles). Because BEV collapses the vertical axis, overhangs can be misread as solid walls or missed entirely, and uneven terrain is distorted. A 3D occupancy volume preserves the $z$ coordinate so free space under overhangs and sloped ground remain distinct, and occupancy marks arbitrary objects as occupied without requiring a known class label.

**Q2.** Trace the pipeline from eight surround camera images to a 4D spatiotemporal feature volume.

> **Answer:** Eight $360^\circ$ surround cameras provide 4-channel raw images (without an ISP) that are rectified and processed by RegNet backbones for low-latency feature extraction. BiFPN layers fuse features across multiple scales. A spatial attention engine uses 3D spatial queries and multicamera query embeddings to sample 2D features into a 3D feature cloud. Finally, a temporal alignment module warps prior feature volumes ($t-1$, $t-2$, and earlier) using ego-motion odometry to build a 4D volume of shape $[C, T, X, Y, Z]$.

**Q3.** Why does the architecture run the 3D deconvolution once per frame and the query MLP thousands of times?

> **Answer:** Building the high-resolution volume via deconvolution is relatively slow ($10\text{ to }20\text{ ms} $), whereas a single lookup, interpolation, and MLP evaluation takes microseconds. Because the planner checks hundreds or thousands of candidate trajectory points per frame, computing the volume once and querying it repeatedly keeps total latency near $15\text{ to }20\text{ ms}$ instead of scaling linearly with the number of queries.

**Q4.** Compare storing an explicitly upsampled $16X \times 16Y \times 16Z$ volume in memory against storing a coarse 3D feature grid queried by a coordinate MLP.

> **Answer:** An explicitly upsampled high-resolution grid directly stores fine spatial cells for lookup, but memory scales cubically with resolution and becomes prohibitive on embedded hardware at scales like $1000^3$. Storing a coarse grid of abstract feature vectors paired with trilinear interpolation and a small MLP keeps memory finite while supporting continuous-coordinate queries ("infinite resolution") for occupancy probability, semantics, flow, and sub-voxel geometry.

**Q5.** What capabilities do the road surface output and the $360^\circ$ distance field add beyond the 3D voxel volume?

> **Answer:** The road surface output supplies a smooth, dense ground height map $z(x, y)$ and road surface semantics (asphalt, curb, grass, lane markings), avoiding the blocky ground geometry of plain voxels over hills, dips, speed bumps, and banked turns. The $360^\circ$ distance field is derived from the Occupancy block of the volume outputs and provides a compact safety layer summarizing free-space clearance around the car.

---

# Driving Stack: Depth to Occupancy, Tesla Public Stack, and Research Strategy

> **Final exam weight:** Module 5, Multi-Camera 3D Perception and 3D Occupancy Networks: **15% of the exam** (post-midterm), the instructor's figure. Topic: 3D occupancy networks, about **7.5% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M5 | phase=post | topic="3D occupancy networks" | weight=15.0% -->

## Overview

A monocular depth map describes only the visible surface along each camera pixel, whereas an autonomous vehicle motion planner needs to know which 3D regions around the car are drivable free space, which are occupied by obstacles, and which lie hidden behind occluders (unknown). Consequently, modern driving stacks treat monocular depth not as the final perception product, but as a geometric teacher or intermediate supervision signal for 3D occupancy networks.

This connects three closely related ideas in autonomous driving perception:

- **Ray-based depth-to-occupancy conversion:** Turning metric per-pixel depth maps into 3D free, occupied, and unknown voxel labels along camera rays.
- **Direct vector-space occupancy and fleet auto-labeling:** Building multi-camera occupancy and flow directly in 3D vector space (as described in Tesla's public talks) and generating dense supervision offline by aligning multi-trip fleet clips into 3D world reconstructions.
- **Label-efficient research strategy:** Using strong offline depth teachers (with temporal filtering and optional LiDAR prompting) to supervise a camera-only student (such as BEVDet or FlashOcc) under strict experimental controls, validated on downstream autonomy metrics rather than depth error alone.

## Key Concepts

- **Ray-based free space from metric depth:** Given a calibrated camera ray $\text{ray}(\mathbf{o}, \mathbf{r})$ with measured metric depth $D(u, v)$:
  - Cells along the ray with distance $t < D(u, v)$ lie strictly in front of the observed surface and are labeled **free**.
  - The cell containing $t = D(u, v)$ is labeled **occupied**.
  - Cells with $t > D(u, v)$ lie behind the observed surface and remain **unknown** (occluded).
- **Depth-to-occupancy supervision pipeline:** Metric depth $\to$ 3D surface samples $\to$ ray tracing (marking free space before each surface) $\to$ 3D occupancy grid (free, occupied, unknown) $\to$ semantic head adding object class and motion labels.
- **Why planners prefer occupancy over depth maps:** Occupancy explicitly represents free space, occluded unknown regions, and dynamic obstacles, whereas a depth map only describes visible 2D surfaces and says nothing directly about regions behind occluders.
- **Caveats of depth teachers:** Depth teachers supply scalable, low-cost geometry labels, but semantics and long-tail obstacle classes still require dedicated supervision. In addition, per-frame depth flickering creates **unstable occupancy** targets as voxels oscillate between free and occupied across frames, making temporal consistency essential.
- **Tesla public stack architecture:** Public disclosures describe 8 surround camera video streams (12-bit raw imagery) feeding a shared backbone, feature pyramid, 3D spatial queries/attention, and vector-space features that directly output 3D **occupancy and flow**, treating depth as an internal geometric ingredient rather than the final deliverable. Public safety documentation explicitly characterizes FSD as **supervised** and requiring active driver attention.
- **Fleet multi-trip auto-labeling:** Offline pipelines aggregate multi-trip fleet video clips, perform multi-trip pose alignment and static/dynamic 3D scene reconstruction, auto-label lanes, objects, and occupancy in 3D world coordinates, and project labels back into individual camera frames via camera pose:

$$\text{labels}_t = \mathrm{Project}(\text{3D\_world\_model}, \text{camera}_t, \text{pose}_t)$$

  Patent publications (such as US20260105765A1) serve as evidence of **disclosed methods**, not proof of exact production deployment.
- **Label-efficient autonomy research strategy:**
  - **Teacher (training only):** A metric depth foundation model (such as DA-V2-Metric or UniDepthV2) enhanced with temporal filtering and video consistency, optionally prompted or labeled by offline LiDAR.
  - **Supervision bridge:** Ray-traced occupancy labels encoding free and occupied space.
  - **Student (camera-only at inference):** A camera-only BEV/occupancy model (such as BEVDet or FlashOcc) that never uses LiDAR at inference time.
  - **Fair controls:** Comparisons must hold the **same backbone, same head, same data budget, and same fine-tuning schedule** fixed.
  - **Validation bar:** Lower depth error alone is only a diagnostic; the research claim must prove measurable gains on downstream autonomy tasks (detection, occupancy, map estimation, or motion forecasting).

### ELI5: Turning a Wall Measurement Into a Room Map

A depth map tells you where the wall is. An occupancy grid also tells you that the air between you and the wall is empty (safe to enter) and that everything behind the wall is unknown (could hide a hazard). Fleet auto-labeling rebuilds the street once by combining many drives into a clean 3D model, then projects those verified 3D labels back onto every individual camera frame using each car's exact pose.

## Worked Examples

### 1. Counting Free, Occupied, and Unknown Voxels Along One Ray

Suppose a 1D voxel grid along a camera ray has voxel resolution $\Delta = 0.5\text{ m}$, so voxel $k$ spans the interval $[0.5k,\; 0.5(k + 1))\text{ m}$ for $k = 0, 1, 2, \dots$. Let the measured surface depth along the ray be $D = 20.2\text{ m}$.

- **Free voxels ($t < D $):** Voxels $k = 0$ through $k = 39$ span $[0.0,\; 20.0)\text{ m}$. All lie strictly in front of the $20.2\text{ m}$ surface, giving **$40$ free voxels**.
- **Occupied voxel ($t = D $):** Voxel $k = 40$ spans $[20.0,\; 20.5)\text{ m}$ and contains $D = 20.2\text{ m}$, so it is labeled **occupied**.
- **Unknown voxels ($t > D $):** All voxels $k \ge 41$ ($[20.5, \infty)\text{ m} $) lie behind the observed surface and remain **unknown**.

Changing voxel size $\Delta$ changes the integer count of free cells ($\lfloor D / \Delta \rfloor = \lfloor 20.2 / 0.5 \rfloor = 40 $) without changing the ray rule.

### 2. Projecting a Static 3D World Point Across Moving Camera Frames

In a pinhole camera model, a 3D point $(X, Y, Z)$ expressed in the camera frame at time $t$ projects to pixel coordinates $(u, v)$:

$$u = f \frac{X}{Z} + c_x, \qquad v = f \frac{Y}{Z} + c_y$$

Use focal length $f = 1266\text{ px}$ (matching nuScenes) and an illustrative $1600 \times 900$ image with principal point $(c_x, c_y) = (800, 450)\text{ px}$:

- **At time $t_1$**, suppose the static world point lies at $(X, Y, Z) = (2.0,\; 0.5,\; 20.0)\text{ m}$ in the camera frame:

$$u_1 = 1266 \times \frac{2.0}{20.0} + 800 = 126.6 + 800 = 926.6\text{ px}, \qquad v_1 = 1266 \times \frac{0.5}{20.0} + 450 = 31.65 + 450 = 481.65\text{ px}$$

- **At time $t_2$**, suppose the ego vehicle moves $2.0\text{ m}$ forward along $Z$, placing the same static point at $(2.0,\; 0.5,\; 18.0)\text{ m}$ in the new camera frame:

$$u_2 = 1266 \times \frac{2.0}{18.0} + 800 = 140.67 + 800 = 940.67\text{ px}, \qquad v_2 = 1266 \times \frac{0.5}{18.0} + 450 = 35.17 + 450 = 485.17\text{ px}$$

Because the vehicle's pose changes at every frame, auto-labeling requires accurate per-frame $\text{pose}_t$ inside $\mathrm{Project}(\text{3D\_world\_model}, \text{camera}_t, \text{pose}_t)$ to map each static 3D label onto its exact pixel location across all frames.

## Practice Questions

**Q1.** What additional information does a ray-based occupancy label provide beyond a per-pixel metric depth map, and why does a planner need it?

> **Answer:** Under the ray rule, every voxel before $D(u, v)$ is marked free, the voxel at $D(u, v)$ is marked occupied, and voxels behind $D(u, v)$ remain unknown. A depth map only gives visible surface distances, whereas an occupancy grid explicitly encodes verified drivable free space, unknown occluded blind spots, and obstacles needed for safe path planning.

**Q2.** Explain why "flickering depth becomes unstable occupancy," and identify the teacher-side mechanism used to mitigate it.

> **Answer:** If a monocular depth teacher's estimate shifts by even a few meters from one frame to the next, ray tracing flips border voxels back and forth between free and occupied across consecutive timesteps, giving the occupancy student noisy, contradictory supervision. Applying temporal filtering and enforcing video consistency on the depth teacher stabilizes geometry labels before ray tracing.

**Q3.** Along a camera ray with a measured surface depth $D$, how does the ray rule label the voxels, and what changes if the voxel size is made finer?

> **Answer:** Voxels with distance $t < D$ are labeled free, the voxel containing $D$ is labeled occupied, and voxels beyond it are unknown. A finer voxel size changes how many free cells fit in front of the surface, but it does not change the ray rule or which side of the surface each region falls on.

**Q4.** Why must a fair comparison of depth-teacher supervision hold the student backbone, head, data budget, and fine-tuning schedule identical?

> **Answer:** Changing the backbone or head confounds teacher supervision gains with architectural capacity; changing the data budget or fine-tuning schedule confounds them with extra training compute or data exposure. Fixing all four controls isolates the true causal effect of the teacher's ray-traced supervision on downstream performance.

**Q5.** A research proposal argues that a depth teacher improves a camera-only driving stack solely because the teacher lowers monocular AbsRel. What is missing from this claim, and what experiment closes the gap?

> **Answer:** Depth error is only an intermediate diagnostic, not proof of better driving perception. Closing the gap requires running the full teacher $\to$ temporally filtered ray labels $\to$ camera-only student (such as BEVDet or FlashOcc) pipeline under fixed controls (same backbone, head, data budget, and schedule) and demonstrating measurable gains on downstream autonomy benchmarks such as 3D occupancy, object detection, map estimation, or motion forecasting.

---

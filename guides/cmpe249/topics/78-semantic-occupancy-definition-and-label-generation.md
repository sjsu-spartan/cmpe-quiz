# Semantic Occupancy: Definition and Label Generation

> **Final exam weight:** Module 5, Multi-Camera 3D Perception and 3D Occupancy Networks: **15% of the exam** (post-midterm), the instructor's figure. Topic: 3D occupancy networks, about **7.5% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

## Overview

In 3D driving perception, bounding boxes describe discrete actors, whereas semantic occupancy describes the entire scene: free space, continuous surfaces, and irregular geometry. Rather than detecting only predefined object categories, 3D semantic occupancy assigns a geometric and semantic state to every voxel in a 3D volume around the vehicle.

Crucially, dense 3D occupancy ground truth is not measured directly by sensors. LiDAR sweeps return sparse surface points with wide gaps between laser beams. Training labels must therefore be constructed through multi-sweep aggregation, semantic painting, surface reconstruction, and visibility reasoning. Because supervised models cannot exceed the fidelity of their targets, every design choice in label generation directly bounds downstream occupancy accuracy.

## Key Concepts

- **Formal definition:** 3D semantic occupancy predicts what exists at every discrete voxel location in 3D space. The output is a mapping:

$$Y: \mathbb{Z}^3 \to \{\text{free},\, c_1, \dots, c_C,\, \text{unknown}\}$$

  Each voxel carries a geometric state and, when occupied, one of $C$ semantic class labels.
- **Stuff vs. things:** Semantic classes divide into *stuff* (amorphous background surfaces such as road, sidewalk, terrain, vegetation, and buildings) and *things* (countable objects such as cars, trucks, pedestrians, bicycles, cones, and barriers).
- **Free vs. unknown visibility semantics:** The distinction between `free` and `unknown` is a visibility statement rather than an ordinary semantic class. `free` means a sensor ray verified the voxel as empty; `unknown` means the voxel was never observed (for example, occluded behind a truck or wall).
- **Multi-view task formulation and benchmarks:** Given $N$ multi-view camera images $I_1, \dots, I_N$, an occupancy network predicts a 4D tensor $V \in \mathbb{R}^{X \times Y \times Z \times C}$ holding a probability distribution over $C$ classes (including `free` or `unknown`) at each voxel. Dense grids support planning, neural rendering, forecasting, and multi-task transfer, and are evaluated on standard benchmarks such as Occ3D and OpenOccupancy.
- **Why occupancy complements boxes and BEV:** Bounding boxes cannot represent irregular obstacles such as debris, construction zones, or articulated buses. BEV maps collapse the height dimension $Z$, making overhanging branches, bridges, and multi-level structures hard to model.
- **General five-stage label pipeline:**
  1. **LiDAR sweeps:** Collect sparse 3D surface returns across time.
  2. **Ego alignment:** Transform sweeps into a single reference frame to densify static geometry.
  3. **Semantic painting:** Attach semantic labels from `lidarseg`, 3D bounding boxes, or vision foundation models (VFMs).
  4. **Visibility estimation:** Apply camera visibility masks and ray-casting to mark ray-verified free space versus unobserved regions.
  5. **Voxelization:** Quantize the densified, labeled scene onto the target 3D voxel grid.
- **SurroundOcc-style five-step label pipeline:**
  1. **Temporal separation:** Separate static background points from dynamic moving-object points across frames to prevent motion smearing.
  2. **Coordinate alignment and concatenation:** Transform static points from frame $t$ into reference frame $0$ via $P_{\text{static}}^{\text{aligned}} = T_{\text{ego}}(t \to 0)\, P_{\text{static}}(t)$ and accumulate sweeps.
  3. **Sparse label reassembly:** Recombine aligned static and per-frame dynamic points into sparse labeled point clouds.
  4. **Poisson surface reconstruction:** Estimate surface normals and solve a 3D Poisson equation to wrap a continuous watertight mesh over the accumulated points, filling inter-beam gaps and giving solid interior volume to objects such as cars and tree trunks.
  5. **Voxelization and semantic transfer:** Mark voxels inside the reconstructed mesh as occupied, assign each occupied voxel's class by nearest-neighbor search over the original labeled points, and label exterior voxels as `free`.
- **Unobserved-space labeling tradeoff:** Labeling every voxel outside a reconstructed mesh as `free` is simple, but it risks marking occluded regions behind walls or trucks as empty without ray evidence. Applying a visibility mask to label unobserved voxels as `unknown` (or ignoring them in the training loss) avoids false free-space supervision.
- **Severe class imbalance:** Real 3D driving grids are overwhelmingly empty air, often exceeding $90\%$ of voxels. This imbalance motivates specialized loss functions (such as class-balanced, focal, Lovasz, or Scene-Class Affinity losses) so models do not collapse to predicting `free` everywhere.

### Common Pitfalls

- **Treating `unknown` as equivalent to `free`:** Merging unobserved voxels into `free` falsely labels occluded regions as safe, driveable space and forces the network to memorize guesses no sensor verified.
- **Aggregating multi-frame LiDAR sweeps without separating dynamic actors:** Transforming all points using only ego-motion causes moving cars and pedestrians to smear into elongated streaks along their trajectories.
- **Skipping surface reconstruction during label generation:** Voxelizing raw accumulated points directly leaves hollow shells and beam-gap holes inside solid objects; Poisson surface reconstruction closes those gaps and fills object interiors.
- **Assuming occupancy labels are exact sensor measurements:** Because labels are synthesized from sparse LiDAR, pose estimates, semantic painting, and mesh reconstruction, errors in any stage propagate directly into training supervision.

### ELI5

A single LiDAR scan only paints a sparse sprinkle of laser dots across the fronts of cars and buildings. Building a dense 3D occupancy answer key is like making a collage rather than taking a photo: you separate moving cars from the static street, stack many scans into one frame, color the dots by object type, shrink-wrap a watertight skin over the dots so objects become solid, chop the world into tiny cubes, and mark hidden areas behind walls as unknown instead of pretending they are empty.

## Worked Examples

**1. Grid size and single-sweep LiDAR sparsity.**

Consider a standard occupancy grid of dimensions $200 \times 200 \times 16$:

$$N_{\text{voxels}} = 200 \times 200 \times 16 = 640{,}000 \text{ voxels}$$

Suppose a single LiDAR sweep returns $30{,}000$ points (illustrative). Even if every single point landed in a distinct voxel, the maximum fraction of the grid covered by one sweep is:

$$\frac{30{,}000}{640{,}000} = 0.046875 \approx 4.7\%$$

This sparsity explains why label pipelines aggregate multiple sweeps and apply surface reconstruction rather than voxelizing a single sweep directly.

**2. Ego alignment of a static point (1D translation).**

Suppose a static sign is observed $10.0\text{ m}$ ahead of the ego vehicle in frame $t$, and the ego vehicle moved $2.0\text{ m}$ forward between reference frame $0$ and frame $t$. Transforming the point into frame $0$ gives:

$$x_{\text{aligned}} = 10.0\text{ m} + 2.0\text{ m} = 12.0\text{ m}$$

Every sweep of the same static sign maps to approximately $12.0\text{ m}$ in frame $0$, allowing multi-frame aggregation to stack returns onto the same voxel.

**3. Motion smearing from unseparated dynamic points.**

Suppose a moving car travels $0.5\text{ m}$ forward between consecutive LiDAR sweeps. Aggregating $5$ consecutive sweeps spans $5 - 1 = 4$ inter-sweep intervals. Without separating dynamic points from static geometry, the car's returns spread over an extra:

$$4 \times 0.5\text{ m} = 2.0\text{ m}$$

making the labeled vehicle $2.0\text{ m}$ longer than its true physical length. Separating static and dynamic points before aggregation prevents this artifact.

**4. Free, occupied, and unknown voxel tally.**

Suppose a $1{,}000$-voxel region contains $80$ occupied voxels, $300$ ray-verified `free` voxels, and $620$ unobserved voxels.

- If unobserved voxels are mistakenly merged into `free`, the grid claims $300 + 620 = 920$ free voxels out of $1{,}000$ ($92\%$ empty), asserting free space in $620$ unchecked cells.
- Under visibility-aware labeling, the $620$ unobserved voxels remain `unknown` and are excluded from supervision, leaving $80 + 300 = 380$ verified voxels to train the network.

## Practice Questions

**Q1.** Define the 3D semantic occupancy output space and explain why `free` and `unknown` must be kept distinct.

> **Answer:** Semantic occupancy maps each integer 3D voxel coordinate to $\{\text{free}, c_1, \dots, c_C, \text{unknown}\}$. `free` means sensor rays observed the voxel as empty, whereas `unknown` means it was not observed (such as behind an occluding vehicle or wall). This distinction is a visibility statement; merging `unknown` into `free` falsely declares unchecked space safe and trains the model on unverified targets.

**Q2.** Name the five stages of the general semantic occupancy label pipeline and identify which stage causes motion smearing if dynamic points are not handled separately.

> **Answer:** The five stages are LiDAR sweeps, ego alignment, semantic painting, visibility estimation, and voxelization. Ego alignment (aggregating multi-frame sweeps in a single reference frame) densifies static surfaces but smears moving actors because their world positions change across sweeps. Separating static and dynamic points before aggregation prevents this smearing.

**Q3.** Why does the SurroundOcc label pipeline apply Poisson surface reconstruction before voxelization?

> **Answer:** LiDAR returns only sparse points on object surfaces with gaps between laser beams. Poisson surface reconstruction estimates normals and solves a 3D Poisson equation to fit a continuous watertight mesh over the accumulated points, filling inter-beam gaps and giving solid interior volume to objects such as cars and tree trunks rather than leaving hollow shells.

**Q4.** Compute the maximum fraction of a $200 \times 200 \times 16$ voxel grid that $30{,}000$ single-sweep LiDAR points can occupy, and state what this implies for label generation.

> **Answer:** The grid contains $200 \times 200 \times 16 = 640{,}000$ voxels. Even with zero collisions between points, $30{,}000$ points cover at most $30{,}000 / 640{,}000 \approx 4.7\%$ of the grid. Because a single sweep is far too sparse to supervise a dense 3D grid, labels must be synthesized through multi-sweep aggregation and surface reconstruction.

**Q5.** Compare labeling all voxels outside a reconstructed surface mesh as `free` against applying a visibility mask that marks unobserved voxels as `unknown`. Why does this difference matter?

> **Answer:** Labeling all mesh-exterior voxels as `free` is straightforward after Poisson reconstruction, but exterior space includes occluded regions behind walls or large vehicles that no ray ever checked. Applying a visibility mask marks those unchecked voxels as `unknown` and excludes them from training loss, preventing false free-space supervision and avoiding misleading safety assumptions.

---

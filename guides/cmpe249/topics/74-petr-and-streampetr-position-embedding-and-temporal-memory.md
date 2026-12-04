# PETR and StreamPETR: Position Embedding and Temporal Memory

> **Final exam weight:** Module 5, Multi-Camera 3D Perception and 3D Occupancy Networks: **15% of the exam** (post-midterm), the instructor's figure. Topic: Multi-camera BEV paradigms, about **7.5% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

## Overview

Sparse 3D query detectors such as DETR3D avoid dense BEV grids by projecting predicted 3D reference points into 2D camera feature maps, but that point-sampling design is fragile whenever a predicted reference point misses the true object. **PETR** (Position Embedding Transformation for 3D Object Detection) removes explicit 3D-to-2D feature sampling by encoding 3D frustum coordinates directly into every 2D image feature token, turning multi-view image maps into 3D position-aware features that object queries can attend to globally.

Because standard PETR processes only a single timestamp, two major successors add temporal reasoning and multi-task flexibility. **PETRv2** aligns past 3D coordinates inside the 3D position-embedding space, introduces a data-adaptive Feature-guided Position Encoder (FPE), and unifies 3D detection, BEV segmentation, and lane queries in one decoder. **StreamPETR** enables online real-time video 3D detection by maintaining a compact feature queue (stream buffer) whose stored historical features are transformed into the current ego frame using vehicle pose, achieving temporal fusion without re-encoding past frames or building a dense BEV grid.

## Key Concepts

- **PETR 3D position embedding pipeline.** Each surround camera image passes through a 2D backbone (such as ResNet with FPN). For each feature pixel $(u, v)$, PETR samples $D$ discrete depth hypotheses $\{d_1, \dots, d_D\}$ along the camera ray and back-projects each $(u, v, d_k)$ point into the 3D ego coordinate frame using camera intrinsics $\mathbf{K}$ and extrinsics $\mathbf{T}_{\text{cam}\to\text{ego}}$ (requiring no LiDAR input). A small MLP maps the pixel's set of 3D coordinates to a 3D position embedding, which is added directly to the 2D image feature to produce 3D position-aware image features.
- **Object queries and global multi-view attention.** PETR uses a fixed set of learnable 3D object queries (as in DETR3D). Each query attends across the 3D position-aware image features from all camera views in the Transformer decoder and outputs class probabilities along with 3D bounding box parameters $(x, y, z, w, l, h, \text{yaw})$.
- **Key architectural shift from DETR3D.** DETR3D extracts image features only at the 2D projection of each query's predicted 3D reference point; if that reference point is inaccurate, the sampled feature comes from background (road or sky). By attaching 3D coordinate embeddings to every image feature token, PETR lets queries perform global cross-attention over all views rather than depending on a single hard point projection.
- **Single-frame limitation of PETR.** Because vanilla PETR operates on single timestamps independently, it lacks motion history across frames, leading to weaker temporal consistency, noisier velocity predictions, and reduced recall under brief occlusions.
- **StreamPETR stream buffer (feature queue).** Designed for online real-time 3D detection on video streams, StreamPETR keeps frame-level feature extraction identical to PETR and avoids re-encoding past frames through the image backbone. Instead, it maintains a rolling feature queue (stream buffer) storing compact representations from previous timestamps.
- **Ego-pose alignment without BEV projection.** At time $t$, StreamPETR transforms stored past-frame coordinates and features into the current ego coordinate frame using the vehicle pose (from odometry or ego-motion estimation). Current queries then attend jointly to current-frame features and ego-aligned historical features directly in 3D query/feature space without constructing a dense BEV grid.
- **Residual motion error for dynamic objects.** Ego-pose alignment cancels ego vehicle translation and rotation, aligning static structures (roads, parked cars, buildings) exactly across frames. Moving objects still shift by their own independent displacement during the time interval, so pure ego-pose alignment leaves a residual position offset equal to the object's own motion.
- **PETRv2 temporal alignment and Feature-guided Position Encoder (FPE).** PETRv2 aligns 3D coordinates from previous frames into the current frame directly inside the 3D position-embedding space. In addition, whereas PETR maps 3D coordinates through a fixed MLP independent of image content, PETRv2's **FPE** uses the 2D image features to modulate the 3D position embedding, making the geometric encoding **data-adaptive** to visual appearance and depth cues.
- **PETRv2 unified multi-task queries.** PETRv2 handles three perception tasks in a single shared backbone and Transformer decoder using task-specific query sets:
  - **Detection queries:** Trained with one-to-one Hungarian matching (classification + 3D box regression).
  - **BEV segmentation queries:** Initialized in BEV space and supervised with focal or cross-entropy loss on the BEV map.
  - **Lane queries:** Initialized in 3D space and supervised with focal loss plus $L_1$ coordinate offsets.
  - Sharing one backbone and decoder reduces compute across tasks, though tasks can compete for representation capacity if loss weights are unbalanced.

### ELI5

PETR stamps a 3D address tag onto every camera pixel based on its camera ray and candidate depths. An object query then simply looks across all camera features for pixels whose 3D address and appearance match a car, without gambling on a single pinpoint projection. StreamPETR gives this system a lightweight short-term memory: instead of re-watching old camera videos from scratch, it keeps a small queue of past features and shifts their coordinates to match where the ego car moved.

## Worked Examples

**Example 1: Computing 3D frustum ray points for one pixel.** Take camera intrinsics $f_x = f_y = 1000$, $c_x = 800$, $c_y = 450$, and pixel $(u, v) = (1200, 650)$. The normalized camera ray direction is:

$$\frac{x}{z} = \frac{1200 - 800}{1000} = 0.4, \qquad \frac{y}{z} = \frac{650 - 450}{1000} = 0.2$$

For any depth hypothesis $z$, the camera-frame 3D point is $(0.4z,\; 0.2z,\; z)$. Evaluating four discrete depth hypotheses $z \in \{5, 15, 25, 35\}\text{ m}$ yields:
- $z = 5\text{ m}$: $(2.0,\; 1.0,\; 5.0)\text{ m}$
- $z = 15\text{ m}$: $(6.0,\; 3.0,\; 15.0)\text{ m}$
- $z = 25\text{ m}$: $(10.0,\; 5.0,\; 25.0)\text{ m}$
- $z = 35\text{ m}$: $(14.0,\; 7.0,\; 35.0)\text{ m}$

All four points lie along the same ray. Transforming them via camera extrinsics into the ego frame and passing them through PETR's coordinate MLP encodes both ray direction and depth range into the pixel's 3D position embedding.

**Example 2: Total 3D frustum points per frame.** Assume $N_c = 6$ surround cameras, each with a stride-16 feature map of size $100 \times 56$ (from a $1600 \times 896$ image), and $D = 4$ depth hypotheses per pixel:
- Points per camera: $100 \times 56 \times 4 = 22{,}400$ 3D coordinates.
- Points per frame across $6$ cameras: $6 \times 22{,}400 = 134{,}400$ 3D coordinates.

Because point count scales linearly with $D$, finer depth discretization directly increases coordinate-embedding compute.

**Example 3: Ego-pose alignment for static versus moving objects.** Suppose the ego vehicle translates $(5.0, 0.0, 0.0)\text{ m}$ forward between frames $t-1$ and $t$ with zero rotation:
- **Static object:** Located at $(30.0, 2.0)\text{ m}$ in the ego frame at $t-1$. Subtracting ego motion places the aligned historical feature at $(30.0 - 5.0, 2.0) = (25.0, 2.0)\text{ m}$ in frame $t$, matching its true ego-frame position with $0.0\text{ m}$ error. Without pose alignment, the query would search $5.0\text{ m}$ too far ahead.
- **Moving object:** Also at $(30.0, 2.0)\text{ m}$ at $t-1$, but moves $+2.0\text{ m}$ forward in global coordinates during the interval, reaching global position $(32.0, 2.0)\text{ m}$. Its true ego-frame position at time $t$ is $(32.0 - 5.0, 2.0) = (27.0, 2.0)\text{ m}$. Ego-pose alignment places the stored feature at $(25.0, 2.0)\text{ m}$, leaving a $2.0\text{ m}$ residual offset equal to the object's independent motion.

## Practice Questions

**Q1.** PETR adds a 3D position embedding to 2D image features using discrete depth hypotheses. Why does a single pixel require multiple depth hypotheses, and how does this design avoid DETR3D's reference-point sampling failure?

> **Answer:** A single pixel $(u, v)$ constrains only a 3D camera ray, not a unique depth. Sampling $D$ discrete depth hypotheses along that ray generates candidate 3D ego-frame points covering the plausible depth range, which an MLP encodes into a 3D position embedding added to the pixel's 2D feature. Because every multi-view image token now carries 3D spatial context, object queries can attend globally across all camera features instead of sampling a single projected point that might miss the object if the query's reference point is inaccurate.

**Q2.** Explain how StreamPETR achieves real-time temporal 3D detection without re-encoding past frames or building a BEV grid. Specify what is stored, how it is transformed, and what each current query attends to.

> **Answer:** StreamPETR uses the same per-frame backbone extraction as PETR and saves compact historical representations in a rolling feature queue (stream buffer) instead of re-running the image backbone on past frames. At each new frame, stored historical features/coordinates are transformed into the current ego coordinate frame using the vehicle's ego pose (odometry), achieving temporal alignment without dense BEV projection. Current-frame object queries then attend jointly to the current 3D position-aware image features and the ego-aligned historical features in the queue.

**Q3.** At time $t-1$, a moving vehicle is at $(30.0, 2.0)\text{ m}$ relative to the ego car. Between $t-1$ and $t$, the ego car moves $5.0\text{ m}$ forward and the target vehicle moves $2.0\text{ m}$ forward in the global frame. Compute the target vehicle's true ego-frame position at time $t$, its ego-pose-aligned past position, and the residual alignment error.

> **Answer:** In global coordinates anchored at the $t-1$ ego origin, the ego car moves to $(5.0, 0.0)\text{ m}$ and the target car moves to $(32.0, 2.0)\text{ m}$, so the target's true ego-frame position at time $t$ is $(32.0 - 5.0, 2.0) = (27.0, 2.0)\text{ m}$. Pure ego-pose alignment subtracts the $5.0\text{ m}$ ego motion from the stored $(30.0, 2.0)\text{ m}$ position, placing it at $(25.0, 2.0)\text{ m}$. The residual offset is $2.0\text{ m}$, which equals the target vehicle's own independent motion that ego-pose compensation alone cannot remove.

**Q4.** How does PETRv2's Feature-guided Position Encoder (FPE) change PETR's 3D position embedding, and why is FPE described as data-adaptive?

> **Answer:** In standard PETR, a fixed MLP maps 3D frustum coordinates to position embeddings using camera geometry alone, independent of what appears in the image. PETRv2's FPE feeds the 2D image features into a modulation branch that scales or gates the 3D position embedding. Because the resulting 3D encoding varies with visual appearance and scene-specific depth cues at each pixel rather than depending solely on static calibration geometry, the position embedding is data-adaptive.

**Q5.** List the three task-specific query sets unified in PETRv2, along with each query set's initialization space and training loss, and identify one trade-off of sharing a single backbone and Transformer across all three tasks.

> **Answer:** PETRv2 unifies (1) **detection queries**, trained with one-to-one Hungarian matching (classification + 3D box regression); (2) **BEV segmentation queries**, initialized in BEV space and trained with focal or cross-entropy loss on the BEV map; and (3) **lane queries**, initialized in 3D space and trained with focal loss plus $L_1$ coordinate offsets. Sharing one backbone and Transformer avoids running three separate perception pipelines, but multi-task sharing introduces gradient interference and capacity competition across tasks if task loss weights are not balanced carefully.

---

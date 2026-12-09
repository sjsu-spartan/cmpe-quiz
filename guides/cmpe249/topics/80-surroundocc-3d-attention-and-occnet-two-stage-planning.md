# SurroundOcc (3D Spatial Cross-Attention) and OccNet (Occupancy Descriptor and Planning)

> **Final exam weight:** Module 5, Multi-Camera 3D Perception and 3D Occupancy Networks: **15% of the exam** (post-midterm), the instructor's figure. Topic: 3D occupancy networks, about **7.5% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M5 | phase=post | topic="3D occupancy networks" | weight=15.0% -->

## Overview

While tri-perspective plane factorization reduces 3D memory cost, SurroundOcc and OccNet demonstrate that full 3D volumetric attention is practical for multi-camera perception when combined with sparse deformable sampling and coarse-to-fine decoding. Together they form two core architectures for camera-only 3D occupancy: SurroundOcc focuses on lifting multi-view images into a dense 3D semantic volume, and OccNet elevates that temporally fused occupancy volume into a shared scene descriptor for perception and motion planning.

## Key Concepts

- **SurroundOcc 3D spatial cross-attention:** SurroundOcc maintains a multi-scale 3D query volume rather than flattening space to 2D. A 3D query $q_p$ at voxel location $p = (x, y, z)$ generates 3D reference points using learned offsets, projects them into visible 2D camera views, and samples multi-scale image features:

$$\mathrm{3D\text{-}DefAttn}(q_p, p, x) = \sum_{m=1}^{M} W_m \sum_{k=1}^{K} A_{mk}\, W'\, x\!\left(\pi(p + \Delta p_{mk})\right)$$

  Here $M$ is the number of attention heads, $K$ is the number of sampled points per head, $A_{mk}$ is the predicted attention weight, $W_m$ and $W'$ are learnable linear projections, $\Delta p_{mk} \in \mathbb{R}^3$ is the learned 3D spatial offset, and $\pi(\cdot)$ projects 3D coordinates onto the 2D image plane. Sampling only $M \times K$ points per hit view avoids the prohibitive cost of global 3D attention.
- **SurroundOcc encoder block structure:** After cross-view deformable attention lifts 2D features into the 3D volume, the features pass through standard Transformer layers (residual Add & Norm and feed-forward network) followed by a 3D convolution layer that refines local 3D neighborhood geometry.
- **Coarse-to-fine 3D upsampling:** SurroundOcc starts from a coarse 3D volume of resolution $H \times W \times Z$ and applies three stages of 3D deconvolution, doubling every spatial axis at each step:

$$H \times W \times Z \;\to\; 2H \times 2W \times 2Z \;\to\; 4H \times 4W \times 4Z \;\to\; 8H \times 8W \times 8Z$$

  At each stage, upsampled features are fused with aggregated 2D-to-3D features from the corresponding scale so fine geometric detail from the camera views is preserved while keeping attention confined to cheaper coarser grids.
- **OccNet motivation:** Bounding boxes oversimplify irregular geometry such as a vehicle with a protruding load or overhanging tail. OccNet quantizes 3D space into a structured semantic grid that captures arbitrary shape details and serves as a unified scene representation.
- **OccNet Stage I (reconstruction):** A visual backbone extracts multi-view image features $F_t$. A BEV encoder combines current BEV queries $Q_t$ with historical BEV features $B_{t-1}$ to build a top-down representation. A cascade voxel decoder then constructs the 3D grid progressively, fusing early-stage current voxels $V'_{t,i}$ with historical voxels $V'_{t-1,i}$ and applying 3D deformable attention over $F_t$ to produce the final volume $V_t$, called the **occupancy descriptor**.
- **OccNet Stage II (multi-task exploitation):** The shared occupancy descriptor $V_t$ drives four downstream tasks without rebuilding separate perception backbones: 3D semantic scene completion, 3D object detection (boxes regressed from the descriptor), BEV segmentation (compressed along $Z $), and motion planning.
- **OccNet planning pipeline:**
  1. **Spatial compression:** Compress the 3D descriptor $V \in \mathbb{R}^{X \times Y \times Z \times C}$ along the height axis $Z$ into a BEV feature and occupancy map $M_{\text{bev}} \in \mathbb{R}^{X \times Y \times C'}$.
  2. **Command-conditioned trajectory sampling:** Given a high-level navigation command $c$ (such as "turn left" or "keep straight"), a sampler generates $N$ candidate trajectories $\mathcal{T} = \{\tau_1, \dots, \tau_N\}$, where each trajectory is a sequence of $T$ future 2D waypoints $(x_1, y_1), \dots, (x_T, y_T)$.
  3. **Cost-based selection:** Pick the minimum-cost candidate trajectory:

$$\tau^* = \arg\min_{\tau \in \mathcal{T}} J(\tau, M_{\text{bev}}, c)$$

     with a simplified cost combining collision avoidance and kinematic smoothness:

$$J(\tau, M_{\text{bev}}) = \sum_{t=1}^{T} \left( \lambda_{\text{col}}\, M_{\text{bev}}(x_t, y_t) + \lambda_{\text{dyn}}\, \lVert \ddot{\tau}_t \rVert \right)$$

     where $\lambda_{\text{col}}\, M_{\text{bev}}(x_t, y_t)$ penalizes waypoints entering occupied cells and $\lambda_{\text{dyn}}\, \lVert \ddot{\tau}_t \rVert$ penalizes harsh acceleration or jerk (second-derivative norm of the path).
  4. **Autoregressive GRU refinement:** Because $\tau^*$ is a coarse, rigid curve, a GRU refines waypoints sequentially using the previous hidden state, previous waypoint, local BEV features, and front-view image features $F_{\text{front}}$:

$$h_t = \mathrm{GRU}\!\left(h_{t-1},\, p_{t-1},\, F_{\text{bev}}(p_{t-1}),\, F_{\text{front}}\right), \qquad \Delta p_t = \mathrm{MLP}(h_t), \qquad p_t = p_{t-1} + \Delta p_t$$

     Front-view features $F_{\text{front}}$ supply vertical and visual cues, such as a changing traffic light or a partially occluded pedestrian, that top-down BEV compression may obscure.

### Common Pitfalls

- **Swapping $M$ and $K$ in SurroundOcc's deformable attention:** $M$ is the number of attention heads and $K$ is the number of sampled points per head, so each query takes $M \times K$ samples per projected view.
- **Assuming OccNet builds the 3D voxel grid in a single shot:** Stage I uses a progressive cascade voxel decoder that fuses historical voxels $V'_{t-1,i}$ with current voxels $V'_{t,i}$ across cascade stages.
- **Confusing $\arg\min$ with $\arg\max$ in trajectory selection:** The planner minimizes the cost $J$ (collision penalty plus acceleration/jerk penalty), so lower cost corresponds to a safer, smoother candidate path.
- **Thinking the GRU outputs absolute coordinates from scratch:** The GRU predicts incremental displacements $\Delta p_t = \mathrm{MLP}(h_t)$ added to the previous waypoint $p_t = p_{t-1} + \Delta p_t$, using its hidden state to carry trajectory momentum.

### ELI5

SurroundOcc paints a 3D map of the street from surround cameras by starting with a tiny blurry cube grid and sharpening it three times, peeking back at the camera photos at each step. OccNet turns that 3D map into a shared memory bank for multiple driving jobs. To plan a path, it flattens the 3D map into a top-down board, scores a handful of preset paths to throw out any that hit obstacles or jerk sharply, and then uses a small step-by-step refiner that also checks the front windshield camera for traffic lights and pedestrians.

## Worked Examples

**1. Sample count per voxel query in 3D deformable attention.**

Suppose SurroundOcc uses $M = 8$ attention heads and $K = 4$ sampled points per head (illustrative). Each voxel query samples:

$$M \times K = 8 \times 4 = 32 \text{ image feature locations}$$

per camera view into which its reference points project. Bounding samples to $32$ sparse locations per view is vastly cheaper than attending to every pixel in every camera image.

**2. Coarse-to-fine voxel growth across three doublings.**

Starting from a coarse base grid of $25 \times 25 \times 2$ (illustrative), three spatial doublings expand each axis by $2^3 = 8\times$, reaching $200 \times 200 \times 16$:

$$N_{\text{base}} = 25 \times 25 \times 2 = 1{,}250 \text{ voxels}, \qquad N_{\text{final}} = 200 \times 200 \times 16 = 640{,}000 \text{ voxels}$$

The total voxel expansion factor is:

$$\frac{640{,}000}{1{,}250} = 8^3 = 512$$

Most final voxels are generated by efficient 3D deconvolutions rather than heavy full-resolution attention.

**3. Candidate trajectory scoring and selection.**

Let $\lambda_{\text{col}} = 10$, $\lambda_{\text{dyn}} = 1$, and $T = 3$ waypoints (illustrative):

- **Candidate A:** Passes through free cells ($M_{\text{bev}} = 0, 0, 0 $) with acceleration norms $\lVert \ddot{\tau}_t \rVert = (0.5, 0.5, 0.5)$:

$$J_A = (0 + 0.5) + (0 + 0.5) + (0 + 0.5) = 1.5$$

- **Candidate B:** Enters one occupied cell at waypoint 2 ($M_{\text{bev}} = 0, 1, 0 $) with acceleration norms $(0.1, 0.1, 0.1)$:

$$J_B = (0 + 0.1) + (10 \cdot 1 + 0.1) + (0 + 0.1) = 10.3$$

- **Candidate C:** Passes through free cells ($M_{\text{bev}} = 0, 0, 0 $) with acceleration norms $(0.2, 0.2, 0.2)$:

$$J_C = (0 + 0.2) + (0 + 0.2) + (0 + 0.2) = 0.6$$

Taking $\arg\min$ selects **Candidate C** ($J_C = 0.6 $), which avoids collisions and minimizes acceleration cost.

**4. Single autoregressive GRU waypoint refinement step.**

Given the previous waypoint $p_{t-1} = (10.0, 2.0)\text{ m}$ and an MLP offset output $\Delta p_t = (1.0, -0.5)\text{ m}$, the updated waypoint is:

$$p_t = p_{t-1} + \Delta p_t = (10.0 + 1.0,\; 2.0 - 0.5)\text{ m} = (11.0, 1.5)\text{ m}$$

## Practice Questions

**Q1.** Explain SurroundOcc's 3D deformable spatial cross-attention update and define each symbol in the formula.

> **Answer:** A voxel query $q_p$ at 3D location $p = (x, y, z)$ generates offset 3D reference points $p + \Delta p_{mk}$, projects them into 2D camera views via $\pi$, and samples multi-scale image features: $\mathrm{3D\text{-}DefAttn}(q_p, p, x) = \sum_{m=1}^{M} W_m \sum_{k=1}^{K} A_{mk}\, W'\, x(\pi(p + \Delta p_{mk}))$. Here $M$ is the number of attention heads, $K$ is the number of sampled points per head, $A_{mk}$ is the predicted attention weight, $W_m$ and $W'$ are learnable projections, and $\Delta p_{mk} \in \mathbb{R}^3$ is the learned 3D spatial offset. Sampling only $M \times K$ sparse points per view avoids the cost of global 3D attention.

**Q2.** Describe SurroundOcc's coarse-to-fine decoder and explain why generating most voxels by deconvolution is efficient.

> **Answer:** The decoder starts at $H \times W \times Z$ and applies three 3D deconvolution stages to reach $2H \times 2W \times 2Z$, $4H \times 4W \times 4Z$, and $8H \times 8W \times 8Z$, fusing aggregated 2D-to-3D features at each resolution to preserve fine geometry. Doubling all three axes at each stage multiplies the voxel count many times over the coarse base volume. Most final voxels are produced by efficient 3D deconvolutions rather than heavy full-resolution attention.

**Q3.** Summarize OccNet's two stages and list the four downstream tasks powered by the occupancy descriptor.

> **Answer:** Stage I (reconstruction) extracts multi-view image features $F_t$, builds temporal BEV features from $Q_t$ and $B_{t-1}$, and runs a cascade voxel decoder fusing current and historical voxels with 3D deformable attention to produce the occupancy descriptor $V_t$. Stage II (exploitation) feeds that shared descriptor into four tasks: 3D semantic scene completion, 3D object detection, BEV segmentation, and motion planning.

**Q4.** In OccNet's trajectory cost with $\lambda_{\text{col}}$ much larger than $\lambda_{\text{dyn}}$, why can a candidate that enters an occupied cell lose to a free-space candidate with larger accelerations?

> **Answer:** The cost sums a collision penalty and a smoothness penalty over the waypoints. Because the collision weight is much larger, entering even one occupied BEV cell adds a penalty that a modest increase in acceleration cannot match. The $\arg\min$ rule therefore selects the collision-free candidate.

**Q5.** What does the GRU refinement stage add after candidate selection in OccNet, and why does it incorporate front-view features $F_{\text{front}}$?

> **Answer:** The $\arg\min$ step selects a coarse, rigid trajectory from a discrete candidate set. The GRU refines the path autoregressively via $p_t = p_{t-1} + \Delta p_t$, using its hidden state to preserve motion continuity and adapt smoothly to surrounding traffic. Front-view features $F_{\text{front}}$ supply vertical and fine visual cues, such as a changing traffic light or a partially occluded pedestrian, that top-down BEV compression may miss.

---

# BEV Representation: Explicit Lifting vs Query Sampling

> **Final exam weight:** Module 5, Multi-Camera 3D Perception and 3D Occupancy Networks: **15% of the exam** (post-midterm), the instructor's figure. Topic: Multi-camera BEV paradigms, about **7.5% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

## Overview

Multi-camera bird's-eye-view (BEV) perception builds a top-down metric representation of the scene through two contrasting geometric paradigms. **Explicit lifting** (such as Lift-Splat-Shoot, BEVDet, and BEVDepth) works **bottom-up**: every 2D image pixel predicts a discrete depth probability distribution and pushes its features out along camera rays into 3D frustum points before splatting into BEV cells. **Query sampling** (exemplified by **BEVFormer**) works **top-down**: a predefined metric grid of learnable BEV queries projects vertical 3D pillar reference points into the surround cameras and pulls visual evidence via sparse deformable cross-attention.

This guide contrasts explicit lifting and query sampling, details BEVFormer's spatial cross-attention and ego-motion-warped temporal self-attention, examines why moving objects retain residual alignment errors under ego-motion warping, and connects 2D BEV queries to 3D volumetric occupancy networks under embedded memory constraints.

## Key Concepts

- **Bottom-up explicit lifting (LSS family).** Predicts a discrete depth distribution per 2D image pixel and lifts every pixel's context feature into 3D space before pooling into BEV cells. Its main cost is computing and storing dense per-pixel depth probabilities, and its primary failure mode is depth estimation and discretization error propagating directly into misplaced BEV features.
- **Top-down query sampling (BEVFormer).** Reverses the direction of view transformation by starting from a predefined metric grid of learnable BEV queries (for example, $0.5\text{ m} \times 0.5\text{ m}$ ground cells). Each query represents a specific $(x, y)$ ground cell and reaches into the multi-camera feature pyramid via projected 3D reference points. This avoids predicting explicit dense per-pixel depth distributions while still relying on camera calibration geometry.
- **Spatial cross-attention with vertical pillars and hit views.** Above each BEV cell $(x, y)$, BEVFormer defines $M$ 3D reference points along a vertical pillar (for example, at heights $z \in \{0\text{ m}, 1\text{ m}, 2\text{ m}\}$). Each pillar point $\mathbf{p}_{i,c,m}$ is projected into camera $c$ using camera intrinsics and extrinsics. To keep cross-attention sparse and bounded, a BEV query only attends to **hit views** $\mathcal{V}_{\text{hit}}$, defined as the subset of cameras where its projected points land inside image boundaries:

$$\operatorname{SCA}(\mathbf{q}_i, \mathbf{F}) = \frac{1}{\lvert \mathcal{V}_{\text{hit}} \rvert} \sum_{c \in \mathcal{V}_{\text{hit}}} \sum_{m=1}^{M} \operatorname{DeformAttn}\!\left(\mathbf{q}_i,\; \mathbf{p}_{i,c,m},\; \mathbf{F}_c\right)$$

  Learned deformable attention weights determine which pillar heights and camera viewpoints contribute most strongly to each ground cell.
- **Temporal self-attention and ego-motion warping.** Before each BEV query reads the current camera images, temporal self-attention aligns the previous BEV feature map $\mathbf{B}_{t-1}$ to the current ego coordinate frame by warping with the inverse ego-motion transformation $\mathbf{T}_{t \leftarrow t-1}^{-1}$:

$$\tilde{\mathbf{B}}_{t-1}(\mathbf{x}) = \mathbf{B}_{t-1}\!\left(\mathbf{T}_{t \leftarrow t-1}^{-1} \mathbf{x}\right)$$

  Current BEV queries attend to $\tilde{\mathbf{B}}_{t-1}$ to fuse historical context across frames.
- **Static alignment versus moving-object misalignment.** Ego-motion warping aligns static structures (road markings, buildings, parked vehicles) accurately across timestamps, allowing evidence to accumulate and helping resolve temporary occlusions. Moving vehicles, however, translate independently during the frame interval and remain misaligned in the warped BEV map; resolving dynamic motion requires object-centric memory, tracking, or learned motion compensation. Extending temporal context over longer windows can improve recall on static or occluded objects, but also amplifies calibration drift, odometry errors, and timestamp skew.
- **BEVFormer benchmark performance and downstream heads.** On the nuScenes test benchmark, BEVFormer achieves $56.9\%$ NDS compared with $47.9\%$ NDS for DETR3D (a $9.0$-point gain), demonstrating the value of structured spatiotemporal BEV features. Because BEVFormer produces a dense metric BEV feature map, downstream pipelines can attach either a DETR-style object-query head (Hungarian matching, NMS-free) or a dense heatmap head (Gaussian center heatmap with focal, $L_1$, and direction losses requiring NMS), depending on task requirements.
- **Volumetric 3D occupancy networks.** Extending 2D ground-plane queries into 3D space produces vision-only volumetric occupancy networks (such as Tesla's occupancy architecture). Using $8$ surround cameras processed by RegNet backbones and BiFPN multi-scale fusion, 3D spatial queries attend to 2D multi-view image features to build a coarse 3D feature volume $[C, X, Y, Z]$. Ego-motion compensation stacks historical volumes at $t-1, t-2, \dots$ into a 4D spatiotemporal volume $[C, T, X, Y, Z]$, which is upsampled into a high-resolution occupancy grid (such as $[C, 16X, 16Y, 16Z]$) rather than computing a full-resolution dense voxel grid (e.g., $1000^3$ voxels) directly inside embedded VRAM.

### ELI5

Explicit lifting (LSS) asks every camera pixel how far away it is and throws that pixel out onto the top-down map. Query sampling (BEVFormer) lays down a top-down checkerboard first and lets each square peek up at a few heights in the cameras that can see it. Explicit lifting is fast per pixel but fragile when depth guesses are wrong; query sampling avoids explicit per-pixel depth histograms by letting learned attention pick the right heights, though both methods still depend on accurate camera calibration.

## Worked Examples

**Example 1: BEV query count and fp32 memory footprint.** Consider a $100\text{ m} \times 100\text{ m}$ BEV area at $0.5\text{ m}$ cell resolution with $C = 256$ channels:
- Grid cells per side: $100 / 0.5 = 200$.
- Total BEV queries: $200 \times 200 = 40{,}000$.
- Values in the BEV feature tensor: $40{,}000 \times 256 = 10{,}240{,}000$.
- Storage in fp32 ($4$ bytes per value): $10{,}240{,}000 \times 4 = 40{,}960{,}000\text{ bytes} \approx 41.0\text{ MB}$ per BEV map.

**Example 2: Projecting three vertical pillar points into a hit view.** Take camera intrinsics $f_x = f_y = 1000$, $c_x = 800$, $c_y = 450$, image size $1600 \times 900$, and a BEV cell pillar at depth $Z = 10\text{ m}$ and lateral offset $X = 2.0\text{ m}$ (camera coordinates with $Y$ pointing downward). Evaluate three vertical pillar heights $Y \in \{1.0, 0.0, -1.0\}\text{ m}$:
- $Y = 1.0\text{ m}$: $u = 1000(2.0)/10 + 800 = 1000$, $v = 1000(1.0)/10 + 450 = 550$.
- $Y = 0.0\text{ m}$: $u = 1000$, $v = 450$.
- $Y = -1.0\text{ m}$: $u = 1000$, $v = 350$.

All three projections lie inside the $1600 \times 900$ image, so this camera is a **hit view** for the cell. If learned attention weights are $[0.5, 0.3, 0.2]$ and sampled scalar feature values are $[1.0, 2.0, 4.0]$, the aggregated value from this camera is:

$$0.5(1.0) + 0.3(2.0) + 0.2(4.0) = 0.5 + 0.6 + 0.8 = 1.9$$

**Example 3: Ego-motion temporal warp on a static point versus a moving vehicle.** Assume pure forward translation where the ego vehicle moves $+2.0\text{ m}$ forward between $t-1$ and $t$:
- **Static landmark:** Located $10.0\text{ m}$ ahead of the ego at $t-1$. Warping by ego motion places it at $10.0 - 2.0 = 8.0\text{ m}$, matching its true ego-frame distance at $t$ ($0.0\text{ m}$ residual error).
- **Moving vehicle:** Located $12.0\text{ m}$ ahead at $t-1$, and moves $+1.0\text{ m}$ forward in the global frame during the interval. Its true ego-frame distance at $t$ is $12.0 + 1.0 - 2.0 = 11.0\text{ m}$. Ego-motion warping places its stored feature at $12.0 - 2.0 = 10.0\text{ m}$, leaving a $1.0\text{ m}$ residual alignment error equal to the vehicle's own displacement.

**Example 4: Memory scaling of a dense 3D occupancy voxel grid.** Consider a full-resolution $1000 \times 1000 \times 1000 = 10^9$ voxel grid stored in fp16 ($2$ bytes per value):
- With $1$ channel: $10^9 \times 2 = 2 \times 10^9\text{ bytes} \approx 2\text{ GB}$.
- With $32$ channels: $32 \times 2\text{ GB} = 64\text{ GB}$.

Because $64\text{ GB}$ far exceeds on-chip embedded VRAM budgets, occupancy networks process coarse 4D feature volumes and upsample selectively into high-resolution outputs.

## Practice Questions

**Q1.** Contrast explicit lifting (LSS) and query sampling (BEVFormer) in terms of information-flow direction and how depth enters each view transformation.

> **Answer:** Explicit lifting (LSS) works bottom-up: each 2D image pixel predicts a discrete depth probability distribution and projects weighted features into 3D frustum space, so depth enters explicitly through per-pixel depth bins. Query sampling (BEVFormer) works top-down: each metric BEV grid cell holds a learnable query that projects $M$ fixed vertical pillar points into hit cameras and aggregates image features with learned deformable attention weights. Depth enters implicitly through the sampled 3D pillar heights and learned attention weights rather than a per-pixel depth histogram, though both paradigms rely on accurate camera calibration.

**Q2.** Using $f_x = f_y = 1000$, $c_x = 800$, $c_y = 450$, $Z = 10\text{ m}$, and $X = 2.0\text{ m}$, compute the projected pixel coordinates $(u, v)$ for pillar heights $Y \in \{1.0, 0.0, -1.0\}\text{ m}$, and explain why hit-view filtering keeps spatial cross-attention tractable.

> **Answer:** All three pillar points share $u = 1000(2.0)/10 + 800 = 1000$, while $v$ takes values $550$, $450$, and $350$ for $Y = 1.0, 0.0, -1.0\text{ m}$, respectively. Because all three land inside a $1600 \times 900$ image, this camera qualifies as a hit view. Filtering out non-hit cameras prevents each BEV query from attending to irrelevant back or side cameras where its 3D pillar is invisible, reducing cross-attention compute across a surround-camera rig.

**Q3.** A vehicle sits $12.0\text{ m}$ ahead of the ego car at $t-1$. Between $t-1$ and $t$, the ego car moves $2.0\text{ m}$ forward and the target vehicle moves $1.0\text{ m}$ forward in the global frame. Compute the ego-warped position, true ego-frame position, and residual error, and explain why simply adding more past frames does not eliminate this error.

> **Answer:** Ego-motion warping places the stored feature at $12.0 - 2.0 = 10.0\text{ m}$, whereas the target vehicle's true ego-frame distance at time $t$ is $12.0 + 1.0 - 2.0 = 11.0\text{ m}$, leaving a $1.0\text{ m}$ residual error equal to the vehicle's own displacement. Adding more past frames applies the same static ego-motion warp across even longer intervals, so the moving car's displacement accumulates further while calibration and timestamp errors are amplified. Addressing dynamic motion requires object-centric memory, tracking, or learned motion compensation.

**Q4.** How can BEVFormer's dense metric BEV feature map support either a set-based NMS-free detector head or a dense heatmap detector head, and what changes between those two choices?

> **Answer:** Because BEVFormer outputs a dense $H_{\text{bev}} \times W_{\text{bev}} \times C$ BEV feature map, downstream detection heads are decoupled from the BEV encoder. Attaching a DETR-style object-query decoder supervises sparse queries via one-to-one Hungarian matching and emits detections without NMS. Attaching a dense CenterPoint-style head predicts per-cell Gaussian heatmaps and box offsets trained with focal, $L_1$, and direction losses, requiring top-$K$ decoding and 3D NMS to filter duplicate cell activations.

**Q5.** Calculate the fp16 memory footprint of a $1000 \times 1000 \times 1000$ dense 3D occupancy grid with $1$ channel versus $32$ channels, and explain the architectural strategy volumetric occupancy networks use to fit on embedded vehicle hardware.

> **Answer:** A $1000^3 = 10^9$ voxel grid in fp16 ($2$ bytes/value) takes $2\text{ GB}$ for $1$ channel and $64\text{ GB}$ for $32$ channels. Because multi-channel full-resolution 3D volumes exceed embedded automotive memory and latency budgets, occupancy networks perform 3D spatial query attention and temporal ego-motion fusion on a compact coarse 4D feature volume $[C, T, X, Y, Z]$ and upsample only at the output stage (or evaluate continuous 3D coordinates on demand).

---

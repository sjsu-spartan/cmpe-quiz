# LSS, BEVDet, and BEVDepth: Explicit Depth Lifting

> **Final exam weight:** Module 5, Multi-Camera 3D Perception and 3D Occupancy Networks: **15% of the exam** (post-midterm), the instructor's figure. Topic: Multi-camera BEV paradigms, about **7.5% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

## Overview

Explicit depth lifting transforms multi-camera 2D image features into a unified bird's-eye-view (BEV) feature map by predicting a discrete depth distribution for every pixel. Three architectures define this lineage. **Lift-Splat-Shoot (LSS)** introduces the view transform itself: lifting per-pixel context features along camera rays via an outer product with predicted depth probabilities, then splatting frustum points into a BEV grid. **BEVDet** packages the LSS view transform into a practical 3D object detector by adding a BEV encoder, a CenterPoint-style detection head, and optimized BEV pooling. **BEVDepth** addresses the primary bottleneck of implicit depth learning by adding explicit depth supervision from projected LiDAR points during training and a camera-aware DepthNet conditioned on camera intrinsics and extrinsics.

This guide covers the progression across LSS, BEVDet, and BEVDepth, how frustum quantization and grid resolution govern memory cost, how explicit depth supervision regularizes the view transform, and how to evaluate depth-lifting improvements cleanly without backbone confounders.

## Key Concepts

- **Method lineage (LSS $\to$ BEVDet $\to$ BEVDepth).**
  - **LSS:** The core bottom-up view transform. For each pixel, an image backbone predicts a context vector $\mathbf{c} \in \mathbb{R}^C$ and a categorical depth distribution $\boldsymbol{\alpha} = \operatorname{softmax}(\mathbf{z}) \in \mathbb{R}^D$ over $D$ discrete depth bins. The outer product $\alpha_k \mathbf{c}$ places weighted features along the camera ray (lift), and frustum points falling into the same BEV cell are sum-pooled (splat).
  - **BEVDet:** Turns LSS into an end-to-end 3D detector by adding a BEV encoder, a CenterPoint-style CenterHead, and a fast deployment-oriented BEV pooling kernel. In BEVDet, the depth network receives only implicit supervision backpropagated through the 3D detection loss.
  - **BEVDet4D:** Extends BEVDet to temporal reasoning by aligning the previous frame's BEV feature map via ego-motion and concatenating it with the current BEV map, sharply reducing velocity error (mAVE).
  - **BEVDepth:** Retains the BEVDet detector architecture and adds explicit LiDAR-projected depth supervision during training plus a camera-aware DepthNet. LiDAR is used solely for training supervision and is not required at inference.
- **BEV grid quantization.** Each lifted 3D frustum point $(x, y, z)$ is mapped to discrete BEV cell indices by floor quantization:

$$i = \left\lfloor \frac{x - x_{\min}}{\Delta x} \right\rfloor, \qquad j = \left\lfloor \frac{y - y_{\min}}{\Delta y} \right\rfloor$$

  Every frustum point inside a cell receives the same $(i, j)$ index. Consequently, a small depth error near a cell edge shifts a point across the boundary into a neighboring cell.
- **Pooling as a modeling choice.** Multiple frustum points from different cameras, heights, or depth bins land in the same BEV cell. Common aggregation choices are **sum**, **mean**, **max**, and **learned aggregation**. Each makes a different assumption about how overlapping ray features combine (sum pooling preserves total feature energy and density, whereas mean pooling normalizes for hit count).
- **Grid resolution memory scaling.** Halving the cell width $\Delta$ along both horizontal axes of a 2D BEV grid multiplies the number of cells by $2^2 = 4$ (quadratic growth, $O(1/\Delta^2)$). Halving the resolution along all three axes of a 3D voxel grid multiplies the voxel count by $2^3 = 8$ (cubic growth, $O(1/\Delta^3)$). Feature channel count $C$ multiplies these spatial counts directly.
- **BEVDepth training objective.** BEVDepth adds an explicit depth loss to the standard detection loss:

$$\mathcal{L} = \mathcal{L}_{\text{det}} + \lambda_{\text{depth}} \mathcal{L}_{\text{depth}}$$

  Here $\mathcal{L}_{\text{det}}$ is the downstream 3D detection loss, $\mathcal{L}_{\text{depth}}$ compares the predicted per-pixel depth distribution against ground-truth depth bins obtained by projecting sparse LiDAR points into each camera image, and $\lambda_{\text{depth}}$ balances the two terms. Explicit depth loss regularizes the view transformation while 3D detection remains the primary objective.
- **Camera-aware DepthNet.** BEVDepth feeds camera intrinsic parameters (focal length, principal point) and extrinsic parameters (camera-to-ego pose) into the depth prediction network. Conditioning on lens geometry allows the network to account for differing focal lengths and mounting positions across cameras instead of assuming identical imaging geometry.
- **Depth is not velocity.** Even with exact single-frame depth, a single timestamp provides zero information about whether an object is moving or stationary. Better depth estimation cannot replace temporal fusion; recovering object velocity requires multi-frame cues such as BEVDet4D's motion-aligned BEV concatenation.
- **Controlled attribution and the depth-loss pitfall.** Comparing models with different backbones (such as Swin-B, ConvNeXt-B, and V2-99), different test-time augmentations (TTA), or different temporal windows confounds depth supervision with backbone capacity. In addition, a lower auxiliary depth loss $\mathcal{L}_{\text{depth}}$ only proves that the depth branch fits its projected LiDAR targets; it does not guarantee improved 3D detection mAP (for example, a camera branch in a poorly calibrated or LiDAR-dominated fusion pipeline can see $\mathcal{L}_{\text{depth}}$ drop by over $50\%$ while camera-only mAP stays near zero).

### ELI5

Each camera pixel carries both what it sees (context) and a set of distance guesses with probabilities. LSS places copies of that pixel's feature at every candidate distance along its ray, scaled by each probability, and sums everything that lands in each top-down map square. BEVDet attaches a fast map encoder and box head to turn that grid into 3D detections. BEVDepth adds a teacher during training (projected LiDAR points) and tells the depth network about each camera's lens so the distance guesses become sharper before the boxes are predicted.

## Worked Examples

**Example 1: Expected depth versus argmax bin.** Consider four depth bins at $[4, 8, 12, 16]\text{ m}$ with raw logits $\mathbf{z} = [2.0, 1.0, 0.1, -1.0]$. Applying softmax gives:

- Exponentials: $e^{2.0} = 7.3891$, $e^{1.0} = 2.7183$, $e^{0.1} = 1.1052$, $e^{-1.0} = 0.3679$, summing to $11.5804$.
- Probabilities: $\alpha_1 = 0.6381$, $\alpha_2 = 0.2347$, $\alpha_3 = 0.0954$, $\alpha_4 = 0.0318$ (sum $= 1.0000$).

The expected depth is:

$$\hat{d} = 0.6381(4) + 0.2347(8) + 0.0954(12) + 0.0318(16) = 6.08\text{ m}$$

The single most likely (argmax) bin is $4\text{ m}$, which differs from the expected depth by $2.08\text{ m}$. Keeping the full soft distribution preserves probability mass at $8\text{ m}$ and beyond instead of discarding uncertainty prematurely.

**Example 2: Outer-product lifting of one pixel.** Take a pixel with a two-channel context vector $\mathbf{c} = [1.5, -0.5]$ and the probabilities from Example 1. Each depth bin receives $\alpha_k \mathbf{c}$:

| Depth Bin (m) | Probability $\alpha_k$ | Frustum Feature $\alpha_k \mathbf{c}$ |
| :--- | :--- | :--- |
| $4$ | $0.6381$ | $[0.957, -0.319]$ |
| $8$ | $0.2347$ | $[0.352, -0.117]$ |
| $12$ | $0.0954$ | $[0.143, -0.048]$ |
| $16$ | $0.0318$ | $[0.048, -0.016]$ |

Summing across all four bins yields $[1.500, -0.500] = \mathbf{c}$ because $\sum_k \alpha_k = 1$. The lift operation spreads a pixel's feature along its ray without creating or destroying total feature magnitude; information loss occurs downstream during spatial quantization and pooling.

**Example 3: BEV cell indexing across a boundary.** Let $x_{\min} = -50\text{ m}$ and $\Delta x = 0.5\text{ m}$.
- For $x = 12.30\text{ m}$: $i = \lfloor (12.30 - (-50)) / 0.5 \rfloor = \lfloor 124.6 \rfloor = 124$.
- For $x = 12.60\text{ m}$: $i = \lfloor (12.60 - (-50)) / 0.5 \rfloor = \lfloor 125.2 \rfloor = 125$.

Cell $124$ spans $x \in [12.0, 12.5)\text{ m}$. A $0.30\text{ m}$ shift moves the frustum point from cell $124$ into cell $125$.

**Example 4: Quadratic BEV scaling versus cubic voxel scaling.** Consider a $100\text{ m} \times 100\text{ m}$ horizontal area:
- 2D BEV grid at $\Delta = 0.5\text{ m}$: $200 \times 200 = 40{,}000$ cells.
- 2D BEV grid at $\Delta = 0.25\text{ m}$: $400 \times 400 = 160{,}000$ cells ($4\times$ increase).
- 3D voxel grid with $8\text{ m}$ height at $\Delta = 0.5\text{ m}$ ($16$ vertical layers): $200 \times 200 \times 16 = 640{,}000$ voxels.
- 3D voxel grid at $\Delta = 0.25\text{ m}$ ($32$ vertical layers): $400 \times 400 \times 32 = 5{,}120{,}000$ voxels ($8\times$ increase).

**Example 5: BEVDepth total loss weighting.** Suppose $\mathcal{L}_{\text{det}} = 1.20$, $\lambda_{\text{depth}} = 3.0$, and $\mathcal{L}_{\text{depth}} = 0.50$. The total loss is:

$$\mathcal{L} = 1.20 + 3.0(0.50) = 2.70$$

If $\mathcal{L}_{\text{depth}}$ drops to $0.25$ while $\mathcal{L}_{\text{det}}$ remains $1.20$, the total loss drops to $1.20 + 3.0(0.25) = 1.95$ (a decrease of $0.75$). Similarly, if $\mathcal{L}_{\text{depth}}$ falls from $4.3$ to $1.8$, the relative depth-loss reduction is $(4.3 - 1.8) / 4.3 = 58.1\%$, yet downstream detection quality still depends on whether $\mathcal{L}_{\text{det}}$ and mAP improve.

**Example 6: Throughput-to-latency conversion and confounded benchmark comparisons.**
- A fast BEV detector (Fast-BEV with ResNet-50) running at $52.6\text{ FPS}$ has a per-frame time of $1000 / 52.6 = 19.0\text{ ms}$.
- Comparing published nuScenes test rows such as BEVDet4D (Swin-B with TTA: $45.1$ mAP / $56.9$ NDS), BEVDepth (ConvNeXt-B: $52.0$ mAP / $60.9$ NDS), BEVStereo (V2-99: $52.5$ mAP / $61.0$ NDS), and SOLOFusion (ConvNeXt-B: $54.0$ mAP / $61.9$ NDS) shows a $6.9$-point mAP gap between BEVDepth and BEVDet4D. Because those rows use different backbones and TTA settings, that gap cannot be credited to depth supervision alone; only controlled ablations with a shared backbone isolate the depth-loss effect.

## Practice Questions

**Q1.** Contrast how BEVDet and BEVDepth supervise the per-pixel depth distribution, and explain why BEVDepth does not require LiDAR at inference time.

> **Answer:** BEVDet supervises depth only implicitly through gradients backpropagated from the downstream 3D detection loss, which provides a noisy and indirect depth signal. BEVDepth adds an explicit depth loss $\mathcal{L}_{\text{depth}}$ computed against ground-truth depth bins generated by projecting sparse LiDAR points into each camera image. Because projected LiDAR is used strictly to compute the training loss target and is never fed as a model input, the trained DepthNet predicts depth distributions from RGB images and camera calibration parameters alone at test time.

**Q2.** Using the four-bin distribution in Worked Example 1 (bins at $4, 8, 12, 16\text{ m}$ with probabilities $0.6381, 0.2347, 0.0954, 0.0318$), compute the expected depth and explain why LSS keeps the full distribution instead of taking the argmax bin.

> **Answer:** The expected depth is $0.6381(4) + 0.2347(8) + 0.0954(12) + 0.0318(16) = 6.08\text{ m}$, which is $2.08\text{ m}$ farther than the argmax bin at $4\text{ m}$. Keeping the full soft distribution preserves probability mass across plausible depths when monocular cues are ambiguous and keeps the lifting step differentiable with respect to depth logits during backpropagation.

**Q3.** A BEV perception model halves its grid cell size from $0.5\text{ m}$ to $0.25\text{ m}$ over a $100\text{ m} \times 100\text{ m}$ area. Compute the cell count before and after, and state how the scaling changes if the model uses a 3D voxel grid instead of a 2D BEV grid.

> **Answer:** At $0.5\text{ m}$, the 2D BEV grid has $200 \times 200 = 40{,}000$ cells. At $0.25\text{ m}$, it has $400 \times 400 = 160{,}000$ cells, a $4\times$ (quadratic) increase that multiplies BEV feature memory by $4\times$ at fixed channel width. For a 3D voxel grid where vertical resolution is also halved, the voxel count grows by $2^3 = 8\times$ (cubic scaling).

**Q4.** To verify that BEVDepth's explicit depth loss genuinely improves detection accuracy on a new dataset, what ablation must be run and which variables must stay fixed?

> **Answer:** Run an ablation setting $\lambda_{\text{depth}} = 0$ (implicit depth supervision only) against $\lambda_{\text{depth}} > 0$ (explicit LiDAR-projected depth supervision). Both runs must hold the image backbone, camera-aware DepthNet inputs, temporal window, training schedule, data augmentations, train/val splits, and random seeds constant, reporting multi-seed mean and standard deviation for mAP and NDS.

**Q5.** Comparing published nuScenes test results, BEVDepth (ConvNeXt-B: $52.0$ mAP / $60.9$ NDS) beats BEVDet4D (Swin-B with TTA: $45.1$ mAP / $56.9$ NDS) by $6.9$ mAP points. Explain why attributing all $6.9$ points to explicit depth supervision is invalid.

> **Answer:** The two configurations differ in image backbone (ConvNeXt-B vs. Swin-B), test-time augmentation, and potentially training schedule and temporal fusion settings. Without controlling for backbone capacity, training recipe, and multi-seed variance, the $6.9$-point difference conflates architectural and training differences with the depth-supervision contribution.

---

# Depth Foundation Models: Losses, Data, and Metric Depth

> **Final exam weight:** Module 4, Monocular, Self-Supervised and Foundation Depth Estimation: **15% of the exam** (post-midterm), the instructor's figure. Topic: Visual foundation models for depth, about **5.0% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

## Overview

A depth foundation model learns general-purpose scene geometry across diverse cameras, environments, and supervision sources, and is then reused or adapted for downstream perception tasks. Modern depth foundation recipes (from MiDaS through Depth Anything V2 and metric depth models) rest on three core pillars:

- **Scale-shift-invariant loss:** Aligns each prediction to ground truth by an optimal scale and shift before computing error, letting heterogeneous datasets with conflicting depth units train together.
- **Large-scale teacher-student pseudo-labeling:** Pairs a self-supervised visual backbone (such as DINOv2) and dense decoder (such as Dense Prediction Transformer (DPT)) with millions of pseudo-labeled unlabelled real images and strong student augmentations.
- **Metric scale recovery and rigorous evaluation:** Recovers absolute meters via camera intrinsics, sparse light detection and ranging (LiDAR) fitting, or multi-view geometry, and evaluates models on held-out LiDAR points broken down by depth range rather than relying on one global error average.

## Key Concepts

- **Scale-shift-invariant loss:** Aggregates errors across datasets $k$ as:

$$L = \sum_k \lambda_k L_k(\hat{D}, D_k)$$

  where each term $L_k$ first aligns the predicted map $\hat{D}$ to dataset ground truth $D_k$ by solving for an optimal scale $s$ and shift $t$ ($s \hat{D} + t $). This trains the network to capture relative geometry (shape and depth ordering) across mixed stereo, Structure-from-Motion (SfM), LiDAR, and synthetic datasets whose units disagree. Its primary tradeoff is that the resulting model is **not a calibrated metric sensor by itself**.
- **DINOv2 self-supervised visual features:** Trains a student and an exponential moving average (EMA) teacher (updated from student weights without backpropagation into the teacher) using global and local image crops with cross-entropy matching over softmax outputs. **Centering** and **sharpening** (for example, student temperature $\tau_s = 0.1$ and lower teacher temperature $\tau_t = 0.04 $) prevent constant-output representation collapse. Depth foundation pipelines commonly use DINOv2 as a frozen or pretrained visual encoder.
- **Teacher-student pseudo-labeling pipeline:** A teacher built from DINOv2 + DPT trains on a labeled mix of $1.5\text{M}$ images and generates pseudo-labels for $62\text{M}$ unlabelled real images (about $41.3\times$ the labeled set). A student learns from those pseudo-labels under strong input perturbations (color jitter, blur, and CutMix) to improve generalization, followed by optional metric fine-tuning with camera intrinsics or a canonical camera model.
- **Depth Anything V2 recipe:** Trains a large teacher on roughly $595\text{K}$ clean, dense synthetic depth labels, pseudo-labels $62\text{M}+$ real unlabelled images, and distills into Small, Base, and Large student models with a DPT-style dense head. Its outdoor metric variant (DA-V2-Metric-Outdoor) uses synthetic outdoor supervision (Virtual KITTI 2) with a $0$ to $80\text{ m}$ output range, though standalone outdoor metric checkpoints still face synthetic-to-real mismatch, camera intrinsic shifts, long-range scale drift, and temporal jitter.
- **Sources of metric scale:** Turning relative depth into meters requires an external scale signal from one of three sources: camera intrinsics (focal length), sparse LiDAR points, or multi-view geometry.
- **Focal-length scaling and cross-camera failure:** Under focal-length-scaled conventions such as $\text{metric} = f \cdot \text{output} / 300$ (used in DA3-style scaling), focal length directly governs metric depth. Because KITTI has focal length $f \approx 721\text{ px}$ whereas nuScenes has $f \approx 1266\text{ px}$ (a $1.76\times$ difference), a model without focal-length input (such as DA-V2-Metric) suffers severe scale error when transferred across cameras: on nuScenes, raw absolute relative error (AbsRel) reaches $0.555$, while median-scaling on a half-split of LiDAR drops AbsRel to $0.185$. Fixes include intrinsics-aware models (such as DA3-Metric, UniDepth, or Metric3D v2) or fitting scale on a held-out LiDAR split.
- **Evaluation protocol and range-bin diagnostics:** Rigorous driving benchmarks evaluate on held-out LiDAR returns (such as KITTI with Garg crop or nuScenes), report both aligned and raw metric numbers, treat "metric" as a checkpoint-and-camera property, and report error per range bin. For example, on nuScenes, raw vs. LiDAR-aligned AbsRel degrades sharply with distance: $0.140$ raw / $0.030$ aligned at $0$ to $10\text{ m}$, $0.423$ raw / $0.294$ aligned at $35$ to $60\text{ m}$, and $0.412$ raw / $0.270$ aligned beyond $60\text{ m}$.
- **Depth completion vs. monocular reasoning:** Conditioning on sparse LiDAR rings lowers AbsRel sharply (for example, $0.069$ with $32$ LiDAR rings and $0.099$ with $8$ rings), reflecting a LiDAR geometric side channel rather than improved pure monocular inference.
- **Core depth error metrics:**
  - **AbsRel:** Mean absolute relative error:

$$\text{AbsRel} = \frac{1}{N} \sum_{i=1}^{N} \frac{\lvert \hat{D}_i - D_i \rvert}{D_i}$$

  - **Threshold accuracy ($\delta_1 $):** Fraction of pixels whose predicted-to-true depth ratio stays within $1.25$:

$$\delta_1 = \frac{1}{N} \sum_{i=1}^{N} \mathbb{I}\!\left(\max\!\left(\frac{\hat{D}_i}{D_i}, \frac{D_i}{\hat{D}_i}\right) < 1.25\right)$$

  - **Scale-invariant logarithmic error (SILog) and Boundary F1:** SILog measures scale-invariant logarithmic error across valid pixels, while Boundary F1 measures depth sharpness around object edges. Depth metrics serve as necessary diagnostics rather than the final autonomous driving objective.

### ELI5: Learning Scene Shape Without a Ruler

A depth foundation model learns the 3D shape of scenes from tens of millions of photos taken by completely different cameras with incompatible rulers. The scale-shift-invariant loss lets the model learn "closer vs. farther" from every dataset by ignoring the ruler. Afterward, the camera's focal length (or a few LiDAR hits) supplies the ruler needed to turn relative shape back into real meters.

## Worked Examples

### 1. Least-Squares Scale-Shift Alignment and Affine Invariance

Given a predicted depth vector $\mathbf{d} = [1, 2, 3]$ and ground truth $\mathbf{g} = [2, 5, 6]$, we solve for optimal scale $s$ and shift $t$ minimizing $\sum_i (s d_i + t - g_i)^2$:

- Means: $\bar{d} = 2$ and $\bar{g} = 13 / 3 \approx 4.3333$.
- Centered covariance sum: $(1 - 2)(2 - 4.3333) + (2 - 2)(5 - 4.3333) + (3 - 2)(6 - 4.3333) = 2.3333 + 0 + 1.6667 = 4.0$.
- Centered variance sum: $(1 - 2)^2 + (2 - 2)^2 + (3 - 2)^2 = 1 + 0 + 1 = 2.0$.
- Optimal parameters: $s = 4.0 / 2.0 = 2.0$ and $t = 4.3333 - 2.0(2) = 0.3333$.
- Aligned prediction: $2\mathbf{d} + 0.3333 = [2.3333, 4.3333, 6.3333]$, with residuals $[0.3333, -0.6667, 0.3333]$ and sum of squared errors $0.1111 + 0.4444 + 0.1111 = 0.6667$ (compared to $19.0$ without alignment).
- **Affine invariance check:** Apply an arbitrary positive affine transformation $\mathbf{d}' = 5\mathbf{d} - 3 = [2, 7, 12]$. The optimal fit adjusts to $s' = 2.0 / 5 = 0.4$ and $t' = 0.3333 + 0.4(3) = 1.5333$, recovering the exact same aligned vector $s'\mathbf{d}' + t' = [2.3333, 4.3333, 6.3333]$ and identical loss value.

### 2. Computing AbsRel and Threshold Accuracy (delta-1)

Suppose predicted depths are $\hat{\mathbf{D}} = [9, 21]\text{ m}$ and ground-truth depths are $\mathbf{D} = [10, 20]\text{ m}$.

- **AbsRel:**

$$\text{AbsRel} = \frac{1}{2}\left(\frac{\lvert 9 - 10 \rvert}{10} + \frac{\lvert 21 - 20 \rvert}{20}\right) = \frac{0.10 + 0.05}{2} = 0.075$$

- **Threshold accuracy ($\delta_1 $):**
  - Pixel 1: $\max(9/10, 10/9) \approx 1.111 < 1.25$ (pass).
  - Pixel 2: $\max(21/20, 20/21) = 1.050 < 1.25$ (pass).
  - Therefore $\delta_1 = 2 / 2 = 1.0$.

### 3. Pseudo-Label Scaling, Focal-Length Ratio, and Voxel Impact

- **Pseudo-label ratio:** $62\text{M} / 1.5\text{M} \approx 41.3\times$ more pseudo-labeled unlabelled images than labeled images.
- **Focal-length shift (nuScenes vs. KITTI):** $f_{\text{nuScenes}} / f_{\text{KITTI}} = 1266 / 721 \approx 1.76$. Under $\text{metric} = f \cdot \text{output} / 300$, an identical network output maps to a metric depth $1.76\times$ larger on nuScenes than on KITTI. A model without focal-length conditioning cannot correct this factor internally, explaining the large raw AbsRel ($0.555 $) on nuScenes.
- **Bird's-eye view (BEV) voxel impact of AbsRel:** At $D = 20\text{ m}$, a median-scaled AbsRel of $0.185$ equals an absolute radial error of $0.185 \times 20 = 3.70\text{ m}$. On a $0.4\text{ m}$ BEV voxel grid, that error spans $3.70 / 0.4 = 9.25$ voxels (over $9$ voxels of displacement), illustrating why monocular depth error remains substantial for downstream 3D grids.

### 4. Temperature Sharpening in DINOv2

For two classes with a logit gap $\Delta = 0.05$, the softmax probability of the higher-scoring class is $p = \frac{1}{1 + e^{-\Delta / \tau}}$:

- Student temperature ($\tau_s = 0.1 $): $\Delta / \tau_s = 0.5 \implies p = \frac{1}{1 + e^{-0.5}} \approx 0.6225$.
- Teacher temperature ($\tau_t = 0.04 $): $\Delta / \tau_t = 1.25 \implies p = \frac{1}{1 + e^{-1.25}} \approx 0.7773$.

Lowering the teacher temperature sharpens the target distribution closer to one-hot, preventing uniform collapse when paired with centering.

## Practice Questions

**Q1.** A training mixture combines stereo, LiDAR, and synthetic depth datasets with incompatible depth scales. Explain why scale-shift-invariant loss makes joint training possible and what limitation it creates at inference.

> **Answer:** Because the scale-shift-invariant loss aligns each predicted map to its dataset ground truth via an optimal scale $s$ and shift $t$ before computing error, conflicting depth units across stereo, LiDAR, and synthetic datasets do not conflict during optimization. The model learns strong relative geometry (shape and depth order) across domains, but it cannot serve as a calibrated metric sensor on its own; converting predictions into meters requires camera intrinsics, sparse LiDAR scaling, or multi-view geometry.

**Q2.** On nuScenes, DA-V2-Metric achieves raw AbsRel of $0.555$ and median-scaled AbsRel of $0.185$ using a held-out half-split of LiDAR. Why is reporting only one raw global AbsRel misleading?

> **Answer:** Raw AbsRel conflates global camera focal-length scale error with relative geometric shape error (KITTI's $721\text{ px}$ vs. nuScenes' $1266\text{ px}$ focal length creates a $1.76\times$ scale shift). One global average also hides steep degradation at long ranges (such as $0.030$ aligned AbsRel at $0$ to $10\text{ m}$ vs. $0.294$ at $35$ to $60\text{ m} $). Proper evaluation reports both raw metric and aligned numbers on held-out LiDAR points, broken down by range bin.

**Q3.** Explain the roles of the teacher, the student, and strong input perturbations in the $1.5\text{M}$ labeled / $62\text{M}$ unlabelled pseudo-labeling pipeline.

> **Answer:** A high-capacity teacher (DINOv2 + DPT) trains on the $1.5\text{M}$ labeled images and generates dense pseudo-labels for $62\text{M}$ unlabelled real images ($41.3\times$ scale-up). The student is trained on those pseudo-labels while receiving strong input perturbations (color jitter, blur, and CutMix), forcing it to learn invariant representations that generalize beyond the clean teacher inputs rather than merely memorizing teacher errors.

**Q4.** Give four reasons why a standalone outdoor metric depth model (such as DA-V2-Metric-Outdoor) is insufficient by itself for autonomous driving, and specify what additional validation is required.

> **Answer:** Four key failure modes are synthetic-to-real domain mismatch, sensitivity to changing camera intrinsics (focal length), long-range scale drift, and per-frame temporal jitter. Validating such a model for driving requires testing on the target vehicle's camera intrinsics, reporting accuracy across depth range bins on held-out LiDAR points, and measuring downstream transfer to BEV detection, occupancy, or planning.

**Q5.** A depth evaluation reports only dataset-wide AbsRel and $\delta_1$ without specifying depth ranges, LiDAR split handling, or scale source. What critical reporting practices are missing?

> **Answer:** The report omits per-range-bin error tables (which expose long-range degradation), both raw metric and aligned scores, the number and held-out split of LiDAR evaluation points, and whether metric scale came from intrinsics conditioning or LiDAR fitting. Without these details, scale error cannot be separated from relative shape quality.

---

# BEV Error Sources, Depth Supervision, and Camera-LiDAR Fusion

> **Final exam weight:** Module 5, Multi-Camera 3D Perception and 3D Occupancy Networks: **15% of the exam** (post-midterm), the instructor's figure. Topic: Multi-camera BEV paradigms, about **7.5% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M5 | phase=post | topic="Multi-camera BEV paradigms" | weight=15.0% -->

## Overview

Building an accurate bird's-eye-view (BEV) perception stack requires more than choosing a backbone or attention block; it requires identifying which pipeline stage introduces errors and verifying whether upgrades such as depth supervision or sensor fusion genuinely add information. Errors in BEV perception arise across four distinct stages: **depth estimation**, **sensor calibration**, **spatial discretization**, and **learning dynamics**. Because a single aggregate benchmark score (such as mAP or NDS) rarely identifies which stage broke, engineers diagnose failures sequentially across **image space**, **ray space**, and **BEV space**.

This guide covers stage-wise BEV error diagnosis, BEVDepth's cross-entropy LiDAR depth supervision, camera-LiDAR BEV feature fusion (BEVFusion) with its mandatory three-arm ablation rule, query-based BEV sampling mechanics (`grid_sample` and resolution scaling), and representative multi-sensor automotive compute platforms.

## Key Concepts

- **Four BEV error stages and multi-space diagnosis.**
  - **Depth errors:** Far-range collapse (predicted depth probabilities piling up at near bins for distant objects) and reflective surfaces (glass, puddles, or shiny bodywork disrupting monocular depth cues).
  - **Calibration errors:** Weak cross-camera field-of-view overlap, extrinsic drift (mounting angle shifts over time or vibration), image resize/crop intrinsic mismatch, and inter-sensor timestamp skew.
  - **Discretization errors:** Spatial aliasing, thin-object loss (narrow poles or cyclists lost between coarse grid cells), and vertical height collapse (2D BEV grids compressing distinct elevations into one cell).
  - **Learning errors:** Foreground/background class imbalance, shortcut priors (memorizing road geometry instead of reading visual evidence), and uncalibrated confidence scores.
  - **Multi-space diagnostic rule:** Inspect failures across **image space** (2D backbone features and reprojected 3D geometry), **ray space** (per-ray predicted depth distributions), and **BEV space** (top-down feature maps and detections), because a single aggregate score seldom isolates the root cause.
- **Sensor complementarity and the three-arm fusion ablation rule.** Multi-sensor fusion improves perception only when each sensor contributes non-redundant information: cameras supply rich semantics, texture, and long-range visibility, whereas LiDAR supplies accurate metric 3D geometry on sparse surfaces. When LiDAR already resolves geometry cleanly, adding cameras may yield only small gains unless semantic classification or far-range recall matter. To attribute gains cleanly in any fusion architecture (such as BEVFusion or TransFusion), evaluations must report three matched arms: **camera-only**, **LiDAR-only**, and **camera-LiDAR fusion**.
- **BEVDepth cross-entropy depth supervision.** BEVDepth projects sparse LiDAR points into each camera image during training to obtain ground-truth depth bin indices $d_{\text{LiDAR}}$ and supervises the predicted per-pixel depth distribution $\hat{\mathbf{p}}_{\text{depth}}$ with cross-entropy loss:

$$\mathcal{L}_{\text{depth}} = \mathrm{CE}\!\left(\hat{\mathbf{p}}_{\text{depth}},\; d_{\text{LiDAR}}\right) = -\ln\!\left(\hat{p}_{d_{\text{LiDAR}}}\right)$$

  Because backbone feature maps are spatially downsampled (coarse strides), sparse LiDAR returns are typically dense enough on foreground objects to provide strong pixel-level supervision.
- **Camera-LiDAR BEV feature fusion (BEVFusion paradigm).** BEVFusion aligns camera-lifted BEV or voxel features ($\mathbf{V}_{\text{camera}} $) with voxelized LiDAR features ($\mathbf{V}_{\text{LiDAR}} $) in a shared metric coordinate grid so LiDAR anchors metric geometry while cameras contribute semantics and texture. Multi-sensor fusion can be structured as **early**, **middle**, **late**, or **attention-based**. A canonical middle-fusion design concatenates both aligned feature grids along the channel axis prior to a shared BEV decoder:

$$\mathbf{V}_{\text{fused}} = \mathrm{Decoder}\!\left([\mathbf{V}_{\text{camera}} ;\; \mathbf{V}_{\text{LiDAR}}]\right)$$

- **Query-based BEV sampling mechanics versus BEVFusion.** Camera-only BEV query methods (such as BEVFormer) define learnable BEV queries on a metric grid (for example, $0.4\text{ m} \times 0.4\text{ m}$ cells), project 3D query reference points into surround cameras using intrinsics and extrinsics, extract multi-scale 2D features via differentiable bilinear sampling (`grid_sample`), apply multi-scale deformable cross-attention (BEV queries as $Q$, sampled image features as $K$ and $V $) alongside temporal self-attention across frames, and reshape the updated queries into a 2D BEV map for downstream heads. Distinguishing BEVFormer (camera-only BEV queries) from BEVFusion (camera-LiDAR BEV feature fusion) avoids conflating view-transform queries with multi-modal sensor fusion.
- **Production automotive multi-sensor compute suites.** Production BEV perception stacks run on dedicated on-board compute (the lecture 25 deck gives $750\text{ TOPS}$ per SoC for the Xpeng P7 stack) paired with heterogeneous sensor suites:
  - **XPeng P7 (lecture 25 deck):** three in-house SoCs at $750\text{ TOPS}$ each ($2{,}250\text{ TOPS}$ total), with the XNet BEV perception stack.
  - **Xiaomi SU7 Max:** Dual NVIDIA Orin chips (compute figure not in the course decks), $1$ LiDAR, $11$ cameras, $3$ millimeter-wave radars, and $12$ ultrasonic radars ($27$ total sensors).

### ELI5

An overall accuracy drop tells you the perception pipeline got worse, not which piece broke. Think of debugging like tracing water through pipes: check the camera pictures first (image space), then check where the rays and depth guesses point (ray space), and finally inspect the top-down map (BEV space). Once you know whether geometry or appearance is weak, you can decide whether adding LiDAR depth supervision or fusing LiDAR features into the BEV map will actually help.

## Worked Examples

**Example 1: BEV query count at $0.4\text{ m}$ versus $0.5\text{ m}$ grid resolution.** Over a $100\text{ m} \times 100\text{ m}$ BEV perception region:
- At $0.4\text{ m}$ cell width: $100 / 0.4 = 250$ cells per side $\implies 250 \times 250 = 62{,}500$ BEV queries.
- At $0.5\text{ m}$ cell width: $100 / 0.5 = 200$ cells per side $\implies 200 \times 200 = 40{,}000$ BEV queries.
- Tightening cell size from $0.5\text{ m}$ to $0.4\text{ m}$ (a $20\%$ linear reduction) increases total BEV query count by $(0.5 / 0.4)^2 = 1.5625\times$ ($+56.25\% $).

**Example 2: BEVDepth cross-entropy depth loss arithmetic.** Suppose a pixel has $D = 4$ depth bins and a projected LiDAR point falls into bin $3$:
- Accurate prediction $(0.1, 0.2, 0.6, 0.1)$: $\mathcal{L}_{\text{depth}} = -\ln(0.6) = 0.511$.
- Poor prediction $(0.4, 0.3, 0.2, 0.1)$: $\mathcal{L}_{\text{depth}} = -\ln(0.2) = 1.609$.
- Uncertain $0.5$ probability on the true bin: $\mathcal{L}_{\text{depth}} = -\ln(0.5) = 0.693$ (using the natural logarithm $\ln$, not $\log_{10}(0.5) = -0.301 $).

Placing higher probability mass on the projected LiDAR depth bin directly lowers the loss and sharpens feature placement along the camera ray.

**Example 3: Channel concatenation width in BEV feature fusion.** Suppose the aligned camera BEV tensor has $64$ channels and the LiDAR BEV tensor has $128$ channels on the same $X \times Y$ grid:
- Concatenated channel width entering the BEV decoder: $64 + 128 = 192$ channels per cell.
- A proper three-arm ablation trains and evaluates: camera-only ($64$ channels), LiDAR-only ($128$ channels), and fused ($192$ channels) under identical data splits and schedules.

**Example 4: Production multi-sensor suite accounting.** Counting the sensor modalities on a full-stack automotive platform (such as Xiaomi SU7 Max): $1\text{ LiDAR} + 11\text{ cameras} + 3\text{ mmWave radars} + 12\text{ ultrasonic radars} = 27\text{ sensors}$ feeding the on-board compute of the platform.

## Practice Questions

**Q1.** Explain why debugging a BEV perception drop requires inspecting image space, ray space, and BEV space rather than relying on mAP alone, and match two distinct failures to the space that exposes them first.

> **Answer:** An aggregate score like mAP reflects the combined output of every stage and cannot distinguish a backbone issue from a calibration or depth failure. **Extrinsic drift** (a calibration error) leaves 2D image features intact, but reprojecting known 3D landmarks into image/ray space immediately reveals misaligned pixel landings. **Far-range collapse** (a depth error) appears directly in ray space as depth probability distributions piling up in near bins rather than tracking distant ground-truth ranges.

**Q2.** Why must every camera-LiDAR fusion evaluation report camera-only, LiDAR-only, and fusion arms, and what outcome should you expect if LiDAR already resolves scene geometry cleanly?

> **Answer:** Without both single-modality baselines trained under matched recipes, a strong fusion score could simply reflect a strong LiDAR branch contributing almost all of the performance while the camera branch adds noise or nothing at all. When LiDAR already solves 3D geometry accurately (especially at short-to-medium range), camera-LiDAR fusion may yield only modest improvements over LiDAR-only unless fine-grained semantic classes, small objects, or far-range recall beyond LiDAR density are critical to the metric.

**Q3.** How does the BEVDepth cross-entropy depth loss change as the predicted probability on the projected LiDAR bin changes, and how does minimizing it improve BEV lifting?

> **Answer:** The loss is $-\ln(\hat{p})$, so it is large when little probability sits on the LiDAR-verified bin and shrinks toward zero as that probability rises (compare Worked Example 2). Minimizing it concentrates each pixel's depth probability mass around the true depth bin, ensuring the outer-product lift places semantic camera features into the correct metric BEV cells along each camera ray.

**Q4.** Distinguish camera-only BEV query sampling (BEVFormer) from camera-LiDAR feature fusion (BEVFusion) in terms of input modalities, view transformation, and decoder input.

> **Answer:** BEVFormer is a camera-only architecture that defines learnable BEV queries on a metric grid (e.g., $0.4\text{ m}$ or $0.5\text{ m}$ cells), projects 3D reference points into surround cameras, extracts 2D features via bilinear `grid_sample`, and fuses them via multi-scale deformable cross-attention and temporal self-attention. BEVFusion is a multi-modal architecture that lifts camera features into a unified BEV/voxel grid, voxelizes LiDAR point clouds into the same grid, and fuses both modalities (e.g., channel concatenation $\mathrm{Decoder}([\mathbf{V}_{\text{camera}}; \mathbf{V}_{\text{LiDAR}}]) $) so LiDAR anchors geometry while cameras add semantics.

**Q5.** A BEVFusion-style pipeline concatenates a camera BEV grid with a LiDAR BEV grid before the decoder. State the fusion formula, how the decoder input channel width follows, and the three experimental runs required to attribute fusion gains rigorously.

> **Answer:** The middle-fusion step is $\mathbf{V}_{\text{fused}} = \mathrm{Decoder}([\mathbf{V}_{\text{camera}}; \mathbf{V}_{\text{LiDAR}}])$. Channel concatenation sums the widths, so the decoder input width is the camera channels plus the LiDAR channels per BEV cell (Worked Example 3). Rigorous attribution requires evaluating three matched runs, camera-only, LiDAR-only, and fused, on the same evaluation split.

---

# Early End-to-End Driving (2018 to 2022)

> **Final exam weight:** Module 6, End-to-End Autonomous Driving and vision-language-action (VLA) Models: **20% of the exam** (post-midterm), the instructor's figure. Topic: End-to-end driving and Unified Autonomous Driving (UniAD), about **6.7% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

## Overview

This topic covers the foundational 2018 to 2022 era of end-to-end autonomous driving, spanning imitation learning with synthetic perturbations, privileged teacher-student distillation, multimodal camera-LiDAR fusion, and spatial-temporal cost-volume planning. Across four landmark papers (`ChauffeurNet`, `Learning by Cheating`, `TransFuser`, and `ST-P3`), the common pattern is a monolithic network regularized by auxiliary heads whose planner acts as a waypoint regressor, heatmap decoder, or sampled cost scorer.

## Key Concepts

- **ChauffeurNet (RSS 2019, Waymo):**
  - **Input:** Rendered top-down perception (mid-level bird's-eye view (BEV) inputs rather than raw camera pixels).
  - **Planning head:** `AgentRNN` producing **waypoint heatmaps**.
  - **Loss:** Imitation loss plus explicit **collision**, **on-road**, and **geometry** auxiliary losses.
  - **Key finding:** **Perturbation synthesis is essential**; pure behavioral cloning fails even on 30M examples because expert demonstrations never show recovery from off-center drift or near-collisions.
- **Learning by Cheating / LBC (CoRL 2019):**
  - **Input:** Front RGB camera (for the deployed student policy).
  - **Planning head:** **Waypoint heatmaps -> proportional-integral-derivative (PID)** controller.
  - **Loss:** `L1` loss plus **distillation from a privileged GT-BEV teacher** that sees ground-truth layout and actors during training.
  - **Reported headline:** **NoCrash dense 85 vs 67** (strong closed-loop gain over direct image imitation).
- **TransFuser (CVPR 2021 / TPAMI 2023):**
  - **Input:** Multi-view **cameras + light detection and ranging (LiDAR) BEV** fused via transformers.
  - **Planning head:** **Gated recurrent unit (GRU) predicting 4 waypoints -> PID** controller.
  - **Loss:** `L1` waypoint loss plus auxiliary **depth, semantic segmentation, and detection** losses.
  - **Reported headline:** **Longest6 Driving Score (DS) 47.3**.
- **ST-P3 (ECCV 2022):**
  - **Input:** **6 surround cameras** (camera-only spatial-temporal BEV).
  - **Planning head:** **Trajectory sampling (bicycle model) + learned cost -> GRU refinement**.
  - **Loss:** **Max-margin + L1** loss.
  - **Reported headline:** **nuScenes collision rate 0.23% / 0.62% / 1.27%** (at 1 s / 2 s / 3 s horizons).
- **Shared Architectural Pattern and Modern Legacy:**
  - **Pattern:** Monolithic networks with auxiliary supervision heads; the planner is a direct regressor, heatmap decoder, or sampled cost selector.
  - **Legacy (2025 to 2026):** The **privileged teacher -> student** distillation paradigm pioneered by Learning by Cheating returns in modern 2025 to 2026 end-to-end (E2E) systems including **Hydra Multi-target Distillation Policy (Hydra-MDP)**, **DriveZero**, and **OPTED**.

### Common Pitfalls

- Assuming ChauffeurNet operates on raw RGB camera images: ChauffeurNet takes **rendered top-down perception** (mid-level semantic/box channels) as input.
- Confusing which model uses which sensor input: `LBC` student uses **front RGB**, `TransFuser` uses **cameras + LiDAR BEV**, and `ST-P3` uses **6 cameras**.
- Thinking privileged teacher-student distillation (LBC) is obsolete: the LBC privileged teacher-to-student paradigm returned in 2025 to 2026 (`Hydra-MDP`, `DriveZero`, `OPTED`).

### ELI5

Early end-to-end systems tried four clever tricks to help a single neural network learn to drive. ChauffeurNet nudged the training trajectories slightly off course so the car learned how to recover instead of only copying perfect driving. Learning by Cheating first trained a "cheating" teacher with a bird's-eye cheat sheet, then taught a regular camera-only student to copy the teacher. TransFuser combined camera and LiDAR views to predict 4 short waypoints for a PID controller. ST-P3 used 6 cameras, generated candidate bicycle-model curves, scored them with a learned cost, and refined the best path with a GRU.

## Worked Examples

### Example 1: Side-by-Side Comparison of the Four Landmark Systems

| Method (Venue) | Input | Planning Head | Loss | Headline (as reported) |
| :--- | :--- | :--- | :--- | :--- |
| ChauffeurNet (RSS 19, Waymo) | Rendered perception (top-down) | AgentRNN waypoint heatmaps | Imitation + collision / on-road / geometry | Perturbation synthesis essential |
| Learning by Cheating (CoRL 19) | Front RGB (student) | Waypoint heatmaps -> PID | L1 + distillation from GT-BEV teacher | NoCrash dense 85 vs 67 |
| TransFuser (CVPR 21 / PAMI 23) | Cameras + LiDAR BEV | GRU, 4 waypoints -> PID | L1 + aux depth / sem / det | Longest6 DS 47.3 |
| ST-P3 (ECCV 22) | 6 cameras | Sample (bicycle) + learned cost -> GRU refine | Max-margin + L1 | nuScenes Col 0.23 / 0.62 / 1.27 % |

### Example 2: Interpreting LBC Improvement and ST-P3 Collision Rate Growth

- **LBC NoCrash dense gain:** Moving from `67` to `85` is an absolute gain of $85 - 67 = +18$ percentage points, or a relative improvement of $\frac{18}{67} \approx 26.9\%$.
- **ST-P3 nuScenes collision rates across horizons:** `0.23%` (1 s), `0.62%` (2 s), and `1.27%` (3 s). The mean collision rate across the three horizons is $\frac{0.23 + 0.62 + 1.27}{3} = \frac{2.12}{3} \approx 0.71\%$, showing how compounding uncertainty raises collision risk at longer horizons.

## Practice Questions

**Q1.** Why did ChauffeurNet find perturbation synthesis essential even with very large expert driving datasets?

> **Answer:** Expert human trajectories stay near the center of the lane, so pure behavioral cloning never teaches recovery from covariate shift or near-collisions. Synthesizing perturbed trajectories alongside collision, on-road, and geometry losses forces AgentRNN to learn corrective steering back onto safe paths.

**Q2.** Explain the two-stage privileged distillation mechanism in Learning by Cheating (CoRL 2019) and identify its modern 2025 to 2026 legacy.

> **Answer:** Learning by Cheating first trains a privileged teacher with access to ground-truth BEV scene layout, then distills that teacher (with L1 + distillation loss) into a front-RGB student that predicts waypoint heatmaps for a PID controller (achieving 85 vs 67 on NoCrash dense). This privileged teacher-to-student paradigm returns in 2025 to 2026 methods such as Hydra-MDP, DriveZero, and OPTED.

**Q3.** Contrast the inputs, planning heads, and losses of TransFuser and ST-P3.

> **Answer:** TransFuser fuses cameras and LiDAR BEV to predict 4 waypoints via a GRU fed to a PID controller, trained with L1 plus auxiliary depth, semantic segmentation, and detection losses (Longest6 DS 47.3). ST-P3 takes 6 surround cameras, samples candidate trajectories using a bicycle model, scores them with a learned cost, and refines the selection with a GRU using a max-margin + L1 loss (nuScenes collision 0.23 / 0.62 / 1.27%).

**Q4.** What common architectural pattern unites all four early end-to-end systems from 2018 to 2022?

> **Answer:** All four use monolithic neural networks paired with auxiliary supervision heads, where the planning head is formulated as a direct waypoint regressor, a spatial heatmap decoder, or a sampled-trajectory cost scorer.

**Q5.** Given ST-P3's reported nuScenes collision rates of 0.23%, 0.62%, and 1.27%, what trend do they show and why do collision rates rise across horizons?

> **Answer:** The rates increase with the prediction horizon. Collision rates grow at longer horizons because small heading errors compound spatially over time and surrounding agents' future motion becomes increasingly uncertain.

---

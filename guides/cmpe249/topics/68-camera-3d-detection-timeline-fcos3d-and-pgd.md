# Camera 3D Detection Timeline: FCOS3D and PGD

> **Final exam weight:** Module 5, Multi-Camera 3D Perception and 3D Occupancy Networks: **15% of the exam** (post-midterm), the instructor's figure. Topic: Multi-camera BEV paradigms, about **7.5% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

## Overview

Camera-only 3D object detection asks how a perception model can predict metric 3D bounding boxes in meters from RGB images alone, without light detection and ranging (LiDAR) range measurements. Across the autonomous driving literature, camera-only approaches fall into five families: monocular per-camera detectors, lift-splat explicit depth methods, 3D query methods, sparse or streaming temporal query methods, and production multi-camera systems.

On benchmarks such as nuScenes, monocular detectors (Fully Convolutional One-Stage 3D Object Detection (FCOS3D) and PGD, introduced in 2021) established single-frame baselines before lift-splat, dense BEV query, and sparse streaming architectures closed much of the gap toward camera-LiDAR fusion. Temporal reasoning across consecutive frames delivered the largest late-stage accuracy gains. This guide examines the five-family organization, the FCOS3D and PGD monocular designs, and the depth-error geometry that creates the monocular accuracy ceiling.

## Key Concepts

- **Five camera 3D detection families.**
  - **Monocular:** Runs a 2D image backbone with a per-object depth and 3D box head on each camera independently (e.g., FCOS3D, PGD).
  - **Lift-splat:** Predicts a discrete depth distribution per pixel and lifts features into a bird's-eye-view (BEV) feature grid (e.g., Lift-Splat-Shoot (LSS), BEVDet, BEVDepth).
  - **3D queries:** Defines queries in 3D space or on a BEV grid that sample or attend to multi-camera image features (e.g., DETR3D, Position Embedding Transformation (PETR), BEVFormer).
  - **Sparse and streaming queries:** Maintains a compact set of object queries propagated across time with ego-motion alignment (e.g., StreamPETR, Sparse4D, Far3D).
  - **Production multi-camera stacks:** Industry deployments combining multi-view BEV or occupancy backbones with temporal fusion (such as systems deployed by Tesla, Horizon, XPeng, Li Auto, and Huawei).
- **Development timeline on nuScenes.** Early camera-only methods began with single-frame monocular heads in 2021 (FCOS3D, PGD). Between 2022 and 2024, two main multi-camera branches developed in parallel: explicit depth-lifting BEV methods and query-based transformers, followed by sparse streaming query models that leverage temporal history to approach camera-LiDAR fusion scores.
- **FCOS3D (anchor-free monocular 3D detection).** FCOS3D adapts the anchor-free 2D FCOS architecture to 3D detection. A ResNet-101-DCN backbone with Feature Pyramid Network (FPN) feeds a per-pixel head where each pixel inside an object predicts class probabilities, centerness, a 2.5D projected center $(u, v, d)$ with direct depth regression, 3D dimensions $(w, l, h)$, yaw orientation, and velocity. Training targets are assigned based on the 2D projection of the 3D center, reaching 35.8 mean average precision (mAP) and 42.8 nuScenes Detection Score (NDS) on nuScenes test.
- **PGD (Probabilistic and Geometric Depth).** PGD improves monocular depth estimation over FCOS3D through two mechanisms. First, **probabilistic depth** models depth via a softmax distribution over discrete depth bins, outputting both an expected depth and an uncertainty estimate. Second, **geometric depth** constructs a depth-propagation graph capturing perspective relations among objects in the same image to refine individual depth predictions. PGD reaches 38.6 mAP and 44.8 NDS on nuScenes test.
- **Per-camera processing limit.** Monocular detectors process each surround camera independently without cross-camera feature sharing. An object straddling the boundary between two adjacent camera fields of view appears truncated in both images and generates two separate detections. Those per-camera predictions must be lifted into the shared 3D ego frame and merged with 3D Non-Maximum Suppression (NMS).
- **Depth as the primary accuracy bottleneck.** Recovering metric depth from a single monocular image is mathematically ill-posed because many 3D points along the same camera ray project to the exact same pixel. For a constant relative depth error $e$, the absolute localization error $\Delta D = e \cdot D$ grows linearly with true distance $D$. At $e = 10\%$, the error reaches $3.0\text{ m}$ at $30\text{ m}$, exceeding the $2.0\text{ m}$ center-distance matching threshold used in nuScenes evaluation. KITTI-focused monocular detectors (such as MonoFlex and MonoDETR) improve the depth head but remain bound by this single-view geometric ceiling.

### ELI5

A monocular 3D detector guesses how far away a car is from one flat photo, relying on apparent size and road context. The farther the car sits, the smaller its pixel footprint and the larger any percentage error becomes in meters. Using multiple overlapping cameras together and tracking objects across multiple frames breaks this ceiling because the system sees the same object from multiple viewpoints and timestamps.

## Worked Examples

**Example 1: Linear growth of absolute depth error.** Assume a monocular depth head has a constant relative depth error of $e = 10\%$ ($0.10 $). The absolute depth error is:

$$\Delta D = e \cdot D = 0.10 \cdot D$$

- At $D = 10\text{ m}$: $\Delta D = 0.10 \times 10 = 1.0\text{ m}$.
- At $D = 20\text{ m}$: $\Delta D = 0.10 \times 20 = 2.0\text{ m}$.
- At $D = 30\text{ m}$: $\Delta D = 0.10 \times 30 = 3.0\text{ m}$.
- At $D = 60\text{ m}$: $\Delta D = 0.10 \times 60 = 6.0\text{ m}$.

Even though the relative error stays fixed at $10\%$, the localization error in meters triples between $10\text{ m}$ and $30\text{ m}$.

**Example 2: Maximum range before exceeding a $2.0\text{ m}$ matching threshold.** Set $\Delta D = \Delta D_{\max} = 2.0\text{ m}$ and solve for distance $D_{\max}$:

$$D_{\max} = \frac{\Delta D_{\max}}{e} = \frac{2.0\text{ m}}{e}$$

- For $e = 10\%$ ($0.10 $): $D_{\max} = 2.0 / 0.10 = 20\text{ m}$.
- For $e = 5\%$ ($0.05 $): $D_{\max} = 2.0 / 0.05 = 40\text{ m}$.
- For $e = 20\%$ ($0.20 $): $D_{\max} = 2.0 / 0.20 = 10\text{ m}$.

With a $10\%$ relative depth error, a monocular detector stays within a $2.0\text{ m}$ center-distance match only up to $20\text{ m}$, even if lateral localization, size, and heading are exact.

**Example 3: Probabilistic depth expectation in PGD.** Suppose a depth head predicts probabilities $[0.20, 0.50, 0.30]$ over three discrete depth bins centered at $[10\text{ m}, 20\text{ m}, 30\text{ m}]$. The expected depth is:

$$\hat{d} = 0.20(10) + 0.50(20) + 0.30(30) = 2.0 + 10.0 + 9.0 = 21.0\text{ m}$$

The spread of probabilities across bins also yields a depth uncertainty score, which PGD combines with classification confidence and propagates through its inter-object geometric graph.

**Example 4: Cross-camera border duplication.** Suppose a sedan sits at the boundary between the front and front-left cameras. Each camera sees roughly half of the vehicle and predicts a 3D box from its own truncated 2D view. After lifting both predictions into the ego vehicle coordinate frame, two overlapping 3D boxes exist for the same car. Running 3D NMS across all cameras suppresses the lower-scoring duplicate and keeps a single detection.

## Practice Questions

**Q1.** Explain why a monocular 3D detector's depth error degrades long-range detection far more severely than near-range detection, using a quantitative example.

> **Answer:** Because absolute depth error scales linearly with true distance ($\Delta D = e \cdot D $) for a fixed relative error $e$, the same percentage error translates into a much larger metric displacement at long range. At $e = 10\%$, an object at $10\text{ m}$ is displaced by $1.0\text{ m}$, which stays inside a $2.0\text{ m}$ center-distance matching threshold. At $30\text{ m}$, the same $10\%$ error becomes $3.0\text{ m}$, exceeding the $2.0\text{ m}$ threshold and turning the prediction into a false positive and a missed detection.

**Q2.** If a monocular detector's relative depth error is reduced, how does the range at which it exceeds a fixed matching threshold change, and what modeling assumption does that reasoning make?

> **Answer:** The error reaches the threshold at $D_{\max} = \Delta D_{\max} / e$, so a smaller relative error $e$ pushes the usable range farther out. The reasoning assumes that the relative depth error stays constant across range. In practice, distant objects occupy fewer pixels and suffer stronger foreshortening, so relative depth error often increases with distance, making the true usable range even shorter.

**Q3.** FCOS3D assigns 3D box training targets using the 2D projection of each object's center. How does this assignment work, and what failure mode does it introduce near image borders?

> **Answer:** During training, each 3D object center is projected into the 2D image plane, and foreground pixels near that projected 2D center are assigned the ground-truth 3D box parameters (depth, dimensions, yaw, velocity) along with centerness. When an object is truncated by an image border, part of the object lies outside the frame, its visible 2D footprint is shifted away from the true 3D center projection, and apparent-size cues for depth become unreliable. Because each camera runs independently, the truncated object is also duplicated in the adjacent camera view.

**Q4.** How do PGD's probabilistic depth head and geometric depth graph each address the weakness of FCOS3D's direct depth regression?

> **Answer:** FCOS3D regresses a single scalar depth per pixel directly, giving no indication of how uncertain the estimate is. PGD replaces direct scalar regression with a softmax distribution over discrete depth bins, producing both an expected depth and a depth uncertainty that modulates detection confidence. PGD's geometric depth module then constructs a graph of perspective relations between objects in the same image so high-confidence objects help constrain the depths of ambiguous or occluded neighbors.

**Q5.** How would you design a controlled experiment to verify whether temporal reasoning actually drives the accuracy gains between single-frame and multi-frame camera 3D detectors?

> **Answer:** Fix the image backbone, input resolution, training schedule, data augmentation, and dataset split, and vary only the temporal fusion module (comparing a single-frame baseline against a multi-frame model using ego-motion-aligned past frames). Train both configurations across multiple random seeds and report mean and standard deviation for mAP, NDS, and velocity error (mAVE). Holding the backbone and training recipe constant isolates the effect of temporal cues from backbone capacity or hyperparameter differences.

---

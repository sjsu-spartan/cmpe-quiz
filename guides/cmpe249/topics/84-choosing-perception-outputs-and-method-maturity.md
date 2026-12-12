# Choosing a Perception Output: Detection, Segmentation, Panoptic, Occupancy, and Method Maturity

> **Final exam weight:** Module 2, light detection and ranging (LiDAR) Sensing Physics, 3D Segmentation and Panoptic Perception: **15% of the exam** (post-midterm), the instructor's figure. Topic: Panoptic segmentation and PQ, about **5.0% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

## Overview

Autonomous driving stacks rarely rely on a single perception representation. Different downstream modules (tracking, behavior forecasting, static mapping, and trajectory planning) require different scene abstractions:

- **3D object detection** supplies actor-level oriented boxes with class and velocity.
- **Semantic and panoptic segmentation** provide dense point-level static masks and instance-aware scene parsing.
- **3D occupancy** represents free space, occlusion, and arbitrary-shape obstacles directly in volumetric form.
- **Tracking and forecasting** propagate object states or occupancy grids forward in time for motion planning.

No single output is universally optimal. Modern driving stacks combine complementary representations or distill them into a unified planning state, including end-to-end neural architectures that couple perception features directly to trajectory generation.

## Key Concepts

- **Comparison of perception outputs.**

| Perception Output | Representation | Primary Use | Main Metrics | Current Role |
| :--- | :--- | :--- | :--- | :--- |
| 3D Detection | Oriented 3D boxes with class and velocity | Dynamic actors for tracking and prediction | mAP, NDS, APH | Mature and essential |
| Semantic Segmentation | Semantic class per point | HD maps, drivable surfaces, static masks | mIoU | Useful, less central as final output |
| Panoptic Segmentation | Class plus instance ID per point | Instance-aware scene parsing | PQ, SQ, RQ, PAT | Research-active, rarer as production final state |
| 3D Occupancy | Dense voxel semantics and free space | Planning, occlusion reasoning, unknown obstacles | mIoU, Geo-IoU, RayIoU | Very active in camera and fusion research |
| Tracking and Forecasting | Objects or occupancy over time | Motion prediction and trajectory planning | AMOTA, minADE, FDE, occupancy forecasting | Increasingly central |

- **Panoptic Quality (PQ).** Standard panoptic segmentation quality factors into segmentation quality ($\text{SQ}$, mean intersection over union (IoU) across matched segments) and recognition quality ($\text{RQ}$, an $F_1$-style matching score):

$$
\text{PQ} = \text{SQ} \times \text{RQ}
$$

- **What "less used" means in practice.** When a perception method is described as "less used", it usually means it is no longer the primary final interface for planning, not that its underlying idea is obsolete. Method families fall into three practical tiers:
  - *Mostly historical:* Hand-designed multi-view proposals (such as MV3D), front-view-only scene completion pipelines, and standalone hand-crafted ground segmentation as a primary network.
  - *Still used as baselines:* PointPillars, Sparsely Embedded Convolutional Detection (SECOND), RangeNet++, SqueezeSeg-style range-image models, and PointNet-style modules remain valuable for teaching, ablation controls, and resource-constrained embedded systems.
  - *Modern and active:* Center-based bird's-eye view (BEV) detection (CenterPoint-style), sparse-convolution LiDAR encoders, camera-LiDAR BEV fusion, semantic occupancy, temporal occupancy, and planning-aware end-to-end representations (such as unified lane-to-planning stacks).
- **Planning-interface rule of thumb.** If a perception output cannot express free space, sensor occlusion, or arbitrary obstacle shapes, it is less likely to serve as the final planning representation. Methods lose centrality not because they are old, but when their output format no longer matches what the planner requires.
- **Method maturity versus research momentum.**

| Method Family | Maturity | Research Momentum | Recommended Use |
| :--- | :--- | :--- | :--- |
| PointPillars and SECOND | High | Medium | Teaching, embedded baselines, ablation controls |
| CenterPoint-style BEV detection | High | High | Strong production and research detection baseline |
| Range-view segmentation | High | Low to medium | Fast segmentation baseline and auxiliary perception |
| Sparse voxel / cylinder segmentation | High | Medium | Static mapping, scene understanding, label generation |
| Panoptic segmentation | Medium | Medium | Object-instance scene parsing |
| Semantic occupancy | Medium to high | Very high | Planning-oriented scene state and sensor-fusion research |
| Temporal and future occupancy | Emerging | Very high | World models, forecasting, and planning |

### Common Pitfalls

- **Treating older baselines as obsolete.** PointPillars and SECOND are no longer frontier research topics, yet their speed, simplicity, and stability make them standard embedded baselines and ablation controls.
- **Assuming occupancy replaces 3D detection completely.** Dense occupancy excels at irregular hazards, overhangs, and free space, but planners still require actor-level box states and velocities to track and forecast individual road users.
- **Using a 2D BEV map for overhanging obstacles.** Collapsing height onto a 2D ground plane merges overhead structures (such as low tree branches or bridge clearances) with the drivable road underneath; a volumetric representation with an explicit height axis is required.
- **Evaluating an output with a mismatched metric.** Applying box-based mean average precision (mAP) to a dense occupancy grid or semantic mean intersection over union (mIoU) to multi-object tracking fails because each metric matches a specific representation structure.

### ELI5

Boxes answer "which actors are out there and how fast are they moving?" Occupancy answers "which spots in 3D space are empty, blocked, or hidden behind something?" A safe driver needs both: occupancy tells you not to hit an oddly shaped branch or fallen cargo, while boxes and tracking tell you where a nearby cyclist will be three seconds from now.

## Worked Examples

**1. Computing Panoptic Quality (PQ).** Suppose a panoptic segmentation model achieves segmentation quality $\text{SQ} = 0.80$ and recognition quality $\text{RQ} = 0.75$:

$$
\text{PQ} = \text{SQ} \times \text{RQ} = 0.80 \times 0.75 = 0.60
$$

**2. Selecting the right perception output for four driving scenarios.**
- *Parked truck with irregular overhanging cargo:* Needs arbitrary-shape representation outside fixed bounding boxes $\rightarrow$ **3D semantic occupancy**.
- *Predicting a cyclist's trajectory $3\text{ s}$ ahead:* Needs actor-level identity and motion over time $\rightarrow$ **3D detection with tracking and forecasting**.
- *Low-power embedded LiDAR controller:* Needs a fast, high-maturity, well-understood baseline $\rightarrow$ **PointPillars**.
- *Tree branch overhanging the lane at truck height:* A flat 2D BEV map collapses height and conflates the branch with the road $\rightarrow$ **volumetric occupancy with a height axis**.

**3. Matching metrics to perception tasks.** In a multi-task stack, evaluate the camera occupancy head with voxel mIoU and RayIoU, the CenterPoint-style detector with mAP and nuScenes Detection Score (NDS), and the multi-object tracker with AMOTA (plus minADE/FDE for trajectory forecasting). Applying mAP directly to the occupancy grid is invalid because occupancy grids do not output bounding boxes to match.

## Practice Questions

**Q1.** State the primary use and main metrics for 3D detection and for 3D occupancy, and explain why modern driving stacks often keep both.

> **Answer:** 3D detection outputs oriented boxes with class and velocity for tracking and forecasting dynamic actors, evaluated with mAP, NDS, and APH. 3D occupancy outputs dense voxel semantics and free space for planning, occlusion reasoning, and irregular or unknown obstacles, evaluated with mIoU, Geo-IoU, and RayIoU. No single representation fits every task, so stacks combine them (or distill both into a planning state) to get both per-actor motion states and arbitrary-shape free-space geometry.

**Q2.** Explain what "becoming less used" means for perception architectures, and name one example each of a mostly historical method, a still-used baseline, and a modern active method.

> **Answer:** It means a method is no longer the main final planning representation, not that its core idea is obsolete. Examples: mostly historical, MV3D-style hand-designed multi-view proposals; still-used baseline, PointPillars (for teaching, embedded systems, and ablation controls); modern active method, camera-LiDAR BEV fusion, semantic occupancy, or temporal occupancy.

**Q3.** State the planning-interface rule of thumb and apply it to point-wise semantic segmentation.

> **Answer:** If a perception output cannot express free space, sensor occlusion, or arbitrary shapes, it is less likely to serve as the final planning representation. Point-wise semantic segmentation labels observed points by class but does not directly encode free space or occluded volume, so it remains useful for maps and static masks rather than as a standalone final planning state.

**Q4.** Compare PointPillars, CenterPoint-style BEV detection, and temporal occupancy by maturity, research momentum, and recommended use.

> **Answer:** PointPillars (and SECOND) has high maturity and medium momentum, best suited for teaching, embedded baselines, and ablation controls. CenterPoint-style BEV detection has high maturity and high momentum, serving as a strong object detection baseline. Temporal and future occupancy has emerging maturity and very high momentum, driving world models, prediction, and planning.

**Q5.** What do segmentation quality (SQ) and recognition quality (RQ) measure in panoptic segmentation, and how do they combine into PQ?

> **Answer:** Segmentation quality ($\text{SQ}$) is the mean IoU over matched segments, measuring boundary overlap quality. Recognition quality ($\text{RQ}$) is an $F_1$-style score over matched segments, measuring how accurately segments are detected and matched. $\text{PQ}$ is their product, $\text{PQ} = \text{SQ} \times \text{RQ}$, so a low value in either factor lowers the overall score.

---

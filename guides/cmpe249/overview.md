## CMPE 249 Final Exam Study Guide Overview (Weeks 1 to 14)

This guide organizes all CMPE 249 Intelligent Autonomous Systems material into four major study groups spanning the cumulative final exam (True/False, Multiple Choice, and Short Answer). The instructor's outline has six modules with fixed weights. Module weights are the instructor's. Topic weights inside a module are an equal split across the outline bullets, which is an assumption.

### Study Groups at a Glance

| Group | Sub-Groups Covered | Parts | Exam Focus |
| :--- | :--- | :--- | :--- |
| **1. Foundations & AV Stacks** | Physical AI loop, SAE L0-L5, classical modular stacks, digital twins, safety & data engine | 01 to 06, 17 to 22 | Pre-Midterm |
| **2. 2D Camera Perception** | Backbones, Two-Stage R-CNN, YOLO v1 to v11, Metrics, KITTI Calibration, ViT & DETR | 23 to 56, 92 | Pre-Midterm |
| **3. 3D LiDAR & Camera BEV** | PointPillars, CenterPoint, 3D metrics, DPT/depth lifting (LSS/BEVDepth), BEVFormer, DETR3D, PETR | 07, 09 to 11, 57 to 75, 77, 90, 91, 93 | Post-Midterm |
| **4. 3D Occupancy, Lanes & E2E** | Tesla Occupancy, MonoScene/TPVFormer/SurroundOcc/FlashOcc, RayIoU, Tesla Lanes NN, UniAD & VLA | 08, 12 to 16, 76, 78 to 89, 94 | Post-Midterm |

### High-Yield Architectural Progression

1. **2D Detection (Weeks 4 to 8):** Two-stage R-CNN -> Faster R-CNN (RPN) vs Single-stage YOLO v3 to v11 (anchor-free, decoupled head, TAL, DFL) vs Set-prediction ViT/DETR/Deformable DETR/DINO (Hungarian matching, no NMS).
2. **3D LiDAR (Weeks 9 to 10):** PointPillars (pillars -> PFN -> 2D BEV CNN -> anchors) -> CenterPoint (anchor-free BEV center heatmap + regression).
3. **Camera 3D & BEV (Weeks 11 to 12):** Explicit depth lifting (`LSS`, `BEVDet`, `BEVDepth`, DPT) vs Implicit 3D query sampling (`BEVFormer`, `DETR3D`, `PETR`, `StreamPETR`).
4. **3D Semantic Occupancy (Week 13 L24):** Dense/sparse voxel semantics and free space (`MonoScene`, `TPVFormer`, `SurroundOcc`, `OccNet`, `FlashOcc`), scored by `mIoU`, `geo-IoU`, and `RayIoU`.
5. **Lanes, End-to-End & VLA (Week 13 L25):** Autoregressive Language of Lanes (`Tesla Lanes NN`), four driving stack paradigms by gradient flow, early E2E (`ChauffeurNet`, `LBC`, `TransFuser`, `ST-P3`), differentiable modular (`UniAD`), and `VLA/VLM` stacks.

### Exam Weights (instructor outline)

| Module | Weight | Phase |
| :--- | :--- | :--- |
| 1. Modern 2D detection and transformer detectors | 20% | Pre-midterm |
| 2. LiDAR sensing physics, 3D segmentation, panoptic perception | 15% | Post-midterm |
| 3. 3D LiDAR object detection and benchmark evaluation | 15% | Post-midterm |
| 4. Monocular, self-supervised, and foundation depth | 15% | Post-midterm |
| 5. Multi-camera 3D perception and 3D occupancy | 15% | Post-midterm |
| 6. End-to-end driving and VLA models | 20% | Post-midterm |

The outline states 25% pre and 75% post, but its module weights give 20% pre and 80% post. Lectures 18 and 20 are not in the repo, so nothing is written from them.

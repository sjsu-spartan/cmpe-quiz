## Group 3A: 3D LiDAR Perception and Benchmark Metrics

Covers Parts 57 to 63 (Weeks 9 to 10, Post-Midterm).

### PointPillars (Pillar-Based 3D Detection)

- **Pillarization:** Discretizes the XY plane into vertical pillars (no Z binning, collapsing vertical height into pillar features) with fixed max pillars $P$ and points per pillar $N$.
- **Point Feature Net (PFN):** Augments each point to 9 dimensions $(x, y, z, r, x_c, y_c, z_c, x_p, y_p)$, applies linear + BN + ReLU + max pooling per pillar, and scatters features into a pseudo-image `(C, H, W)` for a fast 2D BEV CNN backbone and SSD anchor head.
- **Residual Box Coding & Loss:** Encodes 7-DoF box residuals $(\Delta x, \Delta y, \Delta z, \Delta w, \Delta l, \Delta h, \Delta \theta)$ using anchor diagonal $d^a = \sqrt{(w^a)^2 + (l^a)^2}$; combines Focal Loss (cls) + Smooth L1 (reg) + direction classification loss.
- **Tradeoff:** Fast and embedded-friendly, but collapsing the Z axis can blend vertically stacked objects (such as overhanging signs above vehicles).

### CenterPoint and 3D Detector Families

- **CenterPoint:** Anchor-free two-stage 3D detector. Stage 1 predicts a **BEV center heatmap** per class (Gaussian peaks at object centers) plus local offset, height, 3D size, orientation $(\sin \theta, \cos \theta)$, and velocity. Stage 2 extracts face-center features to refine boxes and IoU scores.
- **3D Representations:** Point-based (`PointNet++`, `PointRCNN`), Voxel-based (`VoxelNet`, `SECOND` with 3D sparse conv), Pillar-based (`PointPillars`), and Range-view (`RangeNet++`, fast spherical projection).

### 3D Detection Benchmark Metrics

- **KITTI:** 3D AP and BEV AP by difficulty (`Easy`, `Moderate`, `Hard`) with class-specific IoU thresholds (`0.7` cars, `0.5` pedestrians/cyclists).
- **nuScenes:** Center-distance mAP (thresholds `0.5, 1, 2, 4 m`) combined into **NDS** (nuScenes Detection Score) incorporating 5 True Positive errors (`mATE`, `mASE`, `mAOE`, `mAVE`, `mAAE`).
- **Waymo:** **AP** and **APH** (AP weighted by heading accuracy) across L1 and L2 difficulty levels.

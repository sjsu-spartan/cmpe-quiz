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

### LiDAR Sensing, Segmentation, and Panoptic Quality (Parts 90, 91, 93)

- **Time of flight:** $R = c\,\Delta t / 2$, the factor of 2 being the round trip. About $6.7\text{ ns}$ of round-trip delay per meter. A return becomes a point by $x = R\cos\theta\cos\varphi$, $y = R\cos\theta\sin\varphi$, $z = R\sin\theta$.
- **905 nm vs 1550 nm:** 905 nm uses silicon detectors (APD, SPAD, SiPM), is cheap and common in ADAS, but its eye-safe power limit is lower. 1550 nm uses InGaAs or coherent receivers, allows higher eye-safe power and long range, and costs more.
- **Receivers:** APD (linear, mature at 905 nm), SPAD (single photon, precise timing), SiPM (array of SPAD cells), InGaAs (1550 nm and FMCW). $P_{\text{detect}} = 1 - \exp(-\eta N_{\text{photon}})$.
- **Range-view segmentation:** SqueezeSeg projects the sweep to an $H \times W \times 5$ image (range, $x$, $y$, $z$, intensity), runs a 2D CNN, then clusters. HDL-64E gives $H = 64$, a $90^\circ$ front sector with 512 columns gives $W = 512$. RangeNet++ replaces the CRF with a GPU nearest-neighbor cleanup in 3D, because several points can share one pixel.
- **Polar grids:** $\rho = \sqrt{x^2 + y^2}$, $\varphi = \operatorname{atan2}(y, x)$ fit a spinning sensor better than Cartesian cells. PolarNet pools per-cell features with a simplified PointNet.
- **Things and stuff:** things are countable objects with instance IDs, stuff is amorphous regions (road, vegetation) with one instance per class.
- **Panoptic Quality:** match segments only when IoU $> 0.5$ (unique matching). $\text{PQ} = \dfrac{\sum_{TP}\text{IoU}}{|TP| + \tfrac12|FP| + \tfrac12|FN|} = \text{SQ} \times \text{RQ}$, where SQ is the mean IoU of matches and RQ is the F1 of the matching. PQ is computed per class then averaged.

### Segmentation Metrics and Losses, VoxelNet and SECOND (Parts 95, 96)

- **Point accuracy misleads:** road, building and vegetation dominate the point count, so an all-road predictor scores high accuracy. $\text{IoU}_c = TP_c / (TP_c + FP_c + FN_c)$ and mIoU is the mean over classes, so a missed pedestrian class pulls it down.
- **Losses:** cross-entropy, weighted cross-entropy (raises rare-class gradients), focal loss $(1-p)^{\gamma}(-\log p)$ (down-weights easy points), and Lovasz-Softmax (a surrogate for the IoU, not the IoU itself). The common recipe pairs Lovasz-Softmax with cross-entropy or focal loss.
- **VoxelNet:** partition space into voxels, sample at most $T$ points per voxel, encode each voxel with stacked VFE layers (centroid offsets, FCN, max pool), run 3D convolutions, then an RPN. Dense 3D convolution wastes work on empty voxels.
- **SECOND:** sparse convolution computes only at active coordinates, so cost follows occupied voxels. It adds a direction classifier and replaces the angle loss by $\text{SmoothL1}(\sin(\theta_p - \theta_t))$. The sine loss is $0$ for a box reversed by $\pi$, so the direction classifier supplies the missing front-versus-back signal.
- **PointPillars contrast:** pillars skip the vertical split, so no 3D sparse convolution is needed. The point feature has $D = 9$ values, with at most $P = 12000$ pillars and $N = 100$ points each.

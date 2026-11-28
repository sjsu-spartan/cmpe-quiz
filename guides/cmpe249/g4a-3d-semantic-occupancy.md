## Group 4A: 3D Semantic Occupancy Perception

Covers Parts 08, 76, and 78 to 84 (Week 13 L24, Post-Midterm).

### Why 3D Semantic Occupancy

- 3D bounding boxes fail on irregular shapes (overhanging branches, articulated trailers, debris) and cannot represent **free space** or **occluded regions**.
- **Semantic occupancy** assigns every 3D voxel `(X, Y, Z)` either `free` or a semantic class (e.g., Occ3D-nuScenes `200 x 200 x 16` at `0.4 m` resolution), generated via multi-frame LiDAR aggregation, mesh reconstruction, and ray-casting visibility masks (`mask_camera`, `mask_lidar`).

### Core Occupancy Architectures

- **Tesla Occupancy Network:** Predicts a continuous queryable 3D occupancy volume (plus occupancy flow) from surround cameras for arbitrary obstacle avoidance.
- **MonoScene (FLoSP):** Lifts multi-scale 2D features along optical rays into 3D voxels with a 3D UNet.
- **TPVFormer:** Factorizes 3D volume into three orthogonal 2D planes (**Tri-Perspective View**: XY, XZ, YZ) to avoid cubic $O(X Y Z)$ memory.
- **SurroundOcc & OccNet:** SurroundOcc applies multi-scale 3D spatial cross-attention; OccNet predicts multi-stage occupancy cascades tied to downstream planning.
- **Efficient Occupancy (`BEVDet-Occ`, `FlashOcc`, `PanoOcc`):** `FlashOcc` keeps heavy processing in 2D BEV channels and reshapes channels into height `Z` (`channel-to-height`) at the head, avoiding costly 3D convolutions.

### Metrics, Losses, and Output Maturity

- **Metrics:**
  - **Voxel mIoU / geo-IoU:** Evaluates per-voxel semantics/occupancy inside `mask_camera == 1`, but over-penalizes thick vs thin surfaces by volume.
  - **RayIoU:** Casts LiDAR-like rays from ego trajectory origins and evaluates first-hit depth accuracy (`1 m, 2 m, 4 m`) + class match, rewarding accurate visible surfaces rather than occluded interior volume.
- **Losses:** Class-frequency reweighting, binary-vs-semantic factorization, **Lovasz-Softmax** (direct IoU surrogate), and visibility masking.
- **Output Maturity Rule of Thumb:** No single output is universally best; an output that cannot express free space, occlusion, or arbitrary shapes is less likely to serve as the final planning representation.

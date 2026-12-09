# KITTI Coordinate Frames and Calibration Chain

> **Final exam weight:** Module 4, Monocular, Self-Supervised and Foundation Depth Estimation: **15% of the exam** (post-midterm), the instructor's figure. Topic: Projective geometry and depth ground truth, about **5.0% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M4 | phase=post | topic="Projective geometry and depth ground truth" | weight=15.0% -->

## Overview

In KITTI, each sensor uses its own native 3D coordinate convention. Because camera and LiDAR axes point in different physical directions and the sensors sit at different mounting poses on the vehicle, a 3D LiDAR point cannot be treated as a camera coordinate directly; it must pass through a strict chain of rigid-body, rectification, and projection matrices.

| Sensor | $X$ axis | $Y$ axis | $Z$ axis |
| :--- | :--- | :--- | :--- |
| Rectified camera | Right | Down | Forward (optical axis) |
| Velodyne LiDAR | Forward | Left | Up |
| IMU / GPS | Forward (ISO vehicle frame) | Left | Up |

**Multi-sensor projection pipeline.** To project a homogeneous 3D Velodyne LiDAR point $\mathbf{x}_{\text{velo}}$ onto camera 2's 2D image plane:

$$
\mathbf{y} = P_{\text{rect}}^{(2)} \, R_{\text{rect}}^{(0)} \, T_{\text{velo}}^{\text{cam}} \, \mathbf{x}_{\text{velo}}
$$

| Term | Shape | Role |
| :--- | :--- | :--- |
| $\mathbf{x}_{\text{velo}} = [X, Y, Z, 1]^T$ | $4 \times 1$ | Homogeneous 3D point in Velodyne LiDAR coordinates |
| $T_{\text{velo}}^{\text{cam}}$ (`Tr_velo_to_cam`) | $4 \times 4$ (extended from $3 \times 4 $) | Extrinsic rigid-body transform (rotation and translation) from LiDAR to reference camera 0 |
| $R_{\text{rect}}^{(0)}$ (`R0_rect`) | $4 \times 4$ (extended from $3 \times 3 $) | Stereo rectification matrix aligning camera 0 to the common rectified camera plane |
| $P_{\text{rect}}^{(2)}$ (`P2`) | $3 \times 4$ | Perspective projection matrix encoding intrinsics $(f_x, f_y, c_x, c_y)$ and stereo baseline for camera 2 |
| $\mathbf{y} = [u z, v z, z]^T$ | $3 \times 1$ | Homogeneous image-plane coordinates; dividing by depth $z$ yields pixel coordinates $(u, v)$ |

**Step-by-step procedure:**

1. Start with homogeneous LiDAR point $\mathbf{x}_{\text{velo}} = [X, Y, Z, 1]^T$.
2. Multiply by $T_{\text{velo}}^{\text{cam}}$ to express the point in the reference camera 0 frame.
3. Multiply by $R_{\text{rect}}^{(0)}$ to rotate the point into the rectified camera coordinate frame.
4. Discard points with rectified depth $Z \le 0$ (behind or on the camera plane) before projection.
5. Multiply by $P_{\text{rect}}^{(2)}$ to obtain $\mathbf{y} = [x', y', z']^T = [u z, v z, z]^T$, then divide by $z'$ to recover pixel coordinates $(u, v) = (x'/z', y'/z')$.

**Strict matrix order.** Matrices are applied right to left: $T$ first, then $R$, then $P$. Multiplying $P_{\text{rect}}^{(2)} \mathbf{x}_{\text{velo}}$ first is both geometrically invalid (projecting a raw LiDAR-frame vector using camera intrinsics) and dimensionally broken for the rest of the chain: $P_{\text{rect}}^{(2)}$ ($3 \times 4 $) maps a $4 \times 1$ point down to a $3 \times 1$ vector, which can no longer be multiplied by the $4 \times 4$ matrices $T_{\text{velo}}^{\text{cam}}$ or $R_{\text{rect}}^{(0)}$.

## Key Concepts

- **Why homogeneous coordinates are used:** Extending 3D points to $4 \times 1$ homogeneous vectors $[X, Y, Z, 1]^T$ and padding $T_{\text{velo}}^{\text{cam}}$ and $R_{\text{rect}}^{(0)}$ to $4 \times 4$ lets rotation plus translation be composed as a single chain of matrix multiplications rather than separate multiply-then-add steps.
- **Why three separate matrices exist:** Each matrix corresponds to an independently calibrated physical step: $T_{\text{velo}}^{\text{cam}}$ captures extrinsic sensor mounting between LiDAR and camera 0, $R_{\text{rect}}^{(0)}$ aligns the stereo rig onto a shared coplanar image plane, and $P_{\text{rect}}^{(2)}$ applies camera 2's intrinsics and stereo baseline offset.
- **Silent failure mode of missing rectification:** Omitting $R_{\text{rect}}^{(0)}$ rarely causes a runtime crash because matrix shapes still match ($3 \times 4$ times $4 \times 4$ times $4 \times 1 $), yet it produces plausible-looking but systematically misregistered pixel projections.
- **Depth filtering ($Z > 0 $):** Perspective division $(x'/z', y'/z')$ projects points behind the camera ($z' < 0 $) onto valid-looking image coordinates with inverted sign, so points with $Z \le 0$ must be filtered out before projection.
- **KITTI 3D box convention:** In camera coordinates ($y$ down), a 3D box's local origin sits at the bottom center (ground level, $y = 0 $), so the four bottom corners have local $y = 0$ and the four top corners have local $y = -h$. Yaw `rotation_y` rotates around the camera vertical $Y$ axis.

### ELI5

A LiDAR and a camera on the same car each use their own idea of which way is forward, left, and up. To paint a LiDAR point onto a camera image, you first move it into the camera's frame, then line up the stereo cameras, then project it onto the image plane using the camera's lens settings. The order of those three steps matters. Points behind the camera must be thrown out first, or they will show up in the picture in the wrong place. Skipping the alignment step does not crash anything. It just quietly puts the dots in the wrong spots.

## Worked Examples

**End-to-end projection of a 3D LiDAR point:**

Given homogeneous LiDAR point $\mathbf{x}_{\text{velo}} = [5.0, 1.0, 0.5, 1.0]^T$:

1. Apply $T_{\text{velo}}^{\text{cam}}$ (illustrative extrinsic transform) to obtain camera-0 coordinates $[0.2, -1.5, 8.3, 1.0]^T$.
2. Apply $R_{\text{rect}}^{(0)}$ (approximated as identity in this simplified case) to obtain rectified camera coordinates $[0.2, -1.5, 8.3, 1.0]^T$. Since $Z = 8.3 > 0$, the point lies in front of the camera.
3. Apply $P_{\text{rect}}^{(2)}$ with intrinsics $f_x = 700$, $f_y = 700$, $c_x = 600$, $c_y = 200$ and zero baseline offset:

$$
\mathbf{y} = \begin{bmatrix} 700 & 0 & 600 & 0 \\ 0 & 700 & 200 & 0 \\ 0 & 0 & 1 & 0 \end{bmatrix} \begin{bmatrix} 0.2 \\ -1.5 \\ 8.3 \\ 1.0 \end{bmatrix} = \begin{bmatrix} 700(0.2) + 600(8.3) \\ 700(-1.5) + 200(8.3) \\ 8.3 \end{bmatrix} = \begin{bmatrix} 140 + 4980 \\ -1050 + 1660 \\ 8.3 \end{bmatrix} = \begin{bmatrix} 5120 \\ 610 \\ 8.3 \end{bmatrix}
$$

4. De-homogenize by dividing by $z' = 8.3$:

$$
u = \frac{5120}{8.3} \approx 616.9 \approx 617, \qquad v = \frac{610}{8.3} \approx 73.5 \approx 73
$$

The 3D LiDAR point projects onto pixel $(617, 73)$ in camera 2's image.

## Practice Questions

**Q1.** Why cannot a 3D Velodyne LiDAR point be treated directly as a camera-frame coordinate, and what fixes this?
> **Answer:** The camera frame defines $X$ right, $Y$ down, $Z$ forward, whereas Velodyne defines $X$ forward, $Y$ left, $Z$ up, and the two sensors sit at different physical mounting poses. The extrinsic rigid-body transform $T_{\text{velo}}^{\text{cam}}$ rotates and translates LiDAR points into the reference camera frame.

**Q2.** Write the full KITTI projection equation and state the matrix shape of every factor.
> **Answer:** $\mathbf{y} = P_{\text{rect}}^{(2)} R_{\text{rect}}^{(0)} T_{\text{velo}}^{\text{cam}} \mathbf{x}_{\text{velo}}$, where $\mathbf{x}_{\text{velo}}$ is $4 \times 1$, $T_{\text{velo}}^{\text{cam}}$ is $4 \times 4$, $R_{\text{rect}}^{(0)}$ is $4 \times 4$, $P_{\text{rect}}^{(2)}$ is $3 \times 4$, and $\mathbf{y} = [u z, v z, z]^T$ is $3 \times 1$.

**Q3.** Why is computing $P_{\text{rect}}^{(2)} \mathbf{x}_{\text{velo}}$ first invalid in the KITTI calibration chain?
> **Answer:** Geometrically, it projects a point still expressed in LiDAR axes using camera intrinsics, skipping both extrinsic alignment and stereo rectification. Dimensionally, multiplying $3 \times 4$ by $4 \times 1$ produces a $3 \times 1$ vector, which can no longer be multiplied by the $4 \times 4$ matrices $T_{\text{velo}}^{\text{cam}}$ or $R_{\text{rect}}^{(0)}$.

**Q4.** Why must points with $Z \le 0$ be filtered before dividing by $z'$ to get $(u, v)$?
> **Answer:** Points with $Z = 0$ cause division by zero, and points with $Z < 0$ lie behind the camera yet still divide to finite $(u, v)$ pixel coordinates with inverted signs, creating false ghost projections onto the image.

**Q5.** Why does KITTI store three separate matrices ($T_{\text{velo}}^{\text{cam}}$, $R_{\text{rect}}^{(0)}$, $P_{\text{rect}}^{(2)} $) rather than one combined matrix?
> **Answer:** Each matrix reflects a distinct physical calibration stage: extrinsic LiDAR-to-camera mounting ($T_{\text{velo}}^{\text{cam}} $), stereo-rig coplanar rectification ($R_{\text{rect}}^{(0)} $), and per-camera intrinsics plus stereo baseline ($P_{\text{rect}}^{(2)} $), allowing reuse of $T$ and $R$ across all four cameras on the rig.

---

# KITTI Coordinate Frames and Calibration Chain

## Overview

KITTI's different sensors each use their own native coordinate convention, and these conventions do not agree with each other, so a rigid-body transform is required before a 3D LiDAR point can be meaningfully related to a 2D camera pixel.

| Sensor | X axis | Y axis | Z axis |
|---|---|---|---|
| Camera | Right | Down | Forward (optical axis) |
| LiDAR (Velodyne) | Forward | Left | Up |
| IMU/GPS | ISO vehicle coordinates | | |

Because camera and LiDAR disagree on which physical direction each axis points, LiDAR points cannot be treated as camera coordinates directly; they must first be transformed through a defined chain of matrices.

**Multi-sensor projection pipeline.** To project a 3D LiDAR point onto the 2D camera image: y = P_rect^(2) * R_rect^(0) * T_velo^cam * x_velo.

| Term | Shape | Role |
|---|---|---|
| x_velo = [X, Y, Z, 1]^T | 4x1 | Homogeneous 3D LiDAR point |
| T_velo^cam | 4x4 | Rigid body transform: rotates and translates the LiDAR point into the camera's coordinate frame |
| R_rect^(0) | 4x4 | Rectification matrix: aligns camera 0 to a common stereo plane shared across the camera rig |
| P_rect^(2) | 3x4 | Camera projection matrix: encodes intrinsics (focal length, principal point) plus the stereo baseline offset for camera 2 |
| y = [u*z, v*z, z]^T | 3x1 | Homogeneous image-plane result; dividing by z yields the actual pixel coordinates (u, v) |

**Step-by-step procedure:** start with the homogeneous LiDAR point x_velo = [X, Y, Z, 1]^T; multiply by T_velo^cam to get the point expressed in the camera's coordinate frame; multiply that result by R_rect^(0) to get rectified camera coordinates; multiply by P_rect^(2) to get the homogeneous image-plane result [u*z, v*z, z]^T; finally divide by z to recover the actual pixel coordinates (u, v).

**Critical trap: matrix multiplication order is strict.** The chain must be applied as P * R * T * x, in that order, reading right to left as T first, then R, then P. Applying P first is not just a style choice that happens to be wrong, it is a dimensional impossibility: P is a 3x4 matrix, and it cannot multiply a 4x1 homogeneous point directly in a way that produces a meaningful intermediate result without first going through the 4x4 transforms T and R, which keep the point in 4D homogeneous form until the final projection step. A student who writes P * x as the first step has made a dimensionally invalid error, not merely an unconventional one.

## Key Concepts

- The reason three separate matrices are needed, rather than one combined matrix, is that each one corrects for a different physical misalignment: T_velo^cam corrects for the LiDAR sensor's different physical mounting position and orientation relative to the camera; R_rect^(0) corrects for small misalignments between the actual camera 0 and an idealized common rectified stereo plane shared by the camera rig; P_rect^(2) then performs the actual perspective projection from 3D rectified camera coordinates down to a 2D pixel, incorporating that specific camera's intrinsics and its baseline offset within the stereo rig.
- The reason the point must remain in 4D homogeneous coordinates until the final 3x4 projection matrix is applied is specifically so that T and R, both 4x4 matrices representing rigid-body rotation and translation, can be applied to it; only the final P_rect^(2) step reduces dimensionality by actually projecting down into the 2D image plane.
- Dividing by z at the very end is what converts the result from scaled homogeneous image coordinates [u*z, v*z, z]^T into actual pixel coordinates (u, v); skipping this division step would leave the coordinates scaled by an arbitrary depth factor rather than giving usable pixel locations.

## Worked Examples

**Full worked projection example.** Given a LiDAR point x_velo = [5.0, 1.0, 0.5, 1.0]^T:

After applying T_velo^cam (an illustrative transform for this example): point in camera frame = [0.2, -1.5, 8.3, 1.0]^T.

After applying R_rect^(0) (illustrative, close to identity for this simplified case): rectified point = [0.2, -1.5, 8.3, 1.0]^T (unchanged in this simplified illustrative example, though in general R_rect^(0) does apply a small rotation).

After applying P_rect^(2), with illustrative intrinsics fx=700, fy=700, cx=600, cy=200: the projection computes P * [0.2, -1.5, 8.3, 1]^T, giving components proportional to [700*0.2 + 600*8.3, 700*(-1.5) + 200*8.3, 8.3] = [5114, 556, 8.3].

Dividing by z = 8.3: pixel coordinates (u, v) = (5114/8.3, 556/8.3), which rounds to approximately (616, 67).

This worked example demonstrates the full chain end to end: a 3D LiDAR point, expressed first in the LiDAR's own coordinate frame, is carried through the rigid-body transform into the camera's frame, then rectified, then projected and normalized by depth to land at a specific 2D pixel location.

## Practice Questions

**Q1.** Why can't a 3D LiDAR point be treated directly as a point in the camera's coordinate frame, and what fixes this?
> **Answer:** The LiDAR and camera sensors use entirely different coordinate axis conventions (for example, the camera's X axis points right while the LiDAR's X axis points forward, and the Z axis meanings differ as well), and they are also physically mounted at different positions and orientations on the vehicle. A rigid-body transform, T_velo^cam, is required to rotate and translate a LiDAR point from the LiDAR's native frame into the camera's native frame before any further processing (rectification, projection) can proceed correctly.

**Q2.** Write the full KITTI multi-sensor projection formula, and name the shape of each matrix or vector involved.
> **Answer:** y = P_rect^(2) * R_rect^(0) * T_velo^cam * x_velo. x_velo is a 4x1 homogeneous LiDAR point. T_velo^cam is a 4x4 rigid-body transform. R_rect^(0) is a 4x4 rectification matrix. P_rect^(2) is a 3x4 camera projection matrix. The result y is a 3x1 homogeneous image-plane point, [u*z, v*z, z]^T, which must be divided by z to recover actual pixel coordinates (u, v).

**Q3.** A student computes P_rect^(2) * x_velo as their first step in the KITTI projection pipeline. Explain precisely why this is wrong, beyond simply saying "wrong order."
> **Answer:** This is a dimensional error, not just a stylistic one. P_rect^(2) is a 3x4 matrix, and x_velo is a 4x1 homogeneous vector, so P_rect^(2) * x_velo is in fact dimensionally computable (3x4 times 4x1 gives a 3x1 result), but doing so skips the rigid-body transform (T_velo^cam) and the rectification step (R_rect^(0)) entirely, meaning the point is projected while still expressed in the LiDAR's native coordinate frame rather than the camera's rectified frame. The correct order, T first, then R, then P, keeps the point in 4D homogeneous form through both the rigid-body transform and rectification stages, and only reduces it to a 2D projection at the very last step, once it is correctly expressed in the camera's coordinate system.

**Q4.** What is the purpose of dividing by z at the end of the KITTI projection pipeline?
> **Answer:** The projection matrix P_rect^(2) produces a homogeneous result of the form [u*z, v*z, z]^T, where the actual pixel coordinates (u, v) are each scaled by the point's depth z. Dividing both of the first two components by z removes this depth scaling and recovers the true 2D pixel coordinates (u, v) where the 3D point actually appears in the image.

**Q5.** Why does the KITTI pipeline use three separate matrices (T, R, P) rather than one single combined transformation matrix?
> **Answer:** Each matrix corrects a distinct physical or geometric issue: T_velo^cam accounts for the LiDAR sensor's different physical mounting position and orientation relative to the camera; R_rect^(0) accounts for small misalignments between the actual camera 0 and an idealized common rectified stereo plane shared across the camera rig, which simplifies downstream stereo processing; and P_rect^(2) performs the actual 3D-to-2D perspective projection using that specific camera's own intrinsic parameters and its baseline offset within the stereo setup. Keeping these as separate matrices mirrors the distinct physical calibration steps (extrinsic sensor-to-sensor calibration, stereo rectification, and per-camera intrinsic calibration) that are measured independently during KITTI's sensor calibration process.

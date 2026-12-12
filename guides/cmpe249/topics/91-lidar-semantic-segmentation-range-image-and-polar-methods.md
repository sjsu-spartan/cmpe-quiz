# LiDAR Semantic Segmentation: Range-Image and Polar Methods

> **Final exam weight:** Module 2, light detection and ranging (LiDAR) Sensing Physics, 3D Segmentation and Panoptic Perception: **15% of the exam** (post-midterm), the instructor's figure. Topic: 3D representations and segmentation losses, about **5.0% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

## Overview

LiDAR semantic segmentation gives every LiDAR return a class label. Lecture 17 covers how methods get there by changing the representation of the point cloud so a 2D network can process it: the SqueezeSeg family and RangeNet++ project points into a range image, and PolarNet and Cylinder3D bin points on a polar or cylindrical grid. The tradeoffs (speed against projection artifacts, and Cartesian against polar occupancy) are the exam material. This topic follows the sensing topic (Part 90) and the 3D representation topic (Part 62), and it feeds the panoptic topic (Part 93), which adds instance identity on top of semantic labels.

## Key Concepts

- **What LiDAR perception can predict** (deck): the same sweep can be turned into object boxes (3D detection), a class for every point (semantic segmentation), semantic classes plus instance IDs (panoptic segmentation), or a free, occupied, or semantic label for every voxel (occupancy prediction).
- **Semantic segmentation task.**
  - One class per point: road, sidewalk, vehicle, vegetation, building, pole, pedestrian, and so on.
  - Good for free-space priors, map building, drivable surface, and static or dynamic scene masks.
  - It does not separate object instances and it cannot hallucinate occluded space.
- **Four canonical representations** (deck table) and their network bias:

| Representation | Layout | Network | Strength | Weakness |
| :--- | :--- | :--- | :--- | :--- |
| Range image | $H \times W$ image over azimuth and elevation | 2D CNN | Fast, preserves scan topology | Projection artifacts, density distortion |
| Voxel grid | Sparse 3D grid | 3D sparse CNN | True 3D locality | Memory and sparsity overhead |
| Pillar or BEV | Vertical columns collapsed to BEV | 2D CNN in BEV | Efficient, detection-friendly | Less vertical detail |
| Raw points | Set of points | PointNet or attention | Permutation-invariant, no quantization | Hard to scale to dense scenes |

- **SqueezeSeg recipe** (deck): project the LiDAR sweep into an image, run a 2D convolutional neural network (CNN) segmentation, then cluster the object points.
  1. Spherical projection maps each point $(x, y, z)$ to image coordinates $(\tilde\theta, \tilde\varphi)$ discretized by resolutions $\Delta\theta$ and $\Delta\varphi$.
  2. The input tensor is $H \times W \times C$ with $C \approx [\text{range}, x, y, z, \text{intensity}]$, so $C = 5$.
  3. A CNN encoder-decoder labels each pixel, with output $H \times W \times \#\text{classes}$.
  4. A conditional random field (CRF) or recurrent neural network (RNN) refinement encourages local consistency, and foreground points are clustered into objects.
  - In the deck's configuration, a Velodyne HDL-64E gives $H = 64$ vertical channels. Because the KITTI annotations cover the front view, only a $90^\circ$ sector is used, divided into 512 columns, so $W = 512$.
  - SqueezeSeg is derived from SqueezeNet, a lightweight CNN that matched AlexNet-level accuracy with about 50 times fewer parameters.
- **Range-view versus camera image-view** (deck table). These are different projections.

| Aspect | Spherical range view | LiDAR projected to camera image |
| :--- | :--- | :--- |
| Axes | LiDAR azimuth by elevation | Camera pixels after calibration |
| Coverage | 360 degrees for a full spinning LiDAR | Only the camera field of view |
| Density | One sample per laser firing, structured scan lines | Very sparse overlay on dense RGB |
| Use | LiDAR-only semantic segmentation | Camera-LiDAR fusion, depth supervision, point painting |
| Weakness | Discretization and boundary bleeding | Calibration sensitivity, missed non-camera points |

- **RangeNet++** (deck): projection plus point-space cleanup. The four steps are (A) transform the cloud into a range image, (B) run 2D fully convolutional segmentation (RangeNet53, inspired by Darknet53), (C) transfer the labels from 2D back to every original 3D point, and (D) clean up discretization and blur with a fast graphics processing unit (GPU) k-nearest neighbors (kNN) search over all points.
  - Core issue: multiple points can map to the same range-image pixel, and discretization and blur create label artifacts. Points that share a pixel get the same label after back-projection.
  - Compared with SqueezeSeg, RangeNet++ replaces the image-domain CRF with a GPU nearest-neighbor search acting directly on the full unordered point cloud, which recovers labels even for points not directly represented in the range image.
- **Polar and cylindrical grids** (deck). A spinning LiDAR samples angularly, so a polar grid fits the sensor better than a Cartesian one:

$$
\rho = \sqrt{x^2 + y^2}, \qquad \varphi = \mathrm{atan2}(y, x), \qquad z = z
$$

  - Benefits: more uniform occupancy under angular scanning, better far-range allocation than a Cartesian bird's-eye view (BEV), and a natural fit for spinning LiDAR.
  - PolarNet (CVPR 2020) uses a polar bird's-eye-view grid that balances points across cells, lets the CNN's receptive field follow the ring structure, and learns a fixed-length feature per cell with a simplified PointNet followed by max-pooling, with no quantization along $z$. The PolarNet and Cylinder3D family is listed for semantic segmentation.

### ELI5

A LiDAR scan is a cloud of dots, and ordinary image networks want a grid. SqueezeSeg unrolls the scan into a flat picture (laser number by angle), colors each pixel by what it is, and then maps the colors back to the dots. The catch is that several dots can land on one pixel, so RangeNet++ re-checks each dot's nearest neighbors in 3D to fix the edges. Polar grids slice the world like a pizza instead of a chessboard, because a spinning LiDAR already sees in rings.

## Worked Examples

**Range-image size.** With $H = 64$ and $W = 512$ the image has

$$
64 \times 512 = 32{,}768\text{ cells}, \qquad \frac{90^\circ}{512} \approx 0.176^\circ\text{ per column}
$$

If a front-sector sweep has $N = 100{,}000$ points, the average is $100{,}000/32{,}768 \approx 3.05$ points per cell. This is why several points share a pixel and RangeNet++ needs the 3D kNN cleanup.

**Input tensor size.** SqueezeSeg's input holds $64 \times 512 \times 5 = 163{,}840$ values per frame (a stack of range, $x$, $y$, $z$, and intensity channels).

**Cartesian versus polar occupancy.** In a Cartesian BEV with $0.2\text{ m}$ cells, a cell at range $40\text{ m}$ covers area $0.04\text{ m}^2$ whatever its range, but the LiDAR returns per cell fall steeply with range, so far cells are mostly empty. In a polar grid the cell grows with range, so points per cell stay more even. This is the deck's reason that polar grids give more uniform occupancy.

**Polar coordinates.** A point at $(x, y) = (3, 4)\text{ m}$ has $\rho = \sqrt{9 + 16} = 5\text{ m}$ and $\varphi = \mathrm{atan2}(4, 3) \approx 53.1^\circ$.

## Practice Questions

**Q1.** Describe the SqueezeSeg pipeline from point cloud to labeled objects, including the input tensor.

> **Answer:** Spherical projection turns the point cloud into an $H \times W \times C$ range image with $C \approx 5$ channels (range, $x$, $y$, $z$, intensity). A CNN encoder-decoder predicts a class per pixel, a CRF or RNN refines local consistency, and the foreground points are clustered into objects.

**Q2.** Explain what a range-view projection is and how it differs from projecting LiDAR into a camera image.

> **Answer:** A range view uses LiDAR azimuth and elevation as the image axes, so a full spinning LiDAR covers 360 degrees with structured scan lines. A camera projection uses calibrated camera pixels, covers only the camera field of view, and gives a very sparse overlay on dense RGB. The first is used for LiDAR-only segmentation, the second for fusion, depth supervision, and point painting.

**Q3.** What problem does RangeNet++ solve that SqueezeSeg's image-domain CRF leaves open, and how?

> **Answer:** Multiple points can map to the same range-image pixel, and discretization and blur create artifacts after the labels return to 3D. RangeNet++ transfers the 2D labels to all original points and cleans them up with a GPU kNN search directly on the unordered point cloud, which also recovers labels for points not represented in the range image.

**Q4.** Why does a polar grid suit a spinning LiDAR better than a Cartesian BEV grid?

> **Answer:** A spinning LiDAR samples angularly, so point density falls with range. A polar grid has cells that grow with range, which gives more uniform occupancy and better far-range allocation than fixed Cartesian cells, and it matches the ring structure of the sensor.

**Q5.** List the four canonical point-cloud representations with the network type each pairs with, and name one weakness of each.

> **Answer:** Range image with a 2D CNN (projection artifacts and density distortion). Voxel grid with a 3D sparse CNN (memory and sparsity overhead). Pillar or BEV with a 2D CNN in BEV (less vertical detail). Raw points with PointNet or attention (hard to scale to dense scenes).

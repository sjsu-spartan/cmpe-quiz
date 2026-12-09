# Camera Depth Bins and Lifting to BEV

> **Final exam weight:** Module 5, Multi-Camera 3D Perception and 3D Occupancy Networks: **15% of the exam** (post-midterm), the instructor's figure. Topic: Multi-camera BEV paradigms, about **7.5% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M5 | phase=post | topic="Multi-camera BEV paradigms" | weight=15.0% -->

## Overview

Unlike LiDAR, which directly measures 3D range, a single camera pixel specifies a viewing direction (ray) without telling how far away the observed surface lies. To construct a bird's-eye-view (BEV) grid from surround cameras, a camera perception pipeline must lift 2D image features into 3D space.

A foundational approach to camera-to-BEV lifting replaces single-value depth regression with a categorical probability distribution over discrete depth bins along each camera ray. Distributing a pixel's feature across multiple depth hypotheses lets an uncertain pixel preserve several plausible distances instead of committing to one hard (and potentially wrong) BEV cell. Around this view-transformation problem, several canonical architectures take different strategies to move from image-view ($UV $) coordinates to BEV ($XZ$/ground-plane) coordinates: Lift-Splat-Shoot (LSS), Pyramid Occupancy Networks (PON), View Parsing Network (VPN), and PanopticBEV.

## Key Concepts

- **Categorical depth distribution:** Instead of regressing one scalar depth per pixel, the network predicts a logit $z_k$ for each predefined depth bin $d_k$ (for example, $2, 4, 6, 8\text{ m} $) and normalizes via softmax:

$$p(d_k \mid I, u, v) = \mathrm{softmax}_k(z_k) = \frac{e^{z_k}}{\sum_j e^{z_j}}, \qquad \sum_k p(d_k \mid I, u, v) = 1$$

- **Distributing features along a ray:** Rather than placing a pixel feature at a single hard depth, the feature vector $\mathbf{f}_{u,v}$ is weighted by $p(d_k \mid I, u, v)$ across all bins $k$ along its ray ($\mathbf{f}_{u,v,k} = p(d_k \mid I, u, v)\,\mathbf{f}_{u,v} $), preserving uncertainty over multiple depth hypotheses.
- **Lift-Splat-Shoot (LSS):** First **lifts** each camera's 2D feature map into a 3D frustum of depth-weighted features of shape $H \times W \times D \times C$, then **splats** the frustums from all cameras into a unified rasterized BEV grid via pooling (such as sum pooling inside each BEV pillar).
- **Pyramid Occupancy Networks (PON):** Collapses the vertical dimension of the image feature map into bottleneck features, applies a 1D convolution along the horizontal axis to map image columns toward depth, and resamples the result into the BEV frame using camera calibration parameters.
- **DenseTransformer view transform:** Crops the feature map to a fixed height, reduces channels with convolution, batch normalization, and ReLU, flattens channels and height together, applies a 1D convolution (`fc`, acting as a per-column dense layer) that maps perspective $UV$ features to $UZ$ features, and resamples into the BEV grid using camera calibration.
- **View Parsing Network (VPN):** Uses a multilayer perceptron (MLP) to relate spatial positions in the flattened image-view feature map directly to positions in the flattened BEV feature map, trained using cross-view annotated data from simulators such as House3D and CARLA.
- **PanopticBEV:** Uses a modified EfficientDet backbone producing multi-scale features at strides $4, 8, 16$, and $32$. Each stride level is transformed to BEV by a dense transformer module, and parallel semantic and instance heads feed an adaptive panoptic fusion module.

### ELI5: A Camera Pixel Votes for Many Distances

A camera pixel says "something lies in this direction," without saying how far away it is. A depth-bin distribution lets that pixel split its vote across several candidate distances along its ray, giving the largest weight to the most likely distances. Lifting places those weighted votes into a 3D frustum, and splatting aggregates votes from all cameras onto the ground-plane BEV grid.

## Worked Examples

### Softmax Depth Distribution, Expected Depth, and Feature Weighting

Suppose a pixel at $(u, v)$ predicts logits $\mathbf{z} = [1.0, 2.0, 0.5]$ over three depth bins located at $d = [2, 4, 6]\text{ m}$.

1. **Compute exponentials and partition sum:**

$$e^{1.0} \approx 2.7183, \qquad e^{2.0} \approx 7.3891, \qquad e^{0.5} \approx 1.6487$$

$$Z = 2.7183 + 7.3891 + 1.6487 = 11.7561$$

2. **Compute normalized depth probabilities:**

$$p(2\text{ m}) = \frac{2.7183}{11.7561} \approx 0.2312, \qquad p(4\text{ m}) = \frac{7.3891}{11.7561} \approx 0.6285, \qquad p(6\text{ m}) = \frac{1.6487}{11.7561} \approx 0.1402$$

   The probabilities sum to $0.2312 + 0.6285 + 0.1402 = 1.000$. The most likely depth bin is $4\text{ m}$ ($p = 0.6285 $).

3. **Compute expected depth:**

$$\mathbb{E}[d] = \sum_{k=1}^{3} p_k d_k = 0.2312(2) + 0.6285(4) + 0.1402(6) = 0.4624 + 2.5140 + 0.8412 = 3.8176\text{ m} \approx 3.82\text{ m}$$

4. **Interpret feature lifting:** In LSS, the pixel's feature vector $\mathbf{f}_{u,v}$ contributes $62.85\%$ of its weight at $4\text{ m}$, $23.12\%$ at $2\text{ m}$, and $14.02\%$ at $6\text{ m}$. Unlike hard argmax regression (which would discard the $2\text{ m}$ and $6\text{ m}$ hypotheses entirely), soft weighting propagates uncertainty cleanly into the BEV grid and remains differentiable end-to-end.

## Practice Questions

**Q1.** Explain what distributing a pixel feature across discrete depth bins along its ray achieves compared to predicting a single scalar depth per pixel.

> **Answer:** Predicting a single scalar depth makes a hard placement decision: if the depth estimate is wrong, the pixel's feature lands in the wrong BEV cell and leaves the true cell empty. A softmax distribution over depth bins preserves multiple depth hypotheses weighted by confidence, allowing uncertain pixels to contribute across plausible distances while keeping the view transform differentiable during end-to-end training.

**Q2.** What do the softmax probabilities over depth bins and the expected depth tell you about a pixel, and how does the expected depth differ from the most likely bin?

> **Answer:** Softmax gives positive weights that sum to $1$, with the largest logit getting the largest weight (the most likely bin). The expected depth is the probability-weighted average of the bin depths, so other bins with nonzero weight pull it away from the most likely bin and it can fall between bins.

**Q3.** Compare the first geometric transformation step of Pyramid Occupancy Networks (PON) against that of Lift-Splat-Shoot (LSS).

> **Answer:** PON first compresses the vertical axis of the image feature map into bottleneck features, applies a 1D convolution along the horizontal axis, and resamples to BEV using camera calibration. LSS does the opposite along depth: it expands each 2D image pixel along a 3D depth frustum weighted by its predicted depth-bin distribution, then splats all camera frustums into the BEV grid.

**Q4.** Contrast how VPN, PON, and LSS bridge the gap between perspective camera features and the BEV grid.

> **Answer:** VPN learns a purely data-driven MLP mapping between flattened image-view positions and flattened BEV positions (trained with cross-view simulator data such as House3D and CARLA). PON collapses the vertical image dimension, maps columns along depth with a 1D convolution, and resamples into BEV using camera calibration. LSS predicts an explicit per-pixel depth-bin distribution to lift features into 3D frustums via camera geometry and splats them onto the BEV grid.

**Q5.** In the DenseTransformer view-transformation module, what does the flattened 1D convolution (`fc`) map, and why does it act like a dense layer?

> **Answer:** After cropping the image feature map to a fixed height and flattening the channel and height dimensions, the 1D convolution (`fc`, with kernel width $1 $) maps perspective $UV$ column features to depth-indexed $UZ$ features before calibration-based BEV resampling. Applying a $1 \times 1$ convolution over flattened channel-by-height vectors acts as a fully connected (dense) linear projection independently at every horizontal image column.

---

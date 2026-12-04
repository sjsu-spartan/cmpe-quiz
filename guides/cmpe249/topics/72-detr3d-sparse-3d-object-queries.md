# DETR3D: Sparse 3D Object Queries

> **Final exam weight:** Module 5, Multi-Camera 3D Perception and 3D Occupancy Networks: **15% of the exam** (post-midterm), the instructor's figure. Topic: Multi-camera BEV paradigms, about **7.5% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

## Overview

Camera-only 3D object detection architectures fall into three primary families: depth-lifted BEV grids (such as BEVDet and BEVDepth), dense BEV query transformers (such as BEVFormer), and sparse object-centric query detectors (such as DETR3D, PETR, StreamPETR, and Sparse4D). DETR3D carries the end-to-end set-prediction paradigm of 2D DETR directly into 3D multi-camera space.

Rather than lifting every image pixel into a dense 3D frustum or maintaining tens of thousands of dense BEV grid queries, DETR3D maintains a fixed sparse set of learnable 3D object queries (commonly $N = 900$). Each query predicts a 3D reference point in the ego frame, projects that point into all camera views using known calibration matrices, samples 2D multi-scale image features at the projected pixels, and iteratively refines its 3D bounding box through a Transformer decoder. Combined with one-to-one Hungarian matching during training, this design removes dense BEV grids, 3D anchor boxes, and Non-Maximum Suppression (NMS).

## Key Concepts

- **3D bounding box parameterization.** A 3D detection target vector groups five physical quantities:

$$\mathbf{b} = (x, y, z,\; w, l, h,\; \sin\theta, \cos\theta,\; v_x, v_y,\; c)$$

  where $(x, y, z)$ is the 3D center, $(w, l, h)$ is extent, $(\sin\theta, \cos\theta)$ encodes yaw orientation continuously to avoid the $\pm\pi$ wraparound discontinuity, $(v_x, v_y)$ represents horizontal velocity (motion), and $c$ is the semantic class. In camera-only detection, depth estimation errors primarily degrade translation $(x, y, z)$ and velocity $(v_x, v_y)$.
- **Dense heatmap assignment versus sparse query assignment.**
  - **Dense detectors (e.g., CenterPoint):** Predict a dense BEV center heatmap supervised with focal loss plus an $L_1$ box regression term near object centers:

$$\mathcal{L}_{\text{dense}} = \mathcal{L}_{\text{focal}}(H, \hat{H}) + \lambda_1 \mathcal{L}_1(b, \hat{b})$$

    Because many neighboring grid cells activate around each object, dense detectors decode top-$K$ peaks and rely on NMS to remove duplicates.
  - **Query-based detectors (e.g., DETR3D):** Maintain a fixed sparse set of $N$ learnable object queries and assign each ground-truth object to exactly one query via one-to-one Hungarian matching ($\sigma^*$). Unmatched queries are trained as "no-object," removing the need for anchor boxes and NMS.
- **Three camera-only families and their primary risks.**
  - **Depth-lifted BEV (BEVDet, BEVDepth):** Explicit per-pixel depth distribution; primary risk is depth discretization and lifting error.
  - **BEV query transformer (BEVFormer):** Metric grid with spatial cross-attention; primary risk is dense query compute and memory cost.
  - **Object-centric queries (DETR3D, PETR, StreamPETR, Sparse4D):** Sparse 3D reference points or 3D position embeddings; primary risk is query initialization and reference-point accuracy.
  - No family eliminates projective depth ambiguity; each chooses where in the pipeline to represent and resolve it.
- **Per-query 3D reference point.** DETR3D maintains a learnable query embedding table of shape $(N_q, C)$ (for example, $N_q = 900$). For each query $\mathbf{q}_i$, a linear/MLP head predicts a 3D reference point $\mathbf{c}_i = (x_i, y_i, z_i)$ in the ego vehicle's 3D coordinate system. In typical implementations, predicted coordinates are stored in normalized $[0, 1]^3$ form with tensor shape $(B, N_q, 3)$ and rescaled to metric ego-frame scene bounds before camera projection.
- **Top-down camera projection and feature sampling.** Instead of back-projecting every image pixel into 3D, DETR3D reverses the flow and projects each sparse 3D reference point into camera $k$ using camera intrinsics $\mathbf{K}_k$ and the ego-to-camera extrinsic transform $\mathbf{T}_{\text{ego}\to\text{cam}_k}$:

$$\begin{bmatrix} u \\ v \\ w \end{bmatrix} = \mathbf{K}_k \, \mathbf{T}_{\text{ego}\to\text{cam}_k} \begin{bmatrix} x_i \\ y_i \\ z_i \\ 1 \end{bmatrix}, \qquad u' = \frac{u}{w}, \qquad v' = \frac{v}{w}$$

  Bilinear sampling then extracts the 2D multi-scale image feature at the projected pixel coordinate: $\mathbf{f}_{i,k} = \mathbf{F}_k(u', v')$.
- **Multi-view aggregation.** When a 3D reference point projects inside the image bounds of multiple overlapping cameras (valid views with $w > 0$), the sampled feature vectors $\mathbf{f}_{i,k}$ are averaged or summed across valid cameras into a single feature vector $\mathbf{f}_i$ for query $\mathbf{q}_i$.
- **Iterative decoder refinement.** Across decoder layers $t = 0, \dots, L-1$, each query updates its representation using its previous state and the features sampled at its projected reference point $\pi(\mathbf{q}_i^{(t)})$:

$$\mathbf{q}_i^{(t+1)} = \operatorname{Decoder}\!\left(\mathbf{q}_i^{(t)},\; \operatorname{Sample}\!\left(\mathbf{F}^{\text{cam}},\; \pi(\mathbf{q}_i^{(t)})\right)\right)$$

  Each updated query predicts an updated 3D reference point and refined 3D box parameters for the next layer.
- **Projective ray ambiguity and reference-point risk.** Because a single camera pixel fixes only a 3D ray and not metric depth, a query must infer depth from 2D appearance cues and multi-view overlap. If a query's predicted 3D reference point $\mathbf{c}_i$ is inaccurate, its 2D projection lands outside the target object on road or sky, providing uninformative features to the decoder update.

### ELI5

A DETR3D query is a learned hypothesis that an object might sit at a particular 3D spot around the car. Instead of turning every camera pixel into a 3D cloud, DETR3D takes each 3D guess, checks which pixel it lands on in each camera photo, and reads the image feature at that exact pixel. If the pixel looks like a vehicle, the decoder refines the 3D guess and checks again in the next layer. If the initial guess was far off, the projected pixel lands on empty road or sky, giving the decoder poor visual evidence.

## Worked Examples

**Example 1: Pinhole projection of a 3D reference point and ray ambiguity.** Suppose camera $k$ has an image resolution of $1600 \times 900$, identity extrinsics ($\mathbf{T}_{\text{ego}\to\text{cam}_k} = \mathbf{I}$), and intrinsic matrix:

$$\mathbf{K} = \begin{bmatrix} 1000 & 0 & 800 \\ 0 & 1000 & 450 \\ 0 & 0 & 1 \end{bmatrix}$$

For a query reference point at $(x, y, z) = (2.0, 1.0, 10.0)\text{ m}$:
- Homogeneous projection:
  - $u = 1000(2.0) + 800(10.0) = 10{,}000$
  - $v = 1000(1.0) + 450(10.0) = 5{,}500$
  - $w = 10.0$
- Perspective divide: $u' = 10{,}000 / 10.0 = 1000$, $v' = 5{,}500 / 10.0 = 550$.
- Since $0 \le 1000 < 1600$, $0 \le 550 < 900$, and $w > 0$, the point lies inside the image and samples $\mathbf{F}_k(1000, 550)$.
- **Ray ambiguity check:** A second point twice as far along the same ray, $(4.0, 2.0, 20.0)\text{ m}$, produces $u = 20{,}000$, $v = 11{,}000$, $w = 20.0$, which divides to the exact same pixel $(u', v') = (1000, 550)$. Thus, a single projected pixel cannot uniquely determine depth along the ray.

**Example 2: Sparse versus dense projection count.** Consider a $6$-camera surround rig:
- **DETR3D ($N = 900$ sparse object queries):** $900 \times 6 = 5{,}400$ query-to-camera projections per decoder layer.
- **Dense $200 \times 200$ BEV grid ($40{,}000$ grid queries, 1 point per cell):** $40{,}000 \times 6 = 240{,}000$ projections per layer.
- **Ratio:** $240{,}000 / 5{,}400 \approx 44.4\times$ fewer projections for DETR3D.

This count isolates geometric projection operations only; total runtime and accuracy also depend on multi-scale sampling, self-attention cost, feature resolution, and decoder depth.

## Practice Questions

**Q1.** Why does DETR3D project sparse 3D reference points into 2D image features instead of lifting every 2D image pixel into 3D space?

> **Answer:** Lifting every image pixel across multiple high-resolution cameras and discrete depth bins creates a massive 3D frustum tensor and dense BEV grid, incurring heavy memory and compute overhead and exposing the detector to discrete depth-bin quantization errors. DETR3D reverses the geometric flow by allocating computation only to a small fixed set of $N$ 3D reference points (such as $900$), projecting them into 2D images via known camera calibration and sampling features directly without constructing a dense BEV grid.

**Q2.** Given $\mathbf{K} = \begin{bmatrix} 1000 & 0 & 800 \\ 0 & 1000 & 450 \\ 0 & 0 & 1 \end{bmatrix}$ and camera-frame point $(2.0, 1.0, 10.0)\text{ m}$, compute $(u', v')$ and explain how the perspective divide $w$ demonstrates monocular ray ambiguity.

> **Answer:** Computing $\mathbf{K}[2, 1, 10]^\top$ gives $u = 10{,}000$, $v = 5{,}500$, and $w = 10$, so $(u', v') = (1000, 550)$. Dividing by depth $w$ makes the projected pixel invariant to any positive scaling $(\alpha x, \alpha y, \alpha z)$ of the 3D point (for instance, $(4.0, 2.0, 20.0)\text{ m}$ also projects to $(1000, 550)$). Because all points along the same ray map to the same pixel, a single camera view constrains the ray direction but leaves depth ambiguous.

**Q3.** Explain why query initialization and reference-point accuracy are the primary architectural risks for object-centric query detectors like DETR3D.

> **Answer:** DETR3D samples 2D image features strictly at the projected pixel coordinates of each query's predicted 3D reference point. If a query's initial or intermediate 3D reference point is displaced from the true object (especially along the ambiguous camera depth ray), the projection misses the object's 2D silhouette and samples irrelevant background features from the road or sky, depriving the decoder of the visual cues needed to correct the box.

**Q4.** Compare how a dense CenterPoint-style BEV detector and DETR3D assign training targets and handle duplicate detections.

> **Answer:** A dense CenterPoint-style detector supervises a 2D BEV heatmap near object centers using focal loss plus an $L_1$ box regression term. Because multiple adjacent grid cells fire on the same object, inference decodes top-$K$ peaks and applies NMS to suppress overlapping duplicates. DETR3D instead uses a fixed sparse set of queries paired one-to-one with ground-truth objects via Hungarian matching; all unmatched queries are supervised as "no-object," training the model not to emit duplicate boxes and eliminating the need for NMS.

**Q5.** Compare the number of query-to-camera projections per layer for DETR3D ($900$ queries, $6$ cameras) versus a dense $200 \times 200$ BEV grid ($6$ cameras), and state two important factors this projection count omits.

> **Answer:** DETR3D performs $900 \times 6 = 5{,}400$ projections per layer, while a $200 \times 200$ dense BEV grid performs $40{,}000 \times 6 = 240{,}000$ projections (about $44.4\times$ more). However, counting projections alone omits (1) the cost of multi-scale bilinear sampling, query self-attention ($O(N_q^2)$), and backbone feature extraction, and (2) downstream detection accuracy and recall (for example, dense BEV grids can also serve dense tasks like BEV segmentation directly).

---

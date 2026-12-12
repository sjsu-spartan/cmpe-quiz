# Camera Perception: the CNN Detector Era (Two-Stage, One-Stage, Segmentation)

> **Final exam weight:** this topic is not named in the instructor's final-exam outline, so it carries no stated weight. It is kept for cumulative review.

## Overview

By 2016, real-time object detection and semantic segmentation had matured enough to deploy inside autonomous vehicle (AV) perception stacks. During this convolutional neural network (CNN) detector era, camera perception bifurcated into two primary architectural families: two-stage detectors and one-stage detectors, alongside dense pixel-wise segmentation models.

Two-stage detectors, exemplified by the Regions with Convolutional Neural Networks (R-CNN) lineage (R-CNN, Fast R-CNN, Faster R-CNN), prioritize high localization and classification accuracy by first generating candidate region proposals and then classifying and refining each region. They became standard choices for safety-critical road classes such as vehicles, pedestrians, and traffic signs. One-stage detectors, including You Only Look Once (YOLO), Single Shot MultiBox Detector (SSD), and RetinaNet, eliminate the separate region-proposal stage and predict class probabilities and bounding boxes directly from dense feature maps. Because real-time latency is their primary design objective, one-stage detectors fit embedded automotive compute budgets more naturally than heavier two-stage pipelines.

Despite steady accuracy gains, both families share a structural limitation: 2D CNN detectors operate in, and output predictions within, the 2D image plane. Image-plane boxes lack direct metric depth, physical dimensions, and road-plane coordinates needed by downstream planning. In addition, when a vehicle mounts multiple cameras, running an independent 2D detector per camera and fusing boxes afterward is brittle because there is no shared 3D coordinate frame to reconcile occlusions, perspective distortion, or overlapping detections across camera seams.

The core engineering takeaway from the CNN detector era is that accurate 2D perception is necessary but not sufficient for autonomous driving. Safe driving decisions also require metric 3D spatial reasoning, temporal consistency across consecutive frames (tracking identity and motion over time), and multi-agent interaction reasoning. Recognizing these gaps drove the field toward bird's-eye-view (BEV) representations, 3D object detection, and unified multi-camera perception architectures.

## Key Concepts

- **2016 deployment milestone:** Real-time CNN object detection and segmentation reached sufficient speed and accuracy to run inside practical autonomous driving perception stacks.
- **Two-stage detectors:** The R-CNN, Fast R-CNN, and Faster R-CNN lineage generates region proposals first and refines each proposal in a second stage, favoring high accuracy on vehicles, pedestrians, and signs.
- **One-stage detectors:** Architectures such as YOLO, SSD, and RetinaNet skip explicit region proposals and predict boxes densely in one pass, prioritizing real-time throughput for embedded autonomy.
- **Semantic segmentation:** Pixel-level CNN classifiers complement box detectors by labeling drivable road surfaces, lane markings, curbs, and amorphous obstacles that bounding boxes represent poorly.
- **Image-plane limitation:** 2D bounding boxes live in pixel coordinates $(u, v, w, h)$ rather than metric 3D coordinates $(x, y, z)$, making distance, physical extent, and clearance hard to infer reliably.
- **Brittle per-camera fusion:** Detecting independently in each 2D camera view and merging boxes post hoc fails at camera boundaries, under partial occlusion, or when projection errors cause duplicate or dropped tracks.
- **Necessary but not sufficient:** High 2D detection accuracy alone cannot support driving decisions; planning also depends on metric 3D geometry, temporal consistency across frames, and interaction reasoning among road agents.

### ELI5

Before 2016, a camera could not reliably spot cars and people fast enough for a real vehicle. By 2016, neural detectors could. Two-stage detectors first propose regions and then check each one, which is accurate. One-stage detectors, like YOLO, look at the whole image in one pass, which is faster. Both draw boxes on a flat photo, so they do not know how far away something is. A small car nearby and a big van far away can give the same box height. Driving also needs real 3D distances, tracking over time, and how other road users interact.

## Worked Examples

**Perspective depth ambiguity in 2D image-plane boxes.** Under a pinhole camera model with focal length $f = 1000\text{ px}$, an object of true physical height $H$ at longitudinal distance $Z$ projects to pixel height:

$$
h = \frac{f H}{Z}
$$

Compare a compact car ($H_1 = 1.5\text{ m} $) at $Z_1 = 30\text{ m}$ and a delivery van ($H_2 = 3.0\text{ m} $) at $Z_2 = 60\text{ m}$:

$$
h_1 = \frac{1000 \times 1.5}{30} = 50\text{ px}, \qquad h_2 = \frac{1000 \times 3.0}{60} = 50\text{ px}
$$

Both vehicles produce identical $50\text{ px}$ 2D bounding-box heights despite differing by $30\text{ m}$ in true distance. A pure 2D detector therefore cannot uniquely determine metric 3D distance from box size alone without extra geometric or multi-view priors.

**Multi-camera detection seam duplication.** Suppose a front-wide camera and a front-left camera overlap across a $15^\circ$ horizontal sector and each runs an independent 2D detector. A pedestrian standing near the overlap boundary is detected with a $6\text{ px}$ horizontal localization jitter in each view. When each 2D box is independently projected onto a flat ground plane at $25\text{ m}$, opposing projection errors can separate the two 3D estimates by more than a meter, causing a naive post-hoc fusion tracker to spawn two distinct pedestrian tracks instead of one.

## Practice Questions

**Q1.** Why did 2016 mark an inflection point for camera-based autonomous vehicle perception?

> **Answer:** By 2016, CNN-based real-time object detection and semantic segmentation reached practical speed and accuracy levels for vehicle deployment, moving camera perception from offline research prototypes into operational AV stacks.

**Q2.** Contrast the design priorities and architectural structure of two-stage detectors versus one-stage detectors.

> **Answer:** Two-stage detectors (such as R-CNN, Fast R-CNN, and Faster R-CNN) generate candidate region proposals first and then classify and refine each proposal, prioritizing high accuracy on vehicles, pedestrians, and traffic signs. One-stage detectors (such as YOLO, SSD, and RetinaNet) predict classes and boxes directly on dense feature maps without a proposal stage, prioritizing real-time latency for embedded automotive compute.

**Q3.** Even if a 2D CNN detector achieves near-perfect mean average precision (mAP) on vehicles and pedestrians, why is it still insufficient for autonomous driving decisions?

> **Answer:** Accurate 2D perception is necessary but not sufficient because driving decisions require metric 3D spatial understanding (true distances and physical extents), temporal consistency across frames (stable object identity and velocity), and interaction reasoning (predicting how agents respond to one another). None of these are provided by single-frame 2D bounding boxes alone.

**Q4.** Why is per-camera 2D detect-then-fuse brittle in multi-camera AV suites?

> **Answer:** Each camera detector operates solely in its own 2D image plane without a shared 3D coordinate frame. When objects span camera seams, experience partial occlusion, or incur small pixel errors that amplify during ground-plane projection, post-hoc box matching easily produces duplicate tracks, missed associations, or inconsistent 3D positions.

**Q5.** Why does camera perception during the CNN detector era pair semantic segmentation alongside 2D bounding-box detectors?

> **Answer:** Bounding boxes suit discrete countable agents (vehicles, pedestrians, signs), whereas amorphous scene elements such as drivable road surfaces, sidewalks, curbs, and lane regions cannot be captured tightly by axis-aligned rectangles and require dense pixel-level segmentation.

---

# Detection Metrics Across KITTI, nuScenes, and Waymo

> **Final exam weight:** Module 3, 3D LiDAR Object Detection and Multi-Benchmark Evaluation: **15% of the exam** (post-midterm), the instructor's figure. Topic: 3D detection benchmarks and metrics, about **7.5% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M3 | phase=post | topic="3D detection benchmarks and metrics" | weight=15.0% -->

## Overview

A 3D detector's reported accuracy depends heavily on how predictions are matched to ground truth and how localization, orientation, and velocity errors are weighted. The three standard autonomous-driving benchmarks (KITTI, nuScenes, and Waymo Open Dataset) evaluate fundamentally different criteria and use distinct LiDAR and camera sensor suites. Comparing numbers across benchmarks or checkpoints without verifying both the matching rule and the dataset split leads to invalid conclusions.

## Key Concepts

- **KITTI 3D detection benchmark.** Evaluates $\text{AP}_{3\text{D}}$ using strict 3D IoU matching: $\text{IoU} \ge 0.7$ for cars and $\text{IoU} \ge 0.5$ for pedestrians and cyclists. Results are partitioned into Easy, Moderate, and Hard difficulty tiers and integrated over $40$ recall positions ($\text{R40} $). KITTI emphasizes tight 3D box localization on a relatively small, mature benchmark.
- **nuScenes matching rule.** Rather than 3D IoU, nuScenes matches predictions to ground truth using 2D BEV center distance across four thresholds ($0.5\text{ m}, 1\text{ m}, 2\text{ m}, 4\text{ m} $), averaged over $10$ object classes to compute $\text{mAP}$.
- **nuScenes Detection Score (NDS).** Because center-distance $\text{mAP}$ ignores box size, orientation, velocity, and attributes, nuScenes pairs $\text{mAP}$ with five mean True Positive ($\text{mTP} $) error metrics: Average Translation Error ($\text{ATE} $), Scale ($\text{ASE} $), Orientation ($\text{AOE} $), Velocity ($\text{AVE} $), and Attribute ($\text{AAE} $):

$$
\text{NDS} = \frac{1}{10} \left[ 5 \cdot \text{mAP} + \sum_{\text{mTP} \in \mathbb{TP}} \bigl(1 - \min(1, \text{mTP})\bigr) \right]
$$

  The $\text{mAP}$ term carries $5/10$ (half) of the total score, and each of the five error metrics carries $1/10$.
- **Penalty for missing velocity or attributes.** Any detector that does not predict velocity or attributes incurs the worst-case clipped error ($\min(1, \text{mTP}) = 1$, contributing $0$ to the sum) on $\text{AVE}$ and $\text{AAE}$. Its $\text{NDS}$ therefore drops sharply below its $\text{mAP}$ even if its box detection recall is strong.
- **Waymo Open Dataset metrics.** Reports 3D $\text{mAP}$ and **$\text{mAPH}$**, where $\text{mAPH}$ weights each true positive by its heading accuracy (penalizing $180^\circ$ flips and yaw errors), broken down by difficulty levels $\text{L1}$ (well-observed objects) and $\text{L2}$ (all objects including sparse/hard cases).
- **Segmentation and depth metrics.** Semantic segmentation uses mean Intersection over Union:

$$
\text{mIoU} = \frac{1}{C} \sum_{c=1}^{C} \frac{\text{TP}_c}{\text{TP}_c + \text{FP}_c + \text{FN}_c}
$$

  Monocular and multi-view depth estimation use Absolute Relative Error ($\text{AbsRel} $) and threshold accuracy ($\delta < 1.25 $):

$$
\text{AbsRel} = \frac{1}{N} \sum_{i=1}^{N} \frac{\lvert \hat{d}_i - d_i \rvert}{d_i}, \qquad \delta_1 = \text{fraction of pixels with } \max\!\left(\frac{\hat{d}_i}{d_i}, \frac{d_i}{\hat{d}_i}\right) < 1.25
$$

- **Benchmark sensor suites:**
  - **nuScenes** (standard multi-camera 3D benchmark): one $32$-beam HDL-32E spinning LiDAR at $20\text{ Hz}$ and $6$ surround cameras at $12\text{ Hz}$.
  - **Waymo Open Dataset**: one $64$-beam mid-range top LiDAR at $10\text{ Hz}$, four short-range LiDARs, and $5$ cameras (front camera resolution $1920 \times 1280 $).
- **Pitfall: matcher mismatch.** Evaluating the exact same detector checkpoint under a strict 3D IoU threshold versus a BEV center-distance matcher can produce drastically different AP values (for instance, a checkpoint with modest size/yaw noise can score near zero at 3D IoU $0.5$ while achieving $0.27+$ AP under center-distance matching). Always state the matching rule alongside AP.
- **Pitfall: split-name confusion in evaluation frameworks.** In toolkits such as MMDetection3D, running the `test` evaluation command on nuScenes frequently evaluates on the $6,019$-frame validation split (`val`) rather than the held-out online test server. Always verify the dataset split configured in the evaluation config before comparing against published test-set tables.

### ELI5: the same predicted boxes earn different scores under different rules

A predicted car box that is shifted slightly or rotated by a few degrees can fail a strict $0.7$ 3D IoU check and count as a miss on KITTI, yet easily pass a $2\text{ m}$ center-distance check on nuScenes. Because the ruler changes what counts as a hit, a detection score is meaningless without stating the matching rule.

## Worked Examples

**Computing nuScenes NDS.** Suppose a detector achieves $\text{mAP} = 0.50$ with true-positive errors $\text{ATE} = 0.30$, $\text{ASE} = 0.25$, $\text{AOE} = 0.40$, $\text{AVE} = 0.30$, and $\text{AAE} = 0.20$.

1. Convert each error to a $(1 - \min(1, \text{mTP}))$ score:
   - $1 - 0.30 = 0.70$
   - $1 - 0.25 = 0.75$
   - $1 - 0.40 = 0.60$
   - $1 - 0.30 = 0.70$
   - $1 - 0.20 = 0.80$
2. Sum the five true-positive terms: $0.70 + 0.75 + 0.60 + 0.70 + 0.80 = 3.55$.
3. Combine with $5 \cdot \text{mAP} = 2.50$:

$$
\text{NDS} = \frac{2.50 + 3.55}{10} = \frac{6.05}{10} = 0.605
$$

If the same detector omitted velocity predictions ($\text{AVE} \ge 1.0$, so the velocity term drops from $0.70$ to $0.00 $), $\text{NDS}$ would fall by $0.70 / 10 = 0.070$ to $0.535$ while $\text{mAP}$ stayed $0.50$.

**Front-camera LiDAR projection share (illustrative).** The sensor point counts in this example are assumed, not taken from the course decks. Suppose a $32$-beam sweep has $34,720$ raw points and $3,252$ of them project into the front camera (`CAM_FRONT`):

$$
\frac{3,252}{34,720} \approx 9.4\%
$$

By contrast, a denser sensor in the same example could project several times as many returns into the front camera. The count depends on beam density and mounting, which the course decks do not quantify.

## Practice Questions

**Q1.** A paper reports car AP of $0.27$ without specifying its matching rule. Why can you not compare this number directly to a KITTI $\text{AP}_{3\text{D}}$ result at $\text{IoU} = 0.7$?

> **Answer:** Different benchmarks define a true positive differently. KITTI requires strict 3D volumetric overlap ($\text{IoU} \ge 0.7$ for cars), which simultaneously penalizes translation, size, and heading errors. Center-distance matching (as in nuScenes) accepts any detection whose BEV center falls within $0.5$ to $4\text{ m}$ of ground truth regardless of box dimensions or yaw. The same checkpoint can score dramatically higher under center-distance matching than under 3D IoU, so an AP value without its matcher is non-comparable.

**Q2.** How does nuScenes $\text{NDS}$ combine $\text{mAP}$ with the five true-positive errors, and what does each error contribute?

> **Answer:** $\text{NDS}$ gives $\text{mAP}$ half the weight ($5/10$). Each of the five errors ($\text{ATE}$, $\text{ASE}$, $\text{AOE}$, $\text{AVE}$, $\text{AAE}$) enters as $1 - \min(1, \text{mTP})$ with weight $1/10$, so smaller errors raise the score and any error at or above $1$ contributes $0$.

**Q3.** A detector predicts accurate 3D bounding boxes on nuScenes but outputs no velocity estimates. Explain how this affects $\text{mAP}$ versus $\text{NDS}$.

> **Answer:** $\text{mAP}$ is unaffected because nuScenes matches predictions purely by BEV center distance and class label. However, $\text{NDS}$ includes $\text{AVE}$ with weight $1/10$; without velocity predictions, $\text{AVE}$ saturates at the clip ceiling $1.0$, contributing $0$ to the true-positive sum and pulling $\text{NDS}$ downward relative to $\text{mAP}$.

**Q4.** In an assumed sweep, $3,252$ of $34,720$ points ($9.4\% $) land in `CAM_FRONT`. What does this calculation establish, and what should you avoid generalizing from it?

> **Answer:** It shows that in that specific $360^\circ$ LiDAR sweep, roughly $9.4\%$ of raw returns fall inside the front camera's field of view (consistent with a $6$-camera surround rig plus points lost to ego-vehicle hits or out-of-FOV elevation). Because it comes from one sweep, it should not be cited as an exact dataset-wide constant or used to infer detection accuracy without evaluating across the full validation set.

**Q5.** An engineer runs an MMDetection3D `test` evaluation script on nuScenes ($6,019$ frames) and compares the resulting NDS against a published nuScenes test-leaderboard table. What methodological error may have occurred, and how should it be checked?

> **Answer:** In MMDetection3D, the `test` evaluation script on nuScenes commonly runs on the local $6,019$-frame validation split (`val`), whereas published test-leaderboard scores are evaluated on the separate held-out online test server. The engineer must inspect the dataset config (`data.test.ann_file`) and frame count to verify that both numbers come from the exact same split before comparing them.

---

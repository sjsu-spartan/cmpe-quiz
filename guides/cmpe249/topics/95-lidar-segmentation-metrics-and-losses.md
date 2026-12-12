# LiDAR Segmentation: mIoU, Class Imbalance, and Loss Functions

> **Final exam weight:** Module 2, light detection and ranging (LiDAR) Sensing Physics, 3D Segmentation and Panoptic Perception: **15% of the exam** (post-midterm), the instructor's figure. Topic: 3D representations and segmentation losses, about **5.0% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

## Overview

LiDAR semantic segmentation gives every point a class label, and most scenes are dominated by a few large classes such as road, building, and vegetation. Pedestrians and cyclists are a small fraction of the points but matter most for safety. Overall point accuracy therefore rewards a model that predicts the big classes and ignores the small ones. The deck (Lecture 18) answers this on two fronts. For evaluation it uses mean Intersection over Union (mIoU), which averages per-class overlap so each class counts equally. For training it moves from plain cross-entropy to weighted cross-entropy, focal loss, and Lovasz-Softmax, which pushes optimization closer to the mIoU metric.

This topic covers the dataset landscape table, the IoU and mIoU definitions, why accuracy misleads, the metric comparison table, the deck's approximate benchmark ranges, and the four loss functions. The same loss ideas for voxel occupancy are in Part 82, and the occupancy versions of the metrics are in Part 81. Range-image and polar segmentation methods are in Part 91, and panoptic nuScenes is picked up in Part 93.

## Key Concepts

- **Dataset landscape** (deck, Lecture 18). Annotations differ across benchmarks, so ask whether a method outputs boxes, points, instances, voxels, or future voxels before comparing scores.

| Dataset | Sensors and labels (deck) | Primary tasks (deck) |
| :--- | :--- | :--- |
| KITTI / KITTI-360 | Front camera and Velodyne, boxes, semantics | 3D detection, SSC |
| nuScenes | 6 cameras, LiDAR, radar, HD maps, 3D boxes | Detection, tracking, lidarseg, panoptic |
| Waymo Open | 5 LiDARs and 5 cameras, large-scale boxes | 3D detection, motion |
| SemanticKITTI | KITTI odometry with dense point labels | LiDAR segmentation, SSC |
| Panoptic nuScenes | nuScenes point labels plus instance IDs | Panoptic segmentation and tracking |
| Occ3D / OpenOccupancy | Dense voxel ground truth from multi-sensor logs | Semantic occupancy |

- **Per-class IoU.** For class $c$, with $TP_c$ the points correctly labeled $c$, $FP_c$ the points wrongly labeled $c$, and $FN_c$ the class-$c$ points the model missed:

$$
\text{IoU}_c = \frac{TP_c}{TP_c + FP_c + FN_c}
$$

- **mIoU.** The mean of the per-class IoUs over the $C$ classes. Each class has the same weight no matter how many points it has.

$$
\text{mIoU} = \frac{1}{C}\sum_{c=1}^{C}\text{IoU}_c
$$

- **Point accuracy is misleading.** Accuracy is the number of correct points divided by the number of labeled points. The deck's example: in a typical street scan about 95 percent of the points may belong to road, building, and vegetation, and only about 1 percent to pedestrians. A model can reach high accuracy on road and static classes and still fail on pedestrians or bicycles.
- **Metric comparison** (deck table):
  - **mIoU:** rewards balanced class-wise overlap. Failure mode: unstable for extremely rare classes.
  - **Frequency-weighted IoU:** rewards population-weighted quality. Failure mode: can hide pedestrians and bikes.
  - **Boundary F1:** rewards edge precision. Failure mode: less common in LiDAR scans.
  - **Latency / frames per second (FPS):** rewards deployability. Failure mode: may ignore memory and post-process cost.
  - The deck adds that the right metric is often task dependent: planning may care more about drivable space and obstacles than the average class score.
- **Frequency-weighted IoU definition.** Background, not on the slides: the standard definition weights each class IoU by the fraction $f_c$ of points that belong to class $c$.

$$
\text{FWIoU} = \sum_{c=1}^{C} f_c\,\text{IoU}_c
$$

  - Because $f_c$ is the point share, road dominates the sum and a rare class barely moves it. That is why the deck says it can hide pedestrians and bikes.
- **Benchmark mIoU ranges** (deck's approximate figures, not verified here):
  - nuScenes: 81 to 83 percent, 16 classes, 32-beam LiDAR (Boston and Singapore).
  - SemanticKITTI: 70 to 75 percent, 19 classes for single-scan tasks, 64-beam LiDAR. The deck says early baselines scored under 50 percent.
  - Waymo Open: 70 to 74 percent. The deck calls it one of the most rigorous benchmarks.
  - The class counts and sensors differ, so these numbers are not directly comparable across datasets. They are the deck's "current SOTA (approx.)" and may be out of date.
- **Loss functions** (deck). The imbalance seen in occupancy (Part 82) appears again in LiDAR segmentation: many road and building points, few pedestrian and cyclist points.
  - **Cross-entropy (CE).** The standard point or range-pixel classifier loss. For a point whose true class has predicted probability $p$, the loss is $-\log p$. It treats every point equally, so majority classes dominate the total.
  - **Weighted CE.** Multiplies the loss of class $c$ by a weight $w_c$, which raises rare-class gradients. A common choice (background, not on the slides) is the inverse class frequency, $w_c \propto 1/f_c$.

$$
\text{WCE} = -\,w_{y}\,\log p_{y}
$$

  - **Focal loss.** Downweights easy majority points and scales the penalty by how confident the model is. The standard form (background, not on the slides, from the focal-loss paper for dense detection) multiplies CE by a modulating factor with focusing parameter $\gamma$:

$$
\text{FL} = -(1-p)^{\gamma}\,\log p
$$

  - **Lovasz-Softmax.** A surrogate for the IoU ranking error that optimizes closer to mIoU than CE does. The deck says it takes the softmax probabilities directly as input.
  - **The IoU staircase problem.** IoU is built from discrete counts (points are right or wrong), so as a function of the network outputs it is flat with sudden jumps, like a staircase. Gradient descent gets no useful signal from it. The Lovasz extension turns the discrete set function into a continuous one that can be differentiated. The loss is the surrogate for $1 - \text{IoU}$ (see Part 82).
  - **Hybrid recipe.** The deck says the common recipe in modern LiDAR segmentation is Lovasz-Softmax combined with CE (or focal loss). CE gives a dense per-point gradient, and Lovasz pulls training toward overlap.
- **PolarNet** (short note; the full range-image and polar discussion is in Part 91). The deck's PolarNet slide bins points by range and angle in a polar bird's-eye-view grid, which spreads points more evenly over cells than a Cartesian grid for a spinning LiDAR. Each cell is described by a learnable simplified PointNet followed by max-pooling, with only fully-connected, batch-norm, and rectified linear unit (ReLU) layers. The input is not quantized along $z$, so the learned feature summarizes the whole vertical column of the cell.
- **Deck notes on overstated wording.**
  - The deck says the Lovasz extension "perfectly stretches a smooth canvas" over IoU and lets the network "directly optimize mIoU". What is correct: the Lovasz-Softmax loss is a surrogate. On hard 0/1 predictions it equals $1 - \text{IoU}$ (Example 6), but on soft probabilities it only approximates it, and it is computed per class and batch, not over the whole dataset.
  - "Convex surrogate" holds for the Lovasz extension as a function of the per-point error vector (background, from the submodularity of the Jaccard loss). It does not make the training loss convex in the network weights.
  - "Undisputed standard" is the deck's wording. Treat it as "the common recipe", not as a proven optimum.

### ELI5

Imagine a class where 95 students are quiet and 1 student keeps getting the answers wrong. If you only check how many answers are right overall, the class looks great. Mean IoU grades each student's group separately, so the one struggling student pulls the grade down. The loss functions are different ways of telling the model to pay more attention to the rare, hard students.

## Worked Examples

**1. All-road predictor.** A scan has 1000 points: 950 road, 40 vehicle, 10 pedestrian. The model labels every point road.

- Accuracy: $950/1000 = 95$ percent.
- Road: $TP = 950$, $FP = 50$ (the 40 vehicle and 10 pedestrian points), $FN = 0$, so $\text{IoU} = 950/(950 + 50 + 0) = 0.95$.
- Vehicle: $TP = 0$, $FP = 0$, $FN = 40$, so $\text{IoU} = 0/40 = 0$.
- Pedestrian: $TP = 0$, $FP = 0$, $FN = 10$, so $\text{IoU} = 0/10 = 0$.

$$
\text{mIoU} = \frac{0.95 + 0 + 0}{3} = 0.3167
$$

Accuracy says 95 percent and mIoU says 31.7 percent.

**2. A real model on the same scan.** The confusion counts (rows are the true class, columns are the predicted class), in the order road, vehicle, pedestrian:

| True / Pred | Road | Vehicle | Pedestrian |
| :--- | ---: | ---: | ---: |
| Road | 940 | 6 | 4 |
| Vehicle | 10 | 28 | 2 |
| Pedestrian | 4 | 1 | 5 |

The column sums are $954$, $35$, $11$. For each class, $TP$ is the diagonal entry, $TP + FN$ is the row sum, and $TP + FP$ is the column sum, so the union is row sum plus column sum minus $TP$.

- Road: $940/(950 + 954 - 940) = 940/964 = 0.9751$.
- Vehicle: $28/(40 + 35 - 28) = 28/47 = 0.5957$.
- Pedestrian: $5/(10 + 11 - 5) = 5/16 = 0.3125$.

$$
\text{mIoU} = \frac{0.9751 + 0.5957 + 0.3125}{3} = \frac{1.8833}{3} = 0.6278
$$

- Accuracy: $(940 + 28 + 5)/1000 = 0.973$.
- Frequency-weighted IoU with $f = (0.95, 0.04, 0.01)$: $0.95(0.9751) + 0.04(0.5957) + 0.01(0.3125) = 0.9264 + 0.0238 + 0.0031 = 0.9533$.

Compared with Example 1, accuracy only moves from 0.950 to 0.973, yet mIoU doubles from 0.317 to 0.628. Frequency-weighted IoU (0.953) stays close to accuracy and does not show that pedestrian IoU is only 0.31.

**3. Weighted CE with inverse-frequency weights.** Use the class shares $f = (0.95, 0.04, 0.01)$. Divide by the road share so road has weight 1:

$$
w_{\text{road}} = \frac{0.95}{0.95} = 1, \quad w_{\text{vehicle}} = \frac{0.95}{0.04} = 23.75, \quad w_{\text{ped}} = \frac{0.95}{0.01} = 95
$$

Suppose every point has the same unweighted CE of $-\log 0.5 = 0.693$ (the model is unsure everywhere). In 1000 points:

- Unweighted total: $1000 \times 0.693 = 693$. Pedestrian share: $10/1000 = 1$ percent.
- Weighted point losses: road $0.693$, vehicle $23.75 \times 0.693 = 16.46$, pedestrian $95 \times 0.693 = 65.85$.
- Weight totals: road $950 \times 1 = 950$, vehicle $40 \times 23.75 = 950$, pedestrian $10 \times 95 = 950$. Each class contributes one third of the weighted loss.

Inverse-frequency weighting gives every class an equal total weight. Very large weights can make training noisy (background), so milder weights are also used. The deck does not give a weight formula.

**4. Focal loss with $\gamma = 2$.**

- Easy point, $p = 0.9$: $\text{CE} = -\log 0.9 = 0.1054$. Factor: $(1 - 0.9)^2 = 0.01$. $\text{FL} = 0.01 \times 0.1054 = 0.001054$.
- Hard point, $p = 0.3$: $\text{CE} = -\log 0.3 = 1.2040$. Factor: $(1 - 0.3)^2 = 0.49$. $\text{FL} = 0.49 \times 1.2040 = 0.5899$.

The hard point costs $1.2040/0.1054 = 11.4$ times the easy point under CE. Under focal loss the ratio is $0.5899/0.001054 \approx 560$. The easy point is shrunk by a factor of 100, the hard point by only about 2.

**5. The staircase.** A pedestrian class has 10 true points. The model finds 5 of them and mislabels 1 other point as pedestrian, so $TP = 5$, $FP = 1$, $FN = 5$ and $\text{IoU} = 5/11 = 0.4545$.

- One missed point has pedestrian probability $0.40$ and is labeled something else. If training raises it to $0.49$, the argmax label is unchanged, so $TP$, $FP$, $FN$ and IoU are all unchanged. The IoU curve is flat, so its gradient is zero.
- When the probability crosses $0.5$ the label flips: $TP = 6$, $FN = 4$, $\text{IoU} = 6/11 = 0.5455$. IoU jumps by $1/11 = 0.0909$ in one step.

CE, in contrast, changes from $-\log 0.40 = 0.916$ to $-\log 0.49 = 0.713$ over the same move, so it always gives a gradient. Lovasz-Softmax is built to give a gradient that also tracks overlap.

**6. Lovasz-Softmax on a tiny class.** Background, not on the slides: the standard construction for one class. There are 3 points and the true pedestrian points are 1 and 2. The model's pedestrian probabilities are $f = (0.8, 0.4, 0.3)$.

- Per-point error: true points use $1 - f$, other points use $f$. So $m = (0.2, 0.6, 0.3)$.
- Sort errors from largest to smallest: point 2 ($0.6 $), point 3 ($0.3 $), point 1 ($0.2 $).
- Jaccard loss of the growing error set $S$ (the set of mistakes, $\lvert S\rvert / \lvert G \cup S\rvert$ with $G = \{1, 2\}$): $S = \{2\}$ gives $1/2 = 0.5$; $S = \{2, 3\}$ gives $2/3 = 0.6667$; $S = \{2, 3, 1\}$ gives $3/3 = 1$.
- Increments: $0.5$, $0.1667$, $0.3333$.

$$
L = 0.6(0.5) + 0.3(0.1667) + 0.2(0.3333) = 0.3 + 0.05 + 0.0667 = 0.4167
$$

If training raises point 2 to $0.9$, then $m = (0.2, 0.1, 0.3)$, the sorted order is point 3, point 1, point 2, each increment is $1/3$, and $L = (0.3 + 0.2 + 0.1)/3 = 0.2$. The loss falls smoothly as the overlap improves. For a hard prediction with $f = (1, 0, 0)$, only point 2 is wrong, $L = 1 \times 0.5 = 0.5$, and this equals $1 - \text{IoU} = 1 - 1/2$.

## Practice Questions

**Q1.** Write the per-class IoU and mIoU formulas, and say what true positive (TP), false positive (FP), and false negative (FN) mean for the pedestrian class.

> **Answer:** $\text{IoU}_c = TP_c/(TP_c + FP_c + FN_c)$ and $\text{mIoU} = \tfrac{1}{C}\sum_c \text{IoU}_c$. For pedestrians, $TP$ is points correctly labeled pedestrian, $FP$ is points labeled pedestrian that are something else (the deck's mailbox example), and $FN$ is pedestrian points the model labeled as something else (the deck's example is "road").

**Q2.** Why can point accuracy be high for a model that fails on pedestrians, and how does mIoU change the picture?

> **Answer:** Road, building, and vegetation make up most of the points (about 95 percent in the deck's example) while pedestrians are about 1 percent. Accuracy counts points, so correct road labels hide missed pedestrians. mIoU computes IoU per class and averages with equal weight, so a pedestrian IoU near zero pulls the mean down as much as a road IoU near zero would.

**Q3.** Why is IoU a stricter score than recall or precision for a class such as pedestrians?

> **Answer:** $\text{IoU}_c = TP_c/(TP_c + FP_c + FN_c)$ counts both false positives and false negatives in the denominator. Recall ignores false positives and precision ignores misses, so IoU is no larger than either. A model that over-labels or misses pedestrians is penalized in both ways.

**Q4.** How does focal loss with $\gamma = 2$ change the loss of an easy point compared with a hard point, and how does it differ from weighted cross-entropy?

> **Answer:** Focal loss multiplies CE by $(1 - p)^{\gamma}$, so an easy point with $p$ near 1 is shrunk to almost nothing while a hard point keeps most of its CE. Weighted CE instead multiplies each class by a fixed weight, regardless of the model's confidence on a given point.

**Q5.** What is the IoU staircase problem, and why does the deck recommend Lovasz-Softmax combined with CE or focal loss?

> **Answer:** IoU is computed from discrete counts, so as a function of the network outputs it is flat with jumps, and gradient descent gets no useful signal. The Lovasz extension makes a continuous surrogate for $1 - \text{IoU}$ that takes softmax probabilities as input and tracks mIoU more closely than CE. The deck says the common recipe pairs it with CE (or focal loss), which gives a dense per-point gradient and handles the easy-versus-hard balance.

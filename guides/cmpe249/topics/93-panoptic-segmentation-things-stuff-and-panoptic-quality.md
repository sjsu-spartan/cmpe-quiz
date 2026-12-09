# Panoptic Segmentation: Things, Stuff, and Panoptic Quality

> **Final exam weight:** Module 2, LiDAR Sensing Physics, 3D Segmentation and Panoptic Perception: **15% of the exam** (post-midterm), the instructor's figure. Topic: Panoptic segmentation and PQ, about **5.0% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M2 | phase=post | topic="Panoptic segmentation and PQ" | weight=15.0% -->

## Overview

Semantic segmentation labels every point or pixel with a class but cannot tell two cars apart. Instance segmentation separates objects but ignores amorphous regions such as road and vegetation. Panoptic segmentation unifies the two: every point gets a semantic class and, when the class is a countable object, an instance identity. This topic covers the things-versus-stuff split from the LiDAR deck (Lecture 17 and Lecture 24), the Panoptic Quality (PQ) metric from its original definition (Kirillov et al., "Panoptic Segmentation", CVPR 2019), and where panoptic outputs sit among the perception outputs in Part 84. It follows the range-image segmentation topic (Part 91).

## Key Concepts

- **Task definition.** Each point (or pixel) $i$ receives a pair $(l_i, z_i)$: a semantic class $l_i$ and an instance ID $z_i$. Semantic labels are split into two disjoint sets, stuff labels $L^{\text{St}}$ and thing labels $L^{\text{Th}}$.
  - **Stuff:** amorphous regions you do not count: road, sidewalk, vegetation, building, terrain. All stuff points of one class belong to a single instance, so $z_i$ is irrelevant.
  - **Things:** countable objects: vehicles, pedestrians, cyclists, cones, barriers. Each object gets its own instance ID.
  - **Void:** ambiguous or out-of-class points may be labeled void and are not evaluated.
- **Deck's output comparison** (Lecture 17): 3D detection gives sparse objects as boxes (class, center, size, yaw, score), best for tracking and prediction. Semantic segmentation gives a class per point, best for drivable surface and static scene parsing. Panoptic segmentation gives semantic classes plus instance IDs, best for object-level scene parsing without fixed boxes. Occupancy gives a free, occupied, or semantic label for every voxel, best for planning and occlusion-aware scene completion.
- **Panoptic tracking** extends the idea over time by keeping instance identity across frames.
- **Panoptic occupancy.** The same split applies to voxels (Part 78 and Part 83): Panoptic-FlashOcc adds instance identities on top of semantic occupancy.
- **Panoptic Quality.** For each class, predicted segments and ground-truth segments are matched, then scored with one number.
  - **Matching rule.** A predicted and a ground-truth segment can match only if their IoU is strictly greater than $0.5$. Because panoptic segments do not overlap, this gives a unique matching: each ground-truth segment has at most one matching predicted segment, and the reverse. This is a theorem in the original paper, and it means the matching is simple and needs no optimization.
  - **Three sets per class.** $TP$ is matched pairs, $FP$ is predicted segments with no match, and $FN$ is ground-truth segments with no match.
  - **Definition.**

$$
\text{PQ} = \frac{\sum_{(p,g)\in TP} \text{IoU}(p, g)}{|TP| + \tfrac12|FP| + \tfrac12|FN|}
$$

  - **Decomposition.** Multiplying and dividing by $|TP|$ gives

$$
\text{PQ} = \underbrace{\frac{\sum_{(p,g)\in TP}\text{IoU}(p,g)}{|TP|}}_{\text{segmentation quality (SQ)}} \times \underbrace{\frac{|TP|}{|TP| + \tfrac12|FP| + \tfrac12|FN|}}_{\text{recognition quality (RQ)}}
$$

  - **SQ** is the mean IoU of matched segments (how well matched segments are outlined). **RQ** is the F1 score of the matching (how well segments are found and not missed).
  - The two are not independent, since SQ is measured only over matched segments.
  - PQ is computed per class and then averaged over classes, which makes it insensitive to class imbalance. All segments count equally regardless of their area. Variants $\text{PQ}^{\text{St}}$ and $\text{PQ}^{\text{Th}}$ average over stuff and thing classes separately.
- **Panoptic tracking metrics.** The deck pairs PQ, SQ, and RQ with association metrics such as PAT (see Part 84).

### ELI5

Imagine coloring a street scene with two rules. Anything you cannot count, like road or trees, gets one color per kind. Anything you can count, like cars, gets its own shade per car. Panoptic Quality grades the coloring: for each real car it asks whether you drew a patch that overlaps it by more than half, how neatly that patch fits (SQ), and how many cars you found or invented or missed (RQ). The final grade is just the two numbers multiplied.

## Worked Examples

**PQ from counts.** For one class, suppose three matched pairs with IoUs $0.9$, $0.8$, $0.7$, one false positive, and two false negatives:

$$
\text{SQ} = \frac{0.9 + 0.8 + 0.7}{3} = 0.80, \qquad \text{RQ} = \frac{3}{3 + 0.5(1) + 0.5(2)} = \frac{3}{4.5} \approx 0.667
$$

$$
\text{PQ} = 0.80 \times 0.667 \approx 0.533
$$

The direct formula agrees: $\dfrac{2.4}{4.5} \approx 0.533$.

**RQ is the F1 score.** With $TP = 3$, $FP = 1$, $FN = 2$, precision is $3/4 = 0.75$ and recall is $3/5 = 0.60$, so $F_1 = 2(0.75)(0.60)/(0.75 + 0.60) \approx 0.667$, equal to RQ above.

**Perfect matches, unfound objects.** Suppose five matched pairs all with IoU $0.9$, five false positives, and five false negatives:

$$
\text{SQ} = 0.90, \qquad \text{RQ} = \frac{5}{5 + 2.5 + 2.5} = 0.50, \qquad \text{PQ} = 0.45
$$

Even though every match is tight (high SQ), missing and invented segments halve RQ, which is why PQ separates segmentation quality from recognition quality.

**No errors, loose matches.** Four matched pairs with IoUs $0.85$, $0.75$, $0.65$, $0.55$ and no false positives or negatives give $\text{SQ} = 0.70$, $\text{RQ} = 1.0$, and $\text{PQ} = 0.70$. Here PQ equals SQ because nothing is missed or invented.

**Why the 0.5 threshold gives a unique match.** If two disjoint predicted segments $p_1, p_2$ both overlapped a ground-truth segment $g$ with IoU above $0.5$, each would need to cover more than half of $g \cup p_i$, and disjointness makes this impossible. This is the idea behind the paper's uniqueness theorem.

## Practice Questions

**Q1.** Define panoptic segmentation and say how it differs from semantic and instance segmentation.

> **Answer:** Panoptic segmentation gives every point a semantic class and, for countable (thing) classes, an instance ID, while stuff classes share one instance. Semantic segmentation gives classes without separating objects, and instance segmentation separates objects but ignores amorphous stuff regions. Panoptic unifies both in one coherent labeling.

**Q2.** Give examples of stuff and thing classes and explain why the distinction matters for the instance ID.

> **Answer:** Stuff: road, sidewalk, vegetation, building, terrain. Things: cars, pedestrians, cyclists, cones, barriers. Stuff is amorphous and not countable, so all points of a stuff class share one instance and the ID is irrelevant. Things are countable, so each object needs its own ID.

**Q3.** State the PQ formula and its SQ and RQ decomposition, and say what each factor measures.

> **Answer:** $\text{PQ} = \sum_{TP}\text{IoU} / (|TP| + \tfrac12|FP| + \tfrac12|FN|)$, which equals $\text{SQ} \times \text{RQ}$. SQ is the mean IoU of matched segments (how tight matched segments are). RQ is $|TP| / (|TP| + \tfrac12|FP| + \tfrac12|FN|)$, an F1 score that measures how well segments are found without false or missed detections.

**Q4.** Why does PQ require IoU strictly greater than 0.5 for a match?

> **Answer:** Panoptic segments do not overlap, so an IoU above $0.5$ guarantees that each ground-truth segment has at most one matching predicted segment and the reverse. The matching is therefore unique and trivial to compute, and greedy and optimal matching give the same result, so no complex matching problem needs solving.

**Q5.** A model draws very tight outlines for the segments it matches, but misses many objects and invents many extra ones. Explain what this does to SQ, RQ, and PQ.

> **Answer:** SQ is the mean IoU over matched segments only, so tight matches keep it high. Missed objects ($FN$) and invented segments ($FP$) enlarge the denominator of RQ, so RQ is low. PQ is $\text{SQ} \times \text{RQ}$, so the low RQ pulls PQ down even though every match is tight.

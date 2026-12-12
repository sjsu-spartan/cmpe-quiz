# Detection Evaluation (IoU, TP/FP/FN Matching)

> **Final exam weight:** this topic is not named in the instructor's final-exam outline, so it carries no stated weight. It is kept for cumulative review.

## Overview

Object detection evaluation differs fundamentally from image classification evaluation. A classifier only predicts a class label, whereas a detector must predict both the class and a sufficiently accurate bounding box. Before precision and recall can be computed, predicted boxes must be matched to ground-truth objects using Intersection over Union (IoU).

$$
\text{IoU}(B, G) = \frac{\text{Area}(B \cap G)}{\text{Area}(B \cup G)}
$$

- **True Positive (TP):** A prediction counts as TP only if (1) its confidence score clears the operating threshold, (2) its predicted class matches the ground-truth class, (3) its IoU with that ground-truth box meets or exceeds the IoU threshold (commonly $0.50 $), and (4) that ground-truth object has not already been claimed by a higher-confidence prediction.
- **False Positive (FP):** A prediction with the wrong class, an IoU below the threshold, or a duplicate match to a ground-truth object already claimed by a higher-confidence detection.
- **False Negative (FN):** A ground-truth object that no valid prediction matched.

**Precision and recall:**

$$
\text{Precision} = \frac{\text{TP}}{\text{TP} + \text{FP}}, \qquad \text{Recall} = \frac{\text{TP}}{\text{TP} + \text{FN}}
$$

Precision measures detection purity (what fraction of reported detections are right), while recall measures coverage (what fraction of true objects were found). Lowering the confidence threshold increases recall by admitting more detections, while lowering precision by admitting more false positives.

**Non-Maximum Suppression (NMS) and variants.** Dense detectors emit many overlapping boxes for the same physical object, so post-processing removes redundant boxes:

- **Hard NMS:** Sorts detections by confidence, keeps the highest-scoring box $M$, deletes every remaining box $b_i$ with $\text{IoU}(M, b_i) \ge \tau_{\text{nms}}$ (commonly $0.5 $), and repeats. In crowded scenes (such as adjacent pedestrians), Hard NMS can delete valid neighboring objects whose boxes overlap heavily.
- **Soft-NMS:** Decays the confidence score of overlapping boxes instead of deleting them outright:

$$
s_i \leftarrow s_i \exp\!\left(-\frac{\text{IoU}(M, b_i)^2}{\sigma}\right)
$$

where $\sigma$ is a decay parameter (commonly $0.5 $). If the decayed score still clears the final confidence threshold, the adjacent object survives.

- **DIoU-NMS:** Replaces plain IoU with Distance IoU in the suppression check:

$$
\text{DIoU}(b, b') = \text{IoU}(b, b') - \frac{\rho^2(b, b')}{c^2}
$$

where $\rho(b, b')$ is the Euclidean distance between box centers and $c$ is the diagonal of their smallest enclosing box. Two overlapping boxes with distinct centers yield a lower distance IoU (DIoU) than plain IoU and are less likely to suppress each other in crowds.

| NMS Type | Keeps overlapping boxes? | Handles crowding? | Trade-off |
| :--- | :--- | :--- | :--- |
| Hard NMS | No, deletes them | Poor, suppresses valid nearby detections | Fast and standard, but drops crowded targets |
| Soft-NMS | Yes, decays their score | Better, lets adjacent objects survive | Slightly slower; more permissive |
| DIoU-NMS | Based on overlap and center distance | Best, preserves boxes with distinct centers | Extra center/diagonal arithmetic per pair |

## Key Concepts

- **Four-step evaluation matching rule:** Filter predictions by class, sort in descending order of confidence score, greedily match each prediction to the highest-IoU unmatched ground-truth box of that class (assigning each ground truth at most once if $\text{IoU} \ge \tau $), and tally TP, FP, and FN.
- **Why sorting by confidence builds the precision-recall (PR) curve:** Sorting predictions in descending order of confidence lets evaluation sweep confidence thresholds from high to low in a single pass, accumulating `(Recall, Precision)` operating points to trace the full precision-recall curve and compute average precision (AP).
- **NMS is non-differentiable geometric post-processing:** NMS is a rule-based operation (sort by score, compute IoU, suppress) outside the backpropagation gradient path, not a trainable end-to-end neural-network layer, and uses a fixed hand-tuned threshold. Removing this non-differentiable step motivated detection transformer (DETR)'s end-to-end bipartite Hungarian matching (Part 53).
- **Autonomous driving safety trade-off between precision and recall:** Low recall (missed true objects, FN) risks missing a pedestrian or vehicle and causing a direct collision. Low precision with high recall (excess false alarms, FP) causes phantom braking, unnecessary swerving, and rear-end collision risk from trailing traffic.
- **Duplicate detection trap:** If two predictions both achieve $\text{IoU} \ge 0.50$ with the same single ground-truth box, only the higher-confidence prediction counts as TP. The second prediction is always counted as FP because each ground truth can be matched at most once.
- **Scale sensitivity of IoU:** Under a fixed IoU threshold, small boxes suffer much larger IoU drops from the same pixel localization error than large boxes, because a fixed pixel shift removes a larger fraction of a small box's area.
- **Soft-NMS survival rule:** Soft-NMS never permanently discards a box solely for exceeding an IoU threshold; a box is dropped only if its decayed score falls below the final confidence cutoff.

### ELI5

Grading a detector is like grading a game of "find the cars." A guess counts as correct only if it names the right class, sits on the object closely enough (IoU, the overlap between the guess and the true box), and is the first guess to claim that object. A second guess on the same car counts as a mistake. Precision asks how many of your guesses were right, and recall asks how many of the real objects you found. Non-maximum suppression removes repeated guesses on one object. Hard NMS can wrongly delete a neighbor in a crowd, while Soft-NMS and DIoU-NMS are gentler.

## Worked Examples

**Greedy TP/FP/FN matching with a duplicate detection:**

Suppose an image contains $2$ ground-truth `Car` boxes ($G_1, G_2 $) and a detector outputs $3$ `Car` predictions evaluated at $\tau_{\text{IoU}} = 0.50$:

- $P_1$: confidence $0.92$, $\text{IoU}(P_1, G_1) = 0.80$ -> **TP** ($G_1$ is now claimed).
- $P_2$: confidence $0.75$, $\text{IoU}(P_2, G_1) = 0.65$ -> **FP** (duplicate match against already-claimed $G_1 $).
- $P_3$: confidence $0.60$, $\text{IoU}(P_3, G_2) = 0.42$ -> **FP** (overlap is below $0.50 $).

Because $G_2$ was never matched, $\text{FN} = 1$. With $\text{TP} = 1$, $\text{FP} = 2$, and $\text{FN} = 1$:

$$
\text{Precision} = \frac{1}{1 + 2} = 0.333, \qquad \text{Recall} = \frac{1}{1 + 1} = 0.500
$$

**Soft-NMS score decay calculation:**

If a retained box $M$ overlaps a nearby box $b_i$ with initial score $s_i = 0.80$ and $\text{IoU}(M, b_i) = 0.60$ using Gaussian Soft-NMS with $\sigma = 0.50$:

$$
s_i' = 0.80 \cdot \exp\!\left(-\frac{0.60^2}{0.50}\right) = 0.80 \cdot e^{-0.72} \approx 0.80 \times 0.4868 = 0.389
$$

Under Hard NMS with threshold $0.50$, $b_i$ would be deleted outright. Under Soft-NMS with a final score cutoff of $0.30$, $b_i$ survives with reduced confidence $0.389$.

## Practice Questions

**Q1.** State the conditions that must all hold for a detection to count as a true positive.
> **Answer:** The confidence score must exceed the threshold, the predicted class must match the ground-truth class, the IoU with a ground-truth box must meet or exceed the IoU threshold (e.g., $0.50 $), and that ground-truth object must not already have been matched by a higher-confidence prediction.

**Q2.** Two predictions both achieve $\text{IoU} = 0.80$ with the same single ground-truth object, with confidences $0.90$ and $0.60$. How are they classified?
> **Answer:** Because detections are processed in descending confidence order, the $0.90$ prediction claims the ground-truth object as a TP. The $0.60$ prediction is counted as an FP because it is a duplicate detection of an already-matched ground truth.

**Q3.** Explain the difference between Hard NMS and Soft-NMS, and give a scenario where Soft-NMS performs better.
> **Answer:** Hard NMS deletes any box whose IoU with a higher-scoring box exceeds the threshold. Soft-NMS decays the overlapping box's score as a smooth function of IoU instead of zeroing it. When two pedestrians stand close together with $\text{IoU} = 0.60$, Hard NMS at threshold $0.50$ deletes the lower-scoring pedestrian, whereas Soft-NMS lowers its score and lets it survive if it remains above the final confidence cutoff.

**Q4.** Why does a fixed IoU threshold penalize small objects more harshly than large objects?
> **Answer:** IoU is a ratio of areas. A fixed absolute shift (for example, $4$ pixels) removes a large fraction of a $16 \times 16$ box's overlap area, causing a steep IoU drop, while the same $4$-pixel shift removes only a tiny fraction of a $200 \times 200$ box's area.

**Q5.** How does DIoU-NMS improve upon Hard NMS in crowded scenes?
> **Answer:** DIoU-NMS replaces plain IoU with $\text{DIoU} = \text{IoU} - \rho^2 / c^2$, subtracting the normalized squared center distance between the two boxes. Two adjacent objects with overlapping boxes but separated centers have a smaller DIoU than plain IoU, reducing false suppression of distinct nearby targets.

---

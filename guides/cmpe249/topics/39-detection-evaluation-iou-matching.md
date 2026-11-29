# Detection Evaluation (IoU, TP/FP/FN Matching)

## Overview

Detection evaluation is fundamentally different from classification evaluation. A classifier either predicts the right class or it does not. A detector must additionally predict the location of the object, with sufficient accuracy, which introduces an overlap-based matching step before precision and recall can even be defined.

A prediction counts as a true positive (TP) only if all of the following hold: the predicted class matches the ground-truth class, the predicted box overlaps a ground-truth box with IoU at or above some threshold (commonly 0.50), and this is not a duplicate detection of a ground-truth object that has already been matched by a higher-confidence prediction.

A prediction is a false positive (FP) if the class is wrong, or the IoU is below the threshold, or it is a duplicate match against a ground-truth object already claimed by a higher-confidence prediction.

A false negative (FN) is a ground-truth object that no prediction matched at all.

**Precision and recall:** Precision = TP / (TP + FP), measuring the purity of detections: of everything reported, how much is actually correct. Recall = TP / (TP + FN), measuring coverage: of everything that truly exists, how much was found. Lowering the confidence threshold used to decide which predictions to keep increases recall (more objects get detected) but decreases precision (more false positives get included as well). This is the fundamental precision-recall trade-off.

**Non-Maximum Suppression (NMS) and its variants.** After a detector proposes many candidate boxes, many of them overlap and represent the same underlying object, so a suppression step is needed to keep just one detection per object. Hard NMS (the standard version) sorts detections by confidence, keeps the highest-confidence box, removes all other boxes whose IoU with it exceeds a threshold (commonly 0.5), and repeats on the remaining boxes. The problem with Hard NMS: in crowded scenes, such as a tight cluster of people, it can suppress genuinely valid detections of adjacent objects simply because their boxes happen to overlap heavily with an already-kept box.

Soft-NMS addresses this by decaying the score of an overlapping box rather than deleting it outright: s_i is updated to s_i * exp(-(IoU(M, b_i))^2 / sigma), where M is the currently selected box, b_i is an overlapping box, and sigma is a tuning parameter (commonly 0.5). Boxes with high overlap have their scores heavily reduced but are not deleted outright; if the decayed score still exceeds the final confidence threshold, the box survives as a detection. This allows nearby, genuinely distinct objects to still be detected.

DIoU-NMS goes further by replacing plain IoU in the suppression decision with DIoU, DIoU = IoU - (rho^2(b, b') / c^2), where rho is the distance between the two boxes' centers and c is the diagonal of their smallest enclosing box. Because DIoU accounts for center-point distance, two boxes that are far apart (different centers) but happen to have high IoU are less likely to be wrongly suppressed, which is particularly useful in tightly clustered scenes where objects have genuinely distinct centers.

| NMS Type | Keeps overlapping boxes? | Handles crowding? | Comment |
|---|---|---|---|
| Hard NMS | No, deletes them | Poor, suppresses valid nearby detections | Fast, standard, but fails in crowds |
| Soft-NMS | Yes, decays their score | Better, allows adjacent objects to survive | Slightly slower; more permissive |
| DIoU-NMS | Based on center distance | Best, preserves distinct centers | Slower; best for tightly clustered objects |

## Key Concepts

- The TP/FP/FN definitions above are the foundation for everything downstream: precision, recall, AP, and mAP (covered in the companion Precision-Recall/AP/mAP topic) are all built directly on top of this matching logic.
- A common and important trap: TP requires not just a class match and sufficient IoU, but also that the matched ground-truth object has not already been claimed by an earlier (higher-confidence) prediction. If two predictions both have IoU at or above the threshold against the same single ground-truth object, only the higher-confidence one counts as TP; the other one is counted as FP, since it is a duplicate detection of an already-matched object, not a detection of a separate object.
- Soft-NMS does not remove boxes; it only reduces (decays) their confidence score. A box can still survive Soft-NMS and become a final detection if its decayed score remains above whatever confidence threshold is ultimately applied.
- DIoU-NMS's benefit over Hard NMS specifically targets a scenario where two nearby, genuinely distinct objects produce boxes with high IoU purely because they are close together; Hard NMS would delete the lower-confidence one outright, while DIoU-NMS's center-distance term can help it survive.

## Worked Examples

No standalone new arithmetic beyond the definitions above; the companion Precision-Recall/AP/mAP topic provides the worked numerical examples (PR curve construction, AP computation, and concrete precision/recall calculations) that build directly on the TP/FP/FN matching rules defined here.

## Practice Questions

**Q1.** State the three conditions that must all hold for a detection to count as a true positive.
> **Answer:** The predicted class must match the ground-truth class, the predicted box must have IoU at or above the chosen threshold (commonly 0.50) with a ground-truth box, and the detection must not be a duplicate match against a ground-truth object that a higher-confidence prediction has already claimed.

**Q2.** Two predictions both have IoU of 0.8 with the same single ground-truth object, one with confidence 0.9 and one with confidence 0.6. How are these two predictions classified?
> **Answer:** The confidence-0.9 prediction is a true positive, since it is matched first (sorted by confidence) and satisfies all TP conditions. The confidence-0.6 prediction is a false positive, even though its IoU with the ground truth is also above threshold, because the ground-truth object has already been claimed by the higher-confidence prediction, and detecting the same object twice does not create a second true positive.

**Q3.** Explain the difference between Hard NMS and Soft-NMS, and describe a concrete scenario where Soft-NMS produces a better outcome.
> **Answer:** Hard NMS deletes any box whose IoU with an already-kept box exceeds the threshold, entirely removing it from consideration. Soft-NMS instead decays that box's confidence score by a factor based on its IoU with the kept box, without deleting it outright. In a crowded scene, such as two people standing close together whose boxes have IoU of 0.6 with each other, Hard NMS (with a typical threshold of 0.5) would delete the lower-confidence detection entirely, missing that second person. Soft-NMS would instead reduce its score; if the decayed score still clears the final confidence threshold, that second detection survives, correctly identifying both people.

**Q4.** In Hard NMS with a threshold of 0.5, two valid adjacent detections have IoU of 0.6 with each other. What happens, and why might this be undesirable?
> **Answer:** Since 0.6 is at or above the 0.5 threshold, the lower-confidence box is deleted entirely, keeping only the higher-confidence one. This is undesirable in crowded scenes, for example a cluster of pedestrians standing close together, since Hard NMS would then fail to report multiple genuinely separate, valid objects, incorrectly treating them as a single duplicate detection.

**Q5.** How does DIoU differ from plain IoU as a suppression criterion, and what specific failure mode of Hard NMS does it address?
> **Answer:** DIoU subtracts a term based on the squared distance between the two boxes' centers, divided by the squared diagonal of their enclosing box, from the plain IoU value: DIoU = IoU - (rho^2 / c^2). This means two boxes with high raw IoU but centers that are relatively far apart (as a fraction of the enclosing region) will have a lower DIoU than plain IoU would suggest. This addresses Hard NMS's tendency to over-suppress distinct, closely-packed objects whose boxes overlap heavily in area but whose centers are clearly separate, since DIoU-based suppression is less likely to treat such boxes as duplicates of the same object.

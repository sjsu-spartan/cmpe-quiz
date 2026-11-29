# Precision-Recall, AP, mAP, and AR

## Overview

Average Precision (AP) is the area under the precision-recall curve, computed at a fixed IoU threshold (commonly 0.50). The procedure: sort all detections in an image (or dataset) by confidence score in descending order; for each position in the sorted list, mark the detection as TP or FP according to the matching rules from the Detection Evaluation topic, and compute cumulative precision and recall up to that point; plot the resulting (recall, precision) points to form the PR curve; then compute the area under this curve using the monotone envelope for numerical stability.

**Monotone envelope.** At each recall level, take the maximum precision achieved at that recall level or any higher recall level. This removes the zig-zag noise in a raw PR curve and makes the area computation stable and reproducible. Formally, AP = sum over k of (r_k - r_{k-1}) * p_interp(r_k), where p_interp(r) = max over r' >= r of p(r').

**Mean Average Precision (mAP)** is simply the average of AP across all classes: mAP = (1/C) * sum over c of AP_c. For PASCAL VOC (20 classes), mAP averages 20 per-class AP values; for COCO (80 classes), it averages 80.

**COCO's mAP50:95.** COCO uses a stricter evaluation protocol than plain mAP50: AP is computed at ten different IoU thresholds (0.50, 0.55, 0.60, ..., 0.95) and then averaged: mAP50:95 = (1/10) * (mAP_50 + mAP_55 + ... + mAP_95). mAP50 is lenient, tolerating fairly loose localization; mAP95 is strict, demanding near-perfect box overlap. COCO also reports AP broken down by object size: AP_S for small objects (area less than 32^2 = 1,024 square pixels), AP_M for medium objects (between 1,024 and 96^2 = 9,216 square pixels), and AP_L for large objects (area at or above 9,216 square pixels).

## Key Concepts

- Why COCO's multi-threshold mAP50:95 is meaningfully stricter than a single mAP50 number: a detector that produces consistently loose bounding boxes (for example always about 30 percent too wide and 20 percent too tall) might still clear the lenient 0.50 IoU threshold and score reasonably well on mAP50, perhaps around 0.70, but the same loose boxes would fail the strict 0.95 threshold almost entirely, scoring something like 0.20 on mAP95. Averaging across all ten thresholds, as COCO does, heavily penalizes this kind of systematic looseness and rewards detectors that produce genuinely tight, accurate boxes, not just approximately correct ones. This distinction matters directly for safety-critical applications like autonomous driving, where a box that is off by 30 percent could be the difference between correctly detecting a pedestrian and effectively missing them.
- PASCAL VOC historically used only the lenient mAP50 threshold, while COCO's mAP50:95 is the modern standard in detection research; this is the main reason COCO scores for the same underlying detector are always numerically lower than VOC-style scores, since COCO's evaluation protocol is simply harder to satisfy.
- Precision and recall move in opposite directions as the confidence threshold used to filter detections changes: lowering the threshold keeps more low-confidence detections, which increases recall (more true objects get found) but also increases false positives, lowering precision. This fundamental trade-off is exactly what the PR curve visualizes, and exactly what AP integrates over.

### ELI5: why mAP50:95 punishes loose boxes much more than mAP50

A detector that always draws boxes about 30 percent too wide and 20 percent too tall will still have enough overlap with the true box to clear a lenient 0.50 IoU bar most of the time, so its mAP50 might look reasonably good, say 0.70. But that same systematic looseness means its boxes almost never clear a strict 0.95 IoU bar, so its mAP95 might collapse to something like 0.20. Averaging across all ten COCO thresholds from 0.50 to 0.95 captures this full spectrum rather than letting a detector "hide" poor localization behind a single lenient threshold. This is precisely why mAP50:95 incentivizes tight, precise bounding boxes rather than merely "close enough" ones.

## Worked Examples

**Basic precision and recall from a confusion count.** If a dataset has 100 ground-truth objects and a detector produces 80 true positives and 20 false positives: false negatives = total ground truth - TP = 100 - 80 = 20. Precision = TP / (TP + FP) = 80 / (80 + 20) = 0.80. Recall = TP / (TP + FN) = 80 / (80 + 20) = 0.80. In this particular example precision and recall happen to come out equal (both 0.80), which is a coincidence of these specific numbers, not a general rule; it simply means this detector found 80 percent of all true objects, and 80 percent of everything it reported was correct.

**Precision and recall at two different confidence thresholds (same detector, same data).** At confidence threshold 0.8: TP=5, FP=2, total ground truth=10. Precision = 5/(5+2) = 0.714. Recall = 5/10 = 0.50. At a lower confidence threshold of 0.5: TP=8, FP=4, total ground truth=10. Precision = 8/(8+4) = 0.667. Recall = 8/10 = 0.80. Lowering the threshold from 0.8 to 0.5 increased recall (from 0.50 to 0.80, more objects detected) while decreasing precision (from 0.714 to 0.667, more false positives included), illustrating the standard trade-off.

**Constructing a PR curve and computing AP from four sorted detections** (IoU threshold = 0.7, 5 total ground-truth objects): Box 1, confidence 0.9, IoU 0.8 (TP, since IoU clears the 0.7 threshold). Box 2, confidence 0.8, IoU 0.6 (FP, since IoU falls below threshold). Box 3, confidence 0.7, IoU 0.75 (TP). Box 4, confidence 0.6, IoU 0.55 (FP).

Cumulative at each step: at conf=0.9, TP=1, FP=0, recall=1/5=0.20, precision=1/1=1.0. At conf=0.8, TP=1, FP=1, recall=1/5=0.20, precision=1/2=0.5. At conf=0.7, TP=2, FP=1, recall=2/5=0.40, precision=2/3 which is about 0.67. At conf=0.6, TP=2, FP=2, recall=2/5=0.40, precision=2/4=0.5.

Raw PR points: (0.20, 1.0), (0.20, 0.5), (0.40, 0.67), (0.40, 0.5). Taking the monotone envelope (maximum precision at or beyond each recall level) gives: (0.20, 1.0), (0.40, 0.67). AP is approximately (0.20 - 0) * 1.0 + (0.40 - 0.20) * 0.67 = 0.20 + 0.134 = 0.334.

**COCO AP size thresholds, stated explicitly.** Small: area < 32^2 = 1,024 square pixels. Medium: 1,024 <= area < 96^2 = 9,216 square pixels. Large: area >= 9,216 square pixels. These thresholds let COCO report AP_S, AP_M, and AP_L separately, revealing whether a detector's overall mAP is being propped up by strong performance on large objects while it struggles on small ones, or vice versa.

## Practice Questions

**Q1.** What does "AP at IoU >= 0.50" measure, and how does this differ conceptually from plain classification accuracy?
> **Answer:** AP at IoU >= 0.50 is the area under the precision-recall curve, where a detection is only considered correct if the predicted class is right AND the predicted box's overlap with the ground truth reaches at least 0.50 IoU. Plain classification accuracy would only check whether the predicted class is correct, with no notion of localization quality at all. AP also inherently accounts for the precision-recall trade-off across different confidence thresholds, rather than reporting a single number at a single fixed threshold.

**Q2.** Why does COCO use mAP50:95, averaging over ten IoU thresholds, instead of reporting a single threshold like mAP50?
> **Answer:** Averaging over ten thresholds (0.50 through 0.95) provides a much more comprehensive evaluation of localization quality than a single lenient threshold would. mAP50 alone tolerates fairly loose bounding boxes. mAP50:95 explicitly rewards detectors whose boxes remain accurate even under the stricter thresholds near 0.95, which better reflects whether the detector has learned genuinely precise localization rather than merely "close enough" boxes. This matters directly for applications where precise localization has real consequences, such as autonomous driving.

**Q3.** A detector achieves mAP50 = 0.70 and mAP95 = 0.30. What does this gap imply about the detector's behavior?
> **Answer:** The detector has reasonably good class recognition and rough localization, since it clears the lenient 0.50 IoU bar about 70 percent of the time, but its localization is not very precise, since its performance collapses to 30 percent under the strict 0.95 IoU bar. This pattern suggests the predicted boxes are generally in the right area of the image but often have sloppy, imprecise boundaries. Such a detector would likely be unsuitable for safety-critical applications that require tight, accurate localization.

**Q4.** In a precision-recall curve, what happens to precision and recall as the confidence threshold used to accept detections is lowered?
> **Answer:** Lowering the confidence threshold causes recall to increase, since more detections (including lower-confidence ones) are now accepted, catching objects that would otherwise have been missed. At the same time, precision tends to decrease, since many of those additional lower-confidence detections are false positives, diluting the overall hit rate. At a very high confidence threshold, only the detector's most certain predictions are kept, giving high precision but low recall; at a very low threshold, nearly everything is kept, giving high recall but low precision.

**Q5.** Using the four sorted detections from the worked example (confidences 0.9, 0.8, 0.7, 0.6 with IoUs 0.8, 0.6, 0.75, 0.55 against an IoU threshold of 0.7, with 5 total ground-truth objects), compute the precision and recall at the point where confidence = 0.7, and state whether that detection is a TP or FP.
> **Answer:** At confidence 0.7 (Box 3), IoU = 0.75, which clears the 0.7 threshold, so this detection is a TP. Cumulative counts through this point: TP=2 (Box 1 and Box 3), FP=1 (Box 2, since its IoU of 0.6 falls below the 0.7 threshold). Recall = 2/5 = 0.40. Precision = 2/3, approximately 0.67.

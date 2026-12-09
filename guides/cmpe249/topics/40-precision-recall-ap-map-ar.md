# Precision-Recall, AP, mAP, and AR

> **Final exam weight:** this topic is not named in the instructor's final-exam outline, so it carries no stated weight. It is kept for cumulative review.

<!-- tags: module=unmapped | phase=pre | topic="Cumulative Review" | weight=0% -->

## Overview

Average Precision (AP) is the area under the interpolated precision-recall (PR) curve at a fixed IoU threshold (commonly $0.50 $). To compute AP for a single class: sort all detections of that class in descending order of confidence score; mark each detection as TP or FP using greedy one-to-one IoU matching; compute cumulative precision and recall after each detection; plot the resulting $(r, p)$ points; and integrate under the monotone precision envelope.

**Monotone precision envelope.** At each recall level $r$, replace raw precision $p(r)$ with the maximum precision achieved at any recall $r' \ge r$. This removes zig-zag drops in the raw PR curve and stabilizes area integration:

$$
p_{\text{interp}}(r) = \max_{r' \ge r} p(r'), \qquad \text{AP} = \sum_k (r_k - r_{k-1}) \, p_{\text{interp}}(r_k)
$$

**Mean Average Precision (mAP)** averages AP equally across all $C$ object categories:

$$
\text{mAP} = \frac{1}{C} \sum_{c=1}^{C} \text{AP}_c
$$

PASCAL VOC averages across $C = 20$ classes, while COCO averages across $C = 80$ classes.

**COCO $\text{mAP}_{50:95}$ and size buckets.** Rather than using only a single lenient $\text{IoU} = 0.50$ threshold, COCO averages AP across ten IoU thresholds from $0.50$ to $0.95$ in increments of $0.05$:

$$
\text{mAP}_{50:95} = \frac{1}{10} \left( \text{mAP}_{50} + \text{mAP}_{55} + \dots + \text{mAP}_{95} \right)
$$

COCO also stratifies AP by ground-truth object area:

- **Small ($\text{AP}_S $):** area $< 32^2 = 1{,}024$ square pixels.
- **Medium ($\text{AP}_M $):** $32^2 \le \text{area} < 96^2 = 9{,}216$ square pixels.
- **Large ($\text{AP}_L $):** area $\ge 96^2 = 9{,}216$ square pixels.

**Average Recall (AR).** While AP penalizes false positives heavily through precision, AR measures ground-truth coverage averaged over IoU thresholds in $[0.5, 1.0]$ (computed as twice the area under the recall-IoU curve, often capped at $1$, $10$, or $100$ detections per image as $\text{mAR}^{\max=1/10/100} $).

## Key Concepts

- **Why $\text{mAP}_{50:95}$ is stricter than $\text{mAP}_{50}$:** A detector that outputs consistently loose boxes (e.g., $30\%$ too wide) can still clear $\text{IoU} = 0.50$ and score well on $\text{mAP}_{50}$, yet fail almost completely at $\text{IoU} = 0.90$ or $0.95$. Averaging across ten thresholds penalizes sloppy localization and rewards tight boxes.
- **VOC 11-point vs. modern all-point AP:** VOC 2007 sampled $p_{\text{interp}}(r)$ at $11$ fixed recall levels ($0.0, 0.1, \dots, 1.0 $), whereas modern COCO/VOC 2010+ evaluation integrates over all observed recall transitions (or $101$-point interpolation in `pycocotools`).
- **Precision-recall threshold trade-off:** Lowering the confidence threshold admits more detections, raising recall (fewer misses) while lowering precision (more false positives). Raising the threshold raises precision while lowering recall.
- **Safety relevance of AR in autonomous driving:** A detector with high precision and low recall can produce a deceptive headline score while missing distant pedestrians or cyclists; tracking both AP and AR exposes missed-object risk.
- **Calibration and rank order:** Because AP sorts detections by confidence score, poor confidence ranking lowers AP even when predicted boxes are geometrically accurate.

### Intuition: Why mAP50:95 Punishes Loose Boxes

A detector whose boxes are consistently $25\%$ too wide still overlaps ground truth enough to pass $\text{IoU} = 0.50$, yielding a respectable $\text{mAP}_{50}$ such as $0.70$. At $\text{IoU} = 0.95$, those same loose boxes almost never qualify, collapsing $\text{mAP}_{95}$ toward $0.20$. Averaging across all ten thresholds prevents loose localization from hiding behind a lenient single cutoff.

### ELI5

Rank all of a detector's guesses from most to least confident, then walk down the list and track two numbers: how many guesses were right so far (precision) and how many real objects you have found so far (recall). Plotting these gives a curve, and the area under it is Average Precision. Mean AP averages that over classes. COCO also averages over ten overlap thresholds, from loose to strict, so sloppy boxes get penalized. Average recall adds a check on how many real objects get found at all, which matters for missed pedestrians.

## Worked Examples

**Basic precision and recall from confusion counts:**

With $100$ ground-truth objects, $\text{TP} = 80$, and $\text{FP} = 20$:

$$
\text{FN} = 100 - 80 = 20, \qquad \text{Precision} = \frac{80}{80 + 20} = 0.80, \qquad \text{Recall} = \frac{80}{80 + 20} = 0.80
$$

**Precision and recall at two confidence thresholds ($10$ ground-truth objects):**

- At threshold $0.80$: $\text{TP} = 5$, $\text{FP} = 2$ -> $\text{Precision} = 5/7 \approx 0.714$, $\text{Recall} = 5/10 = 0.500$.
- At threshold $0.50$: $\text{TP} = 8$, $\text{FP} = 4$ -> $\text{Precision} = 8/12 \approx 0.667$, $\text{Recall} = 8/10 = 0.800$.

Lowering the threshold from $0.80$ to $0.50$ raises recall from $0.500$ to $0.800$ while reducing precision from $0.714$ to $0.667$.

**Constructing a PR curve and computing AP ($\tau_{\text{IoU}} = 0.70$, $5$ ground-truth objects):**

Given $4$ detections sorted by confidence:

- Box 1: conf $0.90$, $\text{IoU} = 0.80$ -> TP ($\text{TP}=1, \text{FP}=0$, $r = 1/5 = 0.20$, $p = 1/1 = 1.00 $).
- Box 2: conf $0.80$, $\text{IoU} = 0.60$ -> FP ($\text{TP}=1, \text{FP}=1$, $r = 0.20$, $p = 1/2 = 0.50 $).
- Box 3: conf $0.70$, $\text{IoU} = 0.75$ -> TP ($\text{TP}=2, \text{FP}=1$, $r = 2/5 = 0.40$, $p = 2/3 \approx 0.667 $).
- Box 4: conf $0.60$, $\text{IoU} = 0.55$ -> FP ($\text{TP}=2, \text{FP}=2$, $r = 0.40$, $p = 2/4 = 0.50 $).

Taking the monotone precision envelope yields $(0.20, 1.00)$ and $(0.40, 0.667)$:

$$
\text{AP} = (0.20 - 0) \times 1.00 + (0.40 - 0.20) \times 0.667 = 0.200 + 0.133 = 0.333
$$

## Practice Questions

**Q1.** What does AP at $\text{IoU} \ge 0.50$ measure, and how does it differ from classification accuracy?
> **Answer:** AP at $\text{IoU} \ge 0.50$ is the area under the interpolated precision-recall curve where a match requires both the right class and $\text{IoU} \ge 0.50$. Unlike classification accuracy, AP evaluates localization quality and integrates across all confidence thresholds rather than a single operating point.

**Q2.** Why does COCO report $\text{mAP}_{50:95}$ instead of only $\text{mAP}_{50}$?
> **Answer:** Averaging across ten IoU thresholds ($0.50$ to $0.95 $) evaluates both coarse detection and tight boundary localization. A single $0.50$ threshold tolerates loose boxes, whereas $\text{mAP}_{50:95}$ directly rewards accurate box alignment.

**Q3.** A detector achieves $\text{AP}_{50} = 0.70$ and $\text{AP}_{95} = 0.30$. What does this gap indicate?
> **Answer:** The detector recognizes objects and roughly locates them ($70\%$ pass the lenient $0.50$ threshold), but its box boundaries are imprecise (only $30\%$ clear the strict $0.95$ threshold).

**Q4.** How do precision and recall change when the confidence threshold is lowered?
> **Answer:** Recall increases or stays flat because more true objects pass the lower cutoff, while precision generally decreases because additional low-confidence false positives are admitted.

**Q5.** In a ranked detection list, why does a false positive near the top of the list hurt AP more than one near the bottom?

> **Answer:** Detections are processed in descending confidence order, so a false positive near the top lowers precision at every later point on the PR curve, including the low-recall region. A false positive near the bottom only affects the last few points, so it changes the area under the curve much less. This is also why poor confidence ranking lowers AP even when the boxes are geometrically accurate.

---

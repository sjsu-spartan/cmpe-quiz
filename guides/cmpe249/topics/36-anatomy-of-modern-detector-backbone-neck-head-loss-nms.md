# Anatomy of a Modern Detector: Backbone, Neck, Head, Loss, and NMS

> **Final exam weight:** Module 1, Modern 2D Object Detection and Transformer Detectors: **20% of the exam** (pre-midterm), the instructor's figure. Topic: Convolutional neural network (CNN) backbones and feature aggregation, about **6.7% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

## Overview

Almost every one-stage detector from YOLOv3 to YOLO11 follows the same pipeline: a backbone extracts features, a neck fuses them across scales, a dense head predicts a score and a box at every location, a label assignment step decides which predictions are trained as positives, a loss scores them, and non-maximum suppression (NMS) turns the dense output into a short list of boxes at inference. The architectures differ in which component they change, so the anatomy is a useful way to compare them. The lecture deck frames the You Only Look Once (YOLO) family as "a stable grammar" of these stages.

The stages are not independent. The neck's output resolution sets which objects the head can see. The assignment rule decides what the loss is measuring. Post-processing depends on how many candidate boxes the head produced. Reading a detector as a list of stages makes it possible to say exactly what a new version changed.

## Key Concepts

- **Pipeline.** The deck gives the stage order as input, backbone, feature pyramid or neck, dense head, decode, and NMS, with assignment and loss attached during training. The stages are the same for YOLOv3, YOLOv5, and YOLOv8. Each version changes one or more of them.
- **Backbone.** Extracts hierarchical features at strides 8, 16, and 32. Examples in the deck are Darknet-53 (YOLOv3), CSPDarknet (YOLOv4 and YOLOv5), and Efficient Layer Aggregation Network (ELAN) or cross-stage partial bottleneck with two convolutions (C2f) blocks in later versions.
- **Neck.** Fuses features across scales. Feature Pyramid Network (FPN) carries semantic information top-down, PAN adds a bottom-up path for localization, and BiFPN-style weighted fusion appears in some later designs. The deck places the neck between the backbone and the head.
- **Dense head.** Predicts at every grid location on P3, P4, and P5. For a $640 \times 640$ input the deck counts $3 \times (80^2 + 40^2 + 20^2) = 25{,}200$ candidate boxes for YOLOv3: P3 ($80 \times 80$, stride 8) retains fine spatial detail for small objects, while P5 ($20 \times 20$, stride 32) provides broader context for large ones. Splitting predictions across scale-specific heads avoids extreme regression targets relative to anchors and improves recall across all object sizes.
- **Label assignment.** Chooses which of the dense predictions are positives for each ground-truth box. Fixed anchor-IoU thresholds are the older rule. Dynamic assignment (SimOTA, Task-Aligned Assigner (TAL)) is the modern one.
- **Loss.** Usually a classification term (binary cross-entropy (BCE), cross-entropy, or focal loss) plus a box term (IoU-family loss) and, in some versions, a distribution loss for the box (DFL).
- **NMS.** A non-differentiable, rule-based geometric post-processing step outside the gradient path (not an end-to-end differentiable neural layer). Keep the highest-scoring box, suppress boxes whose intersection over union (IoU) with it exceeds a hand-tuned threshold. The deck lists hard NMS, Soft-NMS, and DIoU-NMS as variants. Removing this non-differentiable step motivated detection transformer (DETR)'s one-to-one Hungarian matching (Part 53) and NMS-free heads (such as Real-Time Detection Transformer (RT-DETR)).
- **Evaluation matching and autonomous vehicle (AV) safety.** Greedy TP/FP evaluation sorts predictions in descending confidence order (enabling a threshold sweep to build the full precision-recall curve), matches each prediction to an unmatched same-class ground-truth box with $\text{IoU} \ge \tau$, and allows each ground-truth box to match at most once (duplicates become false positive (FP)). In autonomous driving, low recall (FN) misses pedestrians or obstacles and risks a collision, while low precision with high recall (excess FP) causes false alarms, phantom braking, unnecessary swerving, and rear-end collision risk.
- **Where versions differ.** YOLOv4 changed the backbone (CSP) and neck (Spatial Pyramid Pooling (SPP) plus PAN). YOLOv5 kept the stages and changed the implementation. YOLOX and YOLOv6 moved the head to anchor-free and decoupled. The deck's point is that each change is local to one stage.

### ELI5

A detector works like a factory line. The first station looks at the picture and pulls out clues at a few sizes. The second station mixes the clues from big and small sizes together. The third station makes a guess at every possible spot in the picture. The fourth station decides which guesses count as right for training. At the end, a cleanup step removes the duplicate guesses so each object is reported once.

## Worked Examples

### Example 1: Candidate boxes from three scales

For a $640 \times 640$ input with three detection scales (strides 8, 16, and 32) and three anchors per cell:

- P3 grid: $640 / 8 = 80$, so $80 \times 80 = 6{,}400$ cells.
- P4 grid: $640 / 16 = 40$, so $40 \times 40 = 1{,}600$ cells.
- P5 grid: $640 / 32 = 20$, so $20 \times 20 = 400$ cells.
- Total predictions: $3 \times (6{,}400 + 1{,}600 + 400) = 3 \times 8{,}400 = 25{,}200$.

So the head emits 25,200 candidate boxes per image before any filtering. NMS has to reduce that set to a handful of final boxes.

### Example 2: Why NMS is a separate step

Suppose three boxes all cover one car with scores $0.91$, $0.84$, and $0.40$, and their IoUs with the top box are $0.78$, $0.62$, and $0.10$. With an NMS threshold of $0.5$:

1. Keep the $0.91$ box.
2. Suppress the $0.84$ box, since $0.78 > 0.5$.
3. Suppress the $0.40$ box, since $0.62 > 0.5$. (Its IoU with the top box is what matters, so the low score does not save it.)

Only one box survives. The $0.40$ box is removed because its IoU with the top box is $0.62$, not because of its score.

## Practice Questions

**Q1.** Name the five stages of a one-stage detector pipeline and say which stage is not a learned layer.

> **Answer:** Backbone, neck, dense head, label assignment with loss (training), and NMS (inference). NMS is a geometric post-processing step, not a learned layer.

**Q2.** A dense head predicts at strides 8, 16, and 32 with several anchors per cell. Why does it emit tens of thousands of candidate boxes per image, and which scale contributes the most?

> **Answer:** The head predicts at every grid cell and anchor of every scale, so the candidate count grows with the grid size. The stride 8 map has the finest grid and therefore the most cells, so it contributes the most candidates. This large raw set is why NMS has to reduce it to a handful of final boxes.

**Q3.** Why does an object-level detector need NMS when it outputs one box per cell?

> **Answer:** Neighboring cells and neighboring anchors can all fire on the same object. Without suppression, one car produces many overlapping boxes.

**Q4.** Two boxes overlap an object with IoU $0.7$. Their scores are $0.9$ and $0.6$. With an NMS threshold of $0.5$, which one survives?

> **Answer:** The $0.9$ box survives. The $0.6$ box is suppressed because its IoU with the kept box ($0.7 $) exceeds $0.5$.

**Q5.** Give one reason DIoU-NMS can be preferred over hard NMS.

> **Answer:** DIoU-NMS adds the center distance to the suppression test, so two boxes with a large overlap but distant centers (for example, two adjacent objects) are less likely to suppress each other.

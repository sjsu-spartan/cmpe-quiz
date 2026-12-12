# Two-Stage vs. One-Stage Detectors

> **Final exam weight:** this topic is not named in the instructor's final-exam outline, so it carries no stated weight. It is kept for cumulative review.

## Overview

Modern object detection splits into three major architectural paradigms: **two-stage detectors** (the Regions with Convolutional Neural Networks (R-CNN) to Faster R-CNN lineage), **one-stage detectors** (You Only Look Once (YOLO), Single Shot MultiBox Detector (SSD), RetinaNet), and **Transformer-based set-prediction detectors** (detection transformer (DETR), Deformable DETR, DINO). In autonomous driving perception, the central deployment decision has historically centered on the **two-stage versus one-stage tradeoff**, alongside the rapid maturation of YOLO's architecture and newer set-prediction models.

### Paradigm 1: Two-Stage Detectors (R-CNN to Faster R-CNN)

- **Philosophy:** First generate candidate object regions ("where might objects be?"), then pool per-region features to classify and refine each proposal ("what is each object, and what is its exact box?").
- **Pipeline:** $\text{Shared Backbone} \to \text{Region Proposal Network (RPN)} \to \text{RoI Feature Extraction} \to \text{Classifier + Box Regressor}$.
- **Progression:** R-CNN (external Selective Search, $2{,}000$ independent convolutional neural network (CNN) passes) $\to$ SPP-Net (shared feature map, multi-scale pooling) $\to$ Fast R-CNN (region of interest (RoI) Pooling, unified multi-task loss) $\to$ Faster R-CNN (learned RPN, fully end-to-end).
- **Strengths:** Strong accuracy and explicit second-stage localization refinement.
- **Weaknesses:** Higher latency and pipeline complexity (multiple stages, per-RoI compute, intermediate and final non-maximum suppression (NMS)).
- **Role in autonomous driving:** Less common for low-latency on-vehicle production heads, yet highly valuable offline for **high-quality auto-labeling** and as **teacher models** for knowledge distillation into faster student detectors.

### Paradigm 2: One-Stage Detectors (YOLO, SSD, RetinaNet)

- **Philosophy:** Skip explicit region proposals and predict class probabilities and bounding-box coordinates directly over dense spatial grids or anchors in a single forward pass.
- **Stable YOLO architectural grammar:** Across generations, the YOLO family follows a consistent six-stage structure:

$$
\text{Backbone} \to \text{Neck (FPN/PANet)} \to \text{Head} \to \text{Assignment} \to \text{Loss} \to \text{NMS}
$$

- **Evolution of YOLO heads:**
  - **Older YOLO (v1 to v5):** Coupled, anchor-based dense detection heads with an explicit objectness branch (introducing k-means anchors in v2, three output scales $52 \times 52, 26 \times 26, 13 \times 13$ in v3, CSPDarknet + Path Aggregation Network (PANet) + bag of tricks in v4, and grid-sensitivity fixes in v5).
  - **Newer YOLO (v6 to v11):** **Decoupled, anchor-free heads** (separating classification and regression branches) paired with **Task-Aligned Learning (TAL)** assignment and **distributional box regression (DFL)**; YOLOv10 additionally introduces NMS-free training via dual-label assignment.
- **Strengths:** High real-time throughput ($45$ to $100+$ frames per second (FPS) on graphics processing unit (GPU)) and simple, deterministic deployment on embedded hardware.
- **Weaknesses:** Severe foreground-background **class imbalance** caused by tens of thousands of dense negative anchors/grid locations (mitigated by Focal Loss in RetinaNet or dynamic assigners like TAL), and historically fewer explicit box-refinement passes than two-stage detectors.

### Paradigm 3: Transformer-Based Set-Prediction Detectors (DETR and Successors)

- **Philosophy:** Frame detection as direct set prediction: $N$ learned object queries attend globally to image features via a Transformer decoder and match one-to-one against ground truth using **Hungarian bipartite matching**, eliminating hand-designed anchors and NMS.
- **Progression:** DETR (global dense attention, slow $\approx 500$-epoch convergence, weak small-object recall) $\to$ Deformable DETR (multi-scale sparse reference-point attention, $\approx 10\times$ faster convergence) $\to$ DINO (contrastive denoising queries, leading accuracy).

## Key Concepts

| Aspect | Two-Stage (Faster R-CNN) | One-Stage (YOLO / SSD / RetinaNet) | Transformer (DETR / DINO) |
| :--- | :--- | :--- | :--- |
| Core philosophy | Propose regions, then classify/refine | Predict densely on grid/anchors in one pass | Set prediction via global attention + matching |
| Typical GPU latency (illustrative) | $\approx 20\text{ ms}$ (moderate) | $\approx 10\text{ ms}$ (real-time) | $\approx 50\text{ ms}$ (original DETR; faster in RT-DETR) |
| Illustrative COCO mAP | $\approx 42$ | $\approx 47$ to $50$ (modern YOLO) | $\approx 45$ to $53$ (DINO) |
| Post-processing | NMS required (RPN + head) | NMS required (except NMS-free variants like v10) | None (one-to-one Hungarian matching) |
| Primary strengths | High accuracy, explicit localization refinement | High speed, simple embedded deployment | Global context, anchor-free, NMS-free |
| Primary weaknesses | Latency and multi-stage pipeline complexity | Class imbalance from dense negative anchors | Slow convergence in original DETR ($\approx 500$ epochs) |
| Typical AV production role | Offline auto-labeling and teacher models | Low-latency on-vehicle detection heads | Multi-camera global context and 3D query fusion |

- **Key milestone shifts:** Learned RPN replacing Selective Search (Faster R-CNN, 2016); three multi-scale heads (YOLOv3, 2018); anchor-free detection (YOLOX, 2021); decoupled head + TAL + DFL (YOLOv8, 2023); one-to-one Hungarian matching without NMS (DETR, 2020); multi-scale sparse attention (Deformable DETR, 2021); contrastive denoising (DINO, 2022); NMS-free dual-label assignment in one-stage detectors (YOLOv10, 2024).
- **No universal accuracy hierarchy:** Modern one-stage detectors (YOLOv8 to v11) routinely match or exceed classic Faster R-CNN accuracy while running far faster, and original DETR trailed tuned CNN detectors on small objects until Deformable DETR and DINO closed the gap.

### ELI5

There are three ways to find objects. Two-stage detectors first propose places and then study each one, which is accurate but slower. One-stage detectors, like YOLO, guess boxes everywhere in a single pass, which is fast but has to deal with a huge number of empty guesses. Transformer detectors, like DETR, ask a fixed number of learned questions about the image and match answers to objects one to one, so they need no anchors or box filtering. In driving, each one tends to fit a different job: offline labeling, on-vehicle detection, or multi-camera reasoning.

## Worked Examples

**Dense negative imbalance in one-stage detectors vs. two-stage filtering.** Consider a $640 \times 640$ frame processed at Feature Pyramid Network (FPN) strides $8, 16, 32$ ($80 \times 80$, $40 \times 40$, $20 \times 20 $) with $A = 3$ anchors per cell:

$$
N_{\text{total}} = (6{,}400 + 1{,}600 + 400) \times 3 = 25{,}200\text{ dense anchor slots}
$$

Suppose a highway frame contains $10$ visible vehicles, with roughly $3$ positive anchors matched per vehicle ($30$ positives total). The negative-to-positive ratio is:

$$
\frac{25{,}200 - 30}{30} \approx 839 : 1
$$

In a two-stage detector, the RPN first discards nearly all easy background anchors and hands only $\approx 300$ to $2{,}000$ proposals (with balanced mini-batch sampling) to the second-stage classifier. In a one-stage detector, all $25{,}200$ dense locations face the classifier directly, explaining why dense negative class imbalance is a defining weakness of one-stage training that requires mechanisms like Focal Loss or dynamic assignment (TAL).

## Practice Questions

**Q1.** Contrast the core pipeline and strength/weakness tradeoff of two-stage detectors versus one-stage detectors.

> **Answer:** Two-stage detectors ($\text{Backbone} \to \text{RPN} \to \text{RoI extraction} \to \text{Classifier + Regressor} $) propose candidate regions first and refine each one, delivering strong accuracy and explicit localization refinement at the cost of higher latency and pipeline complexity. One-stage detectors (YOLO, SSD, RetinaNet) predict classes and boxes directly across dense grids or anchors in one pass, delivering high speed and simple embedded deployment while facing severe class imbalance from dense negative anchors.

**Q2.** State the six-stage stable architectural grammar of the YOLO family and describe how newer YOLO heads differ from older YOLO heads.

> **Answer:** The six-stage grammar is $\text{Backbone} \to \text{Neck} \to \text{Head} \to \text{Assignment} \to \text{Loss} \to \text{NMS}$. Older YOLO heads (v1 to v5) used coupled, anchor-based dense predictions with an explicit objectness branch, whereas newer YOLO heads (v6 to v11) use decoupled, anchor-free heads with distributional box regression (DFL) and dynamic assignment (TAL).

**Q3.** Why do autonomous driving engineering teams still maintain two-stage detectors such as Faster R-CNN even when one-stage detectors run on the vehicle?

> **Answer:** While two-stage detectors are less common for strict low-latency on-vehicle heads, their strong accuracy and explicit box refinement make them valuable for offline auto-labeling of fleet data and as high-accuracy teacher models for knowledge distillation into fast on-vehicle student detectors.

**Q4.** Which detection paradigms require NMS post-processing, which eliminate it, and what mechanism removes the need for NMS?

> **Answer:** Two-stage detectors and standard one-stage detectors require NMS because dense anchors or proposals produce multiple overlapping boxes per object. Transformer set-prediction detectors (DETR, Deformable DETR, DINO) eliminate NMS via one-to-one Hungarian bipartite matching, and NMS-free YOLO variants (such as YOLOv10) achieve the same effect via dual-label assignment during training.

**Q5.** Evaluate the claim: "Two-stage detectors are always more accurate than one-stage detectors."

> **Answer:** The claim is outdated. While early two-stage models outperformed early one-stage models (like YOLOv1 to v3) due to explicit proposal refinement, modern one-stage architectures (YOLOv8 to v11) incorporate decoupled heads, anchor-free DFL regression, and task-aligned assignment to match or exceed classic two-stage COCO mean average precision (mAP) at much lower latency.

---

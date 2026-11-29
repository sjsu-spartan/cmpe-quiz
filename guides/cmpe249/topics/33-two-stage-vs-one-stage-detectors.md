# Two-Stage vs. One-Stage Detectors

## Overview

Three distinct paradigms have dominated object detection over roughly the past decade, each solving a specific problem of its predecessor: two-stage detectors (R-CNN through Faster R-CNN), one-stage detectors (the YOLO lineage), and transformer-based set-prediction detectors (DETR and its successors).

### Paradigm 1: Two-Stage Detectors (R-CNN to Faster R-CNN)

**Philosophy:** generate proposals first, then classify and refine.

**Progression:**
- R-CNN: Selective Search generates 2,000 proposals; the CNN extracts features per proposal independently (slow, frozen features, no end-to-end training).
- SPP-Net: one CNN forward pass on the full image, with SPP pooling extracting per-region features from the shared feature map (faster, but still cannot fine-tune the CNN).
- Fast R-CNN: end-to-end training via a unified multi-task loss (trainable end-to-end, but still depends on external Selective Search proposals).
- Faster R-CNN: a Region Proposal Network replaces Selective Search, so proposals are learned too (fully end-to-end).

**Characteristics:** high accuracy, since computation can be spent refining each proposal individually; moderate speed (around 20ms per image on GPU, real-time on a GPU but not necessarily on embedded hardware); anchor-based or implicit bounding-box refinement; requires NMS post-processing to remove duplicate detections.

### Paradigm 2: One-Stage Detectors (the YOLO lineage)

**Philosophy:** divide the image into grid cells; predict all objects in a single forward pass, with no separate proposal stage.

**Progression:**
- YOLOv1: a 7x7 grid, one object per cell (fast, but limited by the one-object-per-cell assignment rule).
- YOLOv2: k-means anchor clustering and multi-scale anchors for better aspect-ratio coverage.
- YOLOv3: three output scales (52x52, 26x26, 13x13) for genuine multi-scale detection.
- YOLOv4: a CSPDarknet backbone plus a large "bag of tricks" (training-time freebies and inference-time specials) for improved accuracy.
- YOLOv5: grid-sensitivity and dimension-stability fixes for better localization behavior.
- YOLOv6 and later: anchor-free detection with Task-Aligned Learning (TAL) assignment, removing the anchor-clustering complexity entirely.
- YOLOv8: a decoupled head (separate classification and regression branches) with an improved TAL assigner.
- YOLOv10: NMS-free training via end-to-end dual-label assignment, converging stylistically toward the DETR paradigm.

**Characteristics:** real-time speed (about 45 FPS for v1, well over 100 FPS for modern versions); moderate accuracy relative to two-stage detectors, since there are fewer explicit refinement opportunities; anchor-based through v1 to v5, anchor-free from v6 onward; requires NMS post-processing except for NMS-free variants such as v10.

### Paradigm 3: Transformer-Based Detectors (DETR and successors)

**Philosophy:** frame detection as a set-matching problem; a transformer attends to global context, and Hungarian bipartite matching replaces NMS entirely.

**Progression:**
- DETR: N learned object queries, processed by a transformer decoder, matched to ground truth via the Hungarian algorithm for set prediction.
- Deformable DETR: sparse attention using a small number of reference points per scale, combined with a multi-scale feature pyramid, for roughly 10x faster convergence.
- DINO: contrastive denoising training, which adds noisy ground-truth boxes as extra decoder queries during training, improving stability and accuracy.

**Characteristics:** high accuracy, comparable to or exceeding YOLO and Faster R-CNN on modern benchmarks; slower inference for the original DETR, since Hungarian matching is roughly O(N^2) or worse in naive implementations (Deformable DETR substantially reduces this cost); anchor-free by design, since queries are abstract learned embeddings, not spatial anchors; no NMS needed, because one-to-one Hungarian matching enforces uniqueness by construction; slow convergence for the original DETR (around 500 training epochs, versus roughly 100 for YOLO and Faster R-CNN, with Deformable DETR and DINO closing this gap substantially).

## Key Concepts

- Comparison table (approximate, illustrative values from course material):

| Aspect | Two-Stage (Faster R-CNN) | One-Stage (YOLO) | Transformer (DETR) |
|---|---|---|---|
| Philosophy | Propose, then classify/refine | Grid cells predict directly | Set prediction via matching |
| Speed | ~20ms (moderate) | ~10ms (real-time) | ~50ms (slow, original DETR) |
| Accuracy (COCO mAP, illustrative) | ~42 | ~47-50 | ~45-53 |
| Post-processing | NMS required | NMS required (except NMS-free variants) | None (Hungarian matching) |
| Backbone flexibility | ResNet, EfficientNet, etc. | Any CNN | ResNet or ViT |
| Training time | ~100 epochs | ~100 epochs | ~500 epochs (original DETR) |
| Dominant/representative version | Faster R-CNN (2016) | YOLOv8 to v11 (2023-2024) | DINO (2022 onward) |

- Major architectural shifts worth memorizing by name and version: RPN replacing Selective Search (Faster R-CNN, 2016, the first fully end-to-end proposal generation); three output scales (YOLOv3, 2018, critical for small-object detection); anchor-free detection (YOLOv6, 2022, simplified hyperparameter tuning); Task-Aligned Learning assignment (YOLOv8, 2023, improved query-to-ground-truth assignment quality); Hungarian matching with no NMS (DETR, 2020, a fundamental paradigm shift); multi-scale sparse attention (Deformable DETR, 2021, roughly 10x faster convergence); contrastive denoising (DINO, 2022, pushing set-prediction detectors to state-of-the-art accuracy).

### A simple framing for each paradigm's philosophy

Two-stage detectors ask "where are objects, then what are they": propose candidate regions first, then classify and refine each one. One-stage detectors ask, for every grid cell at once, "what is in this cell": everything happens in a single forward pass with no separate proposal step. Transformer-based detectors ask "match a fixed set of predictions to the ground truth globally": there is no spatial grid or anchor box at all, just a fixed number of abstract query slots resolved via bipartite matching.

## Worked Examples

No new numerical computation beyond what appears in the individual algorithm topics (anchor counts belong to Faster R-CNN/RPN, YOLO tensor shapes belong to the respective YOLO version topics, and DETR's matching cost belongs to the DETR topic). This topic is primarily about contrasting the three paradigms' philosophies, trade-offs, and version history rather than new arithmetic.

## Practice Questions

**Q1.** Summarize the core philosophical difference between two-stage, one-stage, and transformer-based detectors in one sentence each.
> **Answer:** Two-stage: generate region proposals first, then classify and refine each one. One-stage: divide the image into a grid and predict everything for every cell in a single forward pass, with no separate proposal step. Transformer-based: predict a fixed-size set of abstract object queries and match them to ground truth globally via a bipartite matching algorithm, with no spatial grid or hand-designed anchors at all.

**Q2.** Which paradigm requires NMS post-processing, and which does not, and why?
> **Answer:** Two-stage detectors (such as Faster R-CNN) and most one-stage detectors (such as YOLO through v9) require NMS, because their dense proposal or grid-based predictions naturally produce multiple overlapping boxes for the same object that must be filtered down to one. Transformer-based detectors like DETR do not need NMS, because Hungarian bipartite matching enforces a one-to-one assignment between predictions and ground-truth objects by construction, so duplicates cannot arise in the same way. NMS-free YOLO variants (such as v10) borrow this same idea via end-to-end dual-label assignment.

**Q3.** Name the version and paradigm that introduced each of the following: (a) learned region proposals replacing a hand-crafted algorithm, (b) multi-scale detection within a single-stage detector, (c) removing anchor boxes entirely, (d) removing NMS entirely via matching.
> **Answer:** (a) Faster R-CNN (two-stage, 2016) introduced the RPN, replacing Selective Search with learned proposals. (b) YOLOv3 (one-stage, 2018) introduced three output scales for multi-scale detection. (c) YOLOv6 (one-stage, 2022) introduced anchor-free detection. (d) DETR (transformer-based, 2020) introduced Hungarian matching, eliminating NMS by construction; YOLOv10 later brought a similar NMS-free property to the one-stage family via dual-label assignment.

**Q4.** Why does the original DETR require roughly 500 training epochs, far more than the roughly 100 epochs typical for YOLO or Faster R-CNN, and which successor addresses this?
> **Answer:** The original DETR's slow convergence stems largely from its dense, global self-attention and from the Hungarian matching process needing many epochs to stabilize which queries specialize in which kinds of objects. Deformable DETR addresses this by restricting attention to a small number of sparse, learned reference points per scale instead of attending densely over the whole feature map, which yields roughly 10x faster convergence while also improving small-object detection through its multi-scale design.

**Q5.** A colleague claims "two-stage detectors are always more accurate than one-stage detectors, and transformer-based detectors are always more accurate than both." Evaluate this claim using the paradigm comparison.
> **Answer:** This claim is an oversimplification. While two-stage detectors have historically tended to be more accurate than early one-stage detectors (such as YOLOv1 to v3) because they spend extra computation refining proposals, modern one-stage detectors (YOLOv8 to v11) can match or exceed classic two-stage accuracy while running far faster. Similarly, while DETR-family models (especially DINO) can achieve state-of-the-art accuracy, the original DETR converged slowly and initially lagged well-tuned one-stage detectors on small objects; it took Deformable DETR and DINO's specific innovations to close that gap. Accuracy depends heavily on the specific version, training recipe, and dataset, not solely on which of the three paradigms is used.

# Camera Perception: the CNN Detector Era (Two-Stage, One-Stage, Segmentation)

## Overview

The deck marks 2016 as the year real-time object detection and segmentation became "practical enough" for autonomous vehicle (AV) stacks. This period defines what the deck calls the CNN detector era, during which camera-based perception split into two competing design philosophies: two-stage detectors and one-stage detectors.

Two-stage detectors, exemplified by the R-CNN lineage (R-CNN, Fast R-CNN, Faster R-CNN), prioritize high accuracy by first generating region proposals and then classifying and refining each proposed region. The deck describes this family as being used for detecting vehicles, pedestrians, and signs, where accuracy on safety-critical object classes matters most. One-stage detectors, such as YOLO, SSD, and RetinaNet, instead treat real-time performance as the primary design objective, skipping the separate proposal stage. Because of this, the deck identifies one-stage detectors as a better fit for embedded autonomy, where compute and latency budgets are tight.

Regardless of which family is used, the deck identifies a shared "limit" of 2D CNN-based perception as a whole. Both two-stage and one-stage detectors operate on, and output results in, the 2D image plane. This image-plane output is hard to reason about in metric 3D space, which is what a driving system actually needs (distances, positions on the road, physical extents). Additionally, because each camera produces its own independent 2D output, fusing detections across multiple cameras is brittle, since there is no shared 3D frame of reference to reconcile overlapping or conflicting detections.

This limitation leads to what the deck frames as the central "research lesson" of the CNN detector era: accurate 2D perception turned out to be necessary but not sufficient for driving decisions. Even a highly accurate 2D detector does not, by itself, give a driving system what it needs to act safely. Driving decisions require reasoning in metric space, temporal consistency across frames (tracking objects over time, not just detecting them in isolation), and interaction reasoning (understanding how agents will affect each other). This lesson is presented as a key motivation for the architectural shifts that followed the CNN detector era, including the move toward 3D-aware and BEV-based representations.

## Key Concepts

- **2016 as the inflection point:** the deck's own words are that "by 2016, real-time object detection and segmentation became practical enough for AV stacks."
- **Two-stage detectors:** R-CNN -> Fast R-CNN -> Faster R-CNN lineage; prioritize high accuracy via region proposals; used for vehicles, pedestrians, and signs.
- **One-stage detectors:** YOLO, SSD, RetinaNet; real-time design objective; described as a better fit for embedded autonomy than two-stage detectors.
- **Shared limit of 2D CNN perception:** image-plane output, which is hard to reason about in metric 3D space, combined with brittle per-camera fusion when multiple cameras are involved.
- **Research lesson:** accurate 2D perception is necessary but not sufficient for driving; driving decisions additionally require metric space reasoning, temporal consistency, and interaction reasoning.

## Worked Examples

No numerical worked example for this topic; it is primarily conceptual.

## Practice Questions

**Q1.** Why does the deck identify 2016 as a turning point for camera-based AV perception?

> **Answer:** The deck states that by 2016, real-time object detection and segmentation had become practical enough for AV stacks, marking the point when CNN-based detectors became viable for deployment rather than purely a research curiosity.

**Q2.** Contrast the primary design priority of two-stage detectors with that of one-stage detectors, per the deck.

> **Answer:** Two-stage detectors (the R-CNN lineage) prioritize high accuracy, achieved through a region-proposal stage, and are used for vehicles, pedestrians, and signs. One-stage detectors (YOLO, SSD, RetinaNet) prioritize real-time performance as their primary design objective, making them a better fit for embedded autonomy.

**Q3.** Even if a 2D detector achieves near-perfect accuracy on vehicles and pedestrians, why would the deck still call it insufficient for driving?

> **Answer:** The deck's stated research lesson is that accurate 2D perception is necessary but not sufficient. Driving decisions require metric space reasoning (knowing actual distances and extents, not just image-plane boxes), temporal consistency (tracking across frames), and interaction reasoning (how agents affect each other), none of which a 2D detector alone provides.

**Q4.** What specific problem arises when fusing detections from multiple cameras in a purely 2D CNN detector pipeline?

> **Answer:** The deck states that per-camera fusion is brittle because each camera's output lives in its own 2D image plane; there is no shared metric 3D frame to reconcile detections from different cameras, making it hard to combine them reliably.

**Q5.** Name the three detector families the deck places under "one-stage detectors."

> **Answer:** YOLO, SSD, and RetinaNet, all described as treating real-time design as the primary objective and as being a better fit for embedded autonomy than the two-stage R-CNN lineage.

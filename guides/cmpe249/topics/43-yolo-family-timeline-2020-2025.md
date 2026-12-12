# YOLO Family Timeline (2020 to 2025)

> **Final exam weight:** Module 1, Modern 2D Object Detection and Transformer Detectors: **20% of the exam** (pre-midterm), the instructor's figure. Topic: Convolutional neural network (CNN) backbones and feature aggregation, about **6.7% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

## Overview

The You Only Look Once (YOLO) family did not follow a single line of development. Each version borrowed a design idea from elsewhere and combined it with an engineering target, such as deployment speed, accuracy at a fixed latency, or a single framework for several tasks. The lecture deck compresses 2020 to 2025 into a timeline, and each entry names the idea that defined that year. Reading the timeline as a sequence of design choices, rather than a list of version numbers, is what makes the later notes (CSPNet, Efficient Layer Aggregation Network (ELAN), anchor-free heads, dynamic assignment, Distribution Focal Loss (DFL)) easy to place.

The deck's timeline is a summary. It names one or two defining ideas per release and gives reference years. It is not a complete history, and it omits releases that the course does not use.

## Key Concepts

- **2020, YOLOv5.** PyTorch-first engineering and a practical deployment ecosystem. The deck's point is the tooling, not a new head.
- **2021, YOLOX.** Anchor-free detection, a decoupled head, and the SimOTA label assignment.
- **2022, YOLOv6, PP-YOLOE, and YOLOv7.** Industrial deployment, Task-Aligned (TAL) or ET-head designs, and a trainable bag of freebies. The deck groups YOLOv7 here because its ELAN backbone and training recipe targeted deployment.
- **2023, YOLOv8.** A unified task framework (detection, segmentation, pose, classification), an anchor-free head, and DFL-based box localization.
- **2024, YOLOv9, YOLOv10, and YOLO11.** Programmable Gradient Information (PGI) with GELAN (YOLOv9), NMS-free detection (YOLOv10), and the Ultralytics YOLO11 family.
- **2025, YOLOv12 and YOLOE.** An attention-centric YOLO and promptable open-vocabulary detection and segmentation.
- **Recurring themes.** Anchor-free heads, decoupled heads, dynamic label assignment, distribution-based box regression, and attention blocks. Each later section of the course follows one of these threads.

### ELI5

The YOLO family is like a series of cars from one company. Each model keeps the basic shape of a car but changes one part to go faster, use less fuel, or handle a new road. The timeline tells you which part changed in each model.

## Worked Examples

### Example 1: Reading the timeline

Question: which design thread first appears in 2021 and is still present in the 2023 release?

1. The 2021 entry (YOLOX) names an anchor-free head and a decoupled head.
2. The 2023 entry (YOLOv8) names an anchor-free head and DFL-based localization.
3. The anchor-free head is in both. The decoupled head is also named in both, since the deck lists it as part of the YOLOv8 head.

Answer: the anchor-free head, which the deck gives as one of the defining changes from YOLOX onward.

### Example 2: Why the deck groups YOLOv7 with 2022

The deck places YOLOv7 under 2022 with the industrial-deployment entries (YOLOv6 and PP-YOLOE). The grouping reflects the deck's framing that 2022 is about deployment and trainable bag-of-freebies, not that YOLOv7 was released in a single fixed month. For exam purposes, use the deck's grouping.

## Practice Questions

**Q1.** Which 2021 detector introduced the anchor-free head and SimOTA assignment, according to the deck?

> **Answer:** YOLOX.

**Q2.** Which release in the deck introduced DFL-based localization and an anchor-free head in a unified task framework?

> **Answer:** YOLOv8 (2023).

**Q3.** What did the deck mean by "industrial deployment" for the 2022 entries?

> **Answer:** The 2022 releases (YOLOv6, PP-YOLOE, YOLOv7) emphasized engineering for production inference speed and training recipes that improve accuracy without adding inference cost (the deck's "trainable bag-of-freebies").

**Q4.** Which 2024 release is described as NMS-free?

> **Answer:** YOLOv10.

**Q5.** Name two design threads that recur across the timeline.

> **Answer:** Any two of: anchor-free heads, decoupled heads, dynamic label assignment, distribution-based box regression, and attention blocks.

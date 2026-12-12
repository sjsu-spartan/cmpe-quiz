# YOLO11: C3k2, SPPF, and C2PSA Attention

> **Final exam weight:** Module 1, Modern 2D Object Detection and Transformer Detectors: **20% of the exam** (pre-midterm), the instructor's figure. Topic: Convolutional neural network (CNN) backbones and feature aggregation, about **6.7% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

## Overview

YOLO11 is the Ultralytics release that the lecture deck places in 2024 with YOLOv9 and YOLOv10. The deck describes it as a practical production stack: detection, segmentation, classification, pose, oriented boxes, tracking, export, and deployment workflows. Its architecture changes the YOLOv8 building blocks in two main ways. The C3 blocks become cross-stage partial block with configurable kernel size (C3k2) blocks, which allow a custom kernel size inside the bottleneck, and a cross-stage partial block with parallel spatial attention (C2PSA) block adds parallel spatial attention at the end of the backbone.

The deck frames the design pressure as deployment: a detector must export cleanly to Open Neural Network Exchange (ONNX), TensorRT, OpenVINO, CoreML, mobile, or edge accelerators, and must keep post-processing and branch complexity low. YOLO11 and YOLOv12 are shown side by side as efficiency and attention trade-offs.

## Key Concepts

- **C3k2.** A variant of the C3 block that allows custom kernel sizes inside its bottleneck. The deck describes C3k as a C3 with configurable kernels, and C3k2 as the YOLO11 block built on it.
- **Spatial Pyramid Pooling Fast (SPPF).** Spatial Pyramid Pooling, Fast. The deck lists it with C3k2 and C2PSA as the new modules of YOLO11.
- **C2PSA.** A Cross Stage Partial block with Parallel Spatial Attention. It applies a series of parallel spatial attention (PSA) blocks, each with self-attention and a feed-forward step, to enhance spatial features.
- **Attention in YOLO11.** The deck calls YOLO11's attention block C2PSA. YOLOv12 is the attention-centric release that goes further; YOLO11 keeps the convolutional design and adds attention at one stage.
- **Head.** The YOLOv8 decoupled, anchor-free head with Distribution Focal Loss (DFL) remains in YOLO11 (Parts 48 and 50).
- **Production focus.** The deck's point is that YOLO11 is designed to export and deploy, not only to score well on a benchmark.

### ELI5

YOLO11 keeps the YOLOv8 machine but swaps in some better parts. The C3k2 blocks let the engineer choose the size of the small window that looks at the picture. C2PSA adds a spotlight that looks across the whole picture to find important areas. The machine is still built to run fast on a phone or a car computer.

## Worked Examples

### Example 1: Where attention sits

YOLO11's attention block sits at the end of the backbone and feeds the neck. The neck then fuses the backbone's P3, P4, and P5 outputs as in YOLOv8. For a $640 \times 640$ input, the P5 map is $20 \times 20$, so the spatial attention in C2PSA operates on $20 \times 20 = 400$ positions. (The deck places C2PSA at the backbone end. The grid size follows from the input and stride, not from the deck.)

### Example 2: Why a custom kernel matters

A C3k2 bottleneck with kernel size 3 sees a $3 \times 3$ window per convolution. A kernel of size 5 sees a $5 \times 5$ window. Doubling the kernel area from $3 \times 3 = 9$ to $5 \times 5 = 25$ widens the receptive field per layer, at the cost of more multiply-adds per output value. The deck's point is that the kernel size is a configurable choice, not a fixed value.

## Practice Questions

**Q1.** What does C3k2 change relative to the C3 block?

> **Answer:** It allows custom kernel sizes inside the bottleneck.

**Q2.** What does C2PSA stand for, and what does it add?

> **Answer:** A Cross Stage Partial block with Parallel Spatial Attention. It adds spatial attention built from PSA blocks.

**Q3.** Which three new modules does the deck list for YOLO11?

> **Answer:** C3k2, SPPF, and C2PSA.

**Q4.** Which release does the deck call attention-centric, and which one is YOLO11?

> **Answer:** YOLOv12 is the attention-centric release. YOLO11 is the production-focused release that adds C2PSA attention at one stage.

**Q5.** Which head does YOLO11 keep from YOLOv8?

> **Answer:** The decoupled, anchor-free head with DFL.

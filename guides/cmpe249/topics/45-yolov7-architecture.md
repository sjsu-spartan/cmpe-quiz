# YOLOv7 Architecture: ELAN Backbone and Trainable Bag-of-Freebies

> **Final exam weight:** Module 1, Modern 2D Object Detection and Transformer Detectors: **20% of the exam** (pre-midterm), the instructor's figure. Topic: Convolutional neural network (CNN) backbones and feature aggregation, about **6.7% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

## Overview

YOLOv7 (Wang, Bochkovskiy, and Liao, CVPR 2023) is a real-time one-stage detector built on the Efficient Layer Aggregation Network (ELAN) design. Its main claims, as the lecture deck gives them, are an efficient backbone that controls gradient paths, and a training recipe (the trainable bag-of-freebies) that improves accuracy during training without adding inference cost. The deck places YOLOv7 in the 2022 deployment entries of the family timeline and contrasts it with YOLOv8, which keeps the ELAN idea and changes the head.

The architecture keeps the standard stages: a backbone, a feature aggregation neck, and a detection head at three scales. The distinctive part is the ELAN block in the backbone and neck, which splits and recombines features so that gradient paths stay short and varied.

*Background, not on the slides:* the block-level YOLOv7 details (RepConv, MP downsampling, SPPCSPC, and the identity-branch removal) come from the YOLOv7 paper, not the lecture decks. The decks give only the ELAN design and the trainable bag-of-freebies.

## Key Concepts

- **ELAN block.** Efficient Layer Aggregation Networks control the shortest and longest gradient paths inside a block. Features are split across several parallel convolution branches, and the branch outputs are concatenated. The deck presents the ELAN design as the reason YOLOv7's backbone converges well.
- **Gradient path design.** The deck emphasizes that a deeper network needs its gradient paths managed, not just more layers. This is the same concern as the degradation problem in Part 44.
- **Trainable bag-of-freebies.** Training-time improvements that add no inference cost. The deck names this as a defining feature of the 2022 deployment entries.
- **Heads and scales.** YOLOv7 predicts at three scales (P3, P4, P5), following the YOLOv3 to YOLOv5 pattern of dense heads on a feature pyramid.
- **Relation to YOLOv8.** The deck notes that YOLOv8's backbone follows the ELAN concept, with C3 blocks replaced by cross-stage partial bottleneck with two convolutions (C2f). YOLOv8 also changes the head to decoupled and anchor-free.

### ELI5

YOLOv7 is a detector that sends the picture through a set of short paths and one longer path, then merges them back. Because the signal to learn from can reach the early layers along several routes, the model learns faster and more reliably. It also has tricks used only during training that make the final model more accurate without slowing it down when it runs.

## Worked Examples

### Example 1: Prediction count at three scales

YOLOv7 predicts on P3, P4, and P5 like YOLOv3 to YOLOv5. For a $640 \times 640$ input and three anchors per cell:

- P3: $80 \times 80 \times 3 = 19{,}200$ predictions.
- P4: $40 \times 40 \times 3 = 4{,}800$ predictions.
- P5: $20 \times 20 \times 3 = 1{,}200$ predictions.
- Total: $25{,}200$ predictions before non-maximum suppression (NMS).

This is the same count as YOLOv3 for the same input and anchor setup. The change in YOLOv7 is in the backbone and training recipe, not in the number of candidate predictions.

### Example 2: Which change is training-only

A training-only technique adds computation during training and is removed for inference. If a trick adds a branch during training that is dropped at deployment, its inference cost is zero. The deck's phrase for this group is "trainable bag-of-freebies": the accuracy gain comes from training, and the speed at inference is unchanged.

## Practice Questions

**Q1.** What design does YOLOv7's backbone use to control gradient paths?

> **Answer:** The ELAN block, which controls the shortest and longest gradient paths inside a block.

**Q2.** Why does the deck say a deeper network needs its gradient paths managed, and how does this connect YOLOv7 to the degradation problem?

> **Answer:** Adding layers alone does not guarantee better training, because the learning signal has to reach the early layers. This is the same concern as the degradation problem in Part 44. YOLOv7's ELAN block splits and recombines features so that gradient paths stay short and varied, which keeps a deep backbone trainable.

**Q3.** What is a trainable bag-of-freebies technique, in one sentence?

> **Answer:** A training-time improvement that raises accuracy without adding inference cost, because the extra computation is removed or merged before deployment.

**Q4.** Which later version keeps the ELAN concept and replaces the C3 blocks with C2f?

> **Answer:** YOLOv8.

**Q5.** Which scales does YOLOv7 predict on?

> **Answer:** P3, P4, and P5 (strides 8, 16, and 32).

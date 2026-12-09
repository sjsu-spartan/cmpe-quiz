# The Decoupled Head: Separate Classification and Regression Branches

> **Final exam weight:** Module 1, Modern 2D Object Detection and Transformer Detectors: **20% of the exam** (pre-midterm), the instructor's figure. Topic: Anchor-free detection and label assignment, about **6.7% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M1 | phase=pre | topic="Anchor-free detection and label assignment" | weight=20.0% -->

## Overview

A detection head must answer two questions at each location: what object is here (classification), and where are its edges (regression). A coupled head answers both with one shared stack of convolutions and one output tensor. A decoupled head gives each question its own branch. The lecture deck argues that a single head forces one feature stream to optimize two gradients that can conflict, so a decoupled head lets classification focus on semantics while regression focuses on geometry.

The deck names YOLOX as the 2021 release that introduced the decoupled head with anchor-free prediction, and notes that YOLOv8 and YOLOv6 use related decoupled designs. In YOLOv8 the deck lists the head as "decoupled structure, separating the classification and detection heads" together with the switch to anchor-free.

## Key Concepts

- **Coupled head.** One shared feature stream predicts class scores and box offsets at each location. The deck says this forces a single stream to optimize incompatible gradients.
- **Decoupled head.** Two branches, one for classification and one for regression. Each branch can learn features suited to its task.
- **What the regression branch predicts.** Box location, scale, IoU quality, and, in YOLOv8, a distribution over edge distances (Part 50).
- **What the classification branch predicts.** The class score for each location.
- **Where it appears.** YOLOX (2021), YOLOv6, and YOLOv8 in the deck. The deck notes that YOLOv8's decoupled head is also anchor-free.
- **Relation to assignment.** A decoupled head is often trained with dynamic assignment (Part 49), since the classification score and the box quality are then learned together.

### ELI5

Imagine one person who has to both name a bird and measure its wings at the same time. They get confused and do both badly. A decoupled head gives one person the naming job and another person the measuring job, so each does their part well.

## Worked Examples

### Example 1: Output channels for a head

A head predicts $C$ classes and 4 box values per location. For a coupled head with one output tensor, the channel count is $C + 4$. For a decoupled head with two branches, the classification branch outputs $C$ channels and the regression branch outputs 4 channels, so the total is still $C + 4$. The difference is that the two sets of outputs come from separate convolution stacks.

For $C = 80$ (COCO), both designs output $84$ channels in total per location. The change is how those channels are computed, not how many there are.

### Example 2: Why shared gradients matter

Suppose one location is a confident object (classification target 1) with a poorly placed box (IoU 0.4). A coupled head receives one gradient signal from the shared features. A decoupled head sends the classification gradient to the classification branch and the box gradient to the regression branch, so a bad box does not directly weaken the class score. This is the deck's argument, stated in its own terms.

## Practice Questions

**Q1.** What problem does the deck say a coupled head has?

> **Answer:** A single feature stream must optimize classification and regression gradients that can be incompatible.

**Q2.** Which 2021 release introduced the decoupled head in the deck's timeline?

> **Answer:** YOLOX.

**Q3.** Does decoupling the head change the total number of output values per location compared with a coupled head? Explain.

> **Answer:** No. The classification and box outputs are the same set of values as in a coupled head. The change is in how they are computed: each task gets its own branch, so the two losses no longer share one feature stream.

**Q4.** Name two things the deck says the regression branch predicts.

> **Answer:** Any two of: box location, scale, IoU quality, and a distribution over box distances.

**Q5.** In YOLOv8, what else changes together with the decoupled head?

> **Answer:** The head switches from anchor-based to anchor-free prediction.

# Scaled-YOLOv4: Scaling the Whole Detector

> **Final exam weight:** Module 1, Modern 2D Object Detection and Transformer Detectors: **20% of the exam** (pre-midterm), the instructor's figure. Topic: CNN backbones and feature aggregation, about **6.7% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M1 | phase=pre | topic="CNN backbones and feature aggregation" | weight=20.0% -->

## Overview

Scaled-YOLOv4 (Wang, Bochkovskiy, and Liao, CVPR 2021) asks how to make a CSP-based detector bigger or smaller without breaking its balance. The lecture deck's answer is that scaling must change the whole detector together: input resolution, depth, width, neck levels, head levels, and the label assignment. Scaling the backbone alone is not enough, because a larger backbone feeding a small neck and head leaves the extra capacity unused, and stacking depth alone can create optimization problems and memory bottlenecks.

The deck presents three model sizes, P5, P6, and P7, that add levels and larger inputs for higher accuracy at higher cost. It calls Scaled-YOLOv4 a bridge between YOLOv4 engineering and later systematic scaling. The paper's contribution is the recipe for scaling a CSP detector, not a new backbone.

## Key Concepts

- **Why scaling is hard.** The deck lists three problems: adding depth alone can create optimization difficulty, CSP splits feature flows to reduce duplicate gradients and memory traffic, and larger models add deeper levels and larger inputs for higher AP at higher cost.
- **Scale the detector, not the backbone.** The deck defines the scale as the set {input resolution, depth, width, neck levels, head levels, assignment}. Changing one element without the others leaves the detector unbalanced.
- **CSP principle.** Split the feature map into two paths, send one through the computation block and merge the other back. The gradient paths stay distinct, which reduces duplicate gradient information and the memory traffic of the block.
- **P5, P6, and P7.** The model names refer to the number of pyramid levels in the output. P5 predicts on strides 8, 16, and 32. P6 and P7 add the strides 64 and 128 levels, which suit larger inputs and larger objects.
- **Why more levels help large inputs.** A larger input is processed with more levels so the deepest prediction grid still covers the object sizes that matter at that resolution.

### ELI5

Imagine you have a bike and want a bigger bike. Making only the frame bigger would leave small wheels and a weak chain. Scaled-YOLOv4 grows the frame, the wheels, and the chain together, so the bike still rides well at the new size. A detector has the same issue: the input size, the depth, the width, and the output heads all need to grow together.

## Worked Examples

### Example 1: Output grid sizes per level

For an input of $640 \times 640$, each pyramid level divides the input by its stride:

- P3 (stride 8): $640 / 8 = 80$, grid $80 \times 80$.
- P4 (stride 16): $640 / 16 = 40$, grid $40 \times 40$.
- P5 (stride 32): $640 / 32 = 20$, grid $20 \times 20$.
- P6 (stride 64): $640 / 64 = 10$, grid $10 \times 10$.
- P7 (stride 128): $640 / 128 = 5$, grid $5 \times 5$.

Adding P6 and P7 adds $10^2 + 5^2 = 125$ cells per anchor, which is small compared with the $6{,}400$ cells at P3. The extra levels cover large objects without changing the dense small-object grid.

### Example 2: Why a backbone-only change is not enough

Suppose a detector doubles its backbone width but keeps the neck and head at 256 channels. Every feature the backbone produces is then reduced to 256 channels before the head. The extra backbone capacity is only useful if the neck and head can carry it through, which is why the deck changes all the elements together. (This is an illustrative example, not a figure from the deck.)

## Practice Questions

**Q1.** Name the elements that the deck says a scaling recipe must change together.

> **Answer:** Input resolution, depth, width, neck levels, head levels, and label assignment.

**Q2.** How does the P6 grid compare with the P5 grid for the same input, and which objects does it suit?

> **Answer:** P6 has stride 64 and P5 has stride 32, so P6 has a coarser grid with fewer cells. Each P6 cell covers a larger area of the image, which suits larger objects and larger inputs.

**Q3.** Why does the CSP principle reduce memory traffic?

> **Answer:** CSP sends only part of the feature map through the computation block and merges the rest back at the end, so the block processes fewer channels and the gradient paths are not duplicated.

**Q4.** Why does adding depth alone not always improve a detector?

> **Answer:** The deck gives two reasons: depth can create optimization difficulty, and deeper stacks add memory bottlenecks without a matching increase in the other scale elements.

**Q5.** What is the main claim of the Scaled-YOLOv4 paper, according to the lecture deck?

> **Answer:** The paper's contribution is a practical recipe for scaling CSP-based detectors (scale input, depth, width, neck, head, and assignment together), not a new backbone.

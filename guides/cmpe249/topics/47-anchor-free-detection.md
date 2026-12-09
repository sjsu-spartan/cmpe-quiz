# Anchor-Free Detection: From Grid Anchors to Point Centers

> **Final exam weight:** Module 1, Modern 2D Object Detection and Transformer Detectors: **20% of the exam** (pre-midterm), the instructor's figure. Topic: Anchor-free detection and label assignment, about **6.7% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M1 | phase=pre | topic="Anchor-free detection and label assignment" | weight=20.0% -->

## Overview

Anchor-based detectors predict offsets $(\Delta x, \Delta y, \Delta w, \Delta h)$ relative to a set of pre-defined boxes, called anchors, placed on every feature cell. The anchor shapes are hand-designed or clustered from the training data, so they add hyperparameters and must match the object sizes in the dataset. Anchor-free detectors remove the anchors. Each feature cell predicts a point's position and distances to the box edges, or a distribution over them, directly.

The lecture deck gives three reasons anchor-free won: fewer hand-designed priors, simpler hyperparameters, and better compatibility with dynamic label assignment. Anchor-free does not remove the need for a rule that decides which feature cells are positives. It moves that decision to the assignment step, which is covered in Part 49.

## Key Concepts

- **Anchor-based regression.** The network predicts $\Delta x, \Delta y, \Delta w, \Delta h$ relative to each anchor. The anchors must be designed for the dataset.
- **Anchor-free regression.** The network predicts a center point and distances to the four box edges, or a distribution over those distances (Part 50).
- **Why anchor-free won.** The deck lists fewer hand-designed priors, simpler hyperparameters, and compatibility with dynamic assignment. These are the three points the deck states, not a complete list of effects.
- **Score and box.** The deck writes the detection as $b = (x, y, w, h)$ and the score as $s = p(\text{object}) \cdot p(\text{class} \mid \text{object})$. An anchor-free head predicts both for each cell.
- **Key tradeoff.** The model still needs a principled rule for which feature cells become positives. Anchor-free does not remove the question, it changes where it is answered.
- **Practical consequence.** The deck's conclusion is that most modern real-time detectors optimize assignment and localization more than raw backbone depth.

### ELI5

An anchor-based detector is like a teacher who gives every student a set of standard answer sheets with boxes already drawn and asks which sheet is closest. An anchor-free detector asks each spot in the picture to say where the middle of an object is and how far the edges are from there. The second way needs fewer pre-made sheets, so there is less to set up by hand.

## Worked Examples

### Example 1: Anchor count versus cell count

Suppose a detector uses 9 anchors per cell, and P3 is $80 \times 80$.

- Anchor-based predictions on P3: $80 \times 80 \times 9 = 57{,}600$, each needing a shape chosen in advance.
- Anchor-free predictions on P3: $80 \times 80 = 6{,}400$, one per cell.

The anchor-free head has one ninth of the candidate predictions on the same grid, and no anchor shapes to tune. (This is an illustrative count with 9 anchors, not a figure from the deck.)

### Example 2: Center-based positives

If the ground-truth box is $[100, 60, 220, 180]$ in pixels, its center is $((100 + 220)/2, (60 + 180)/2) = (160, 120)$. An anchor-free head makes cells near that center positive. The cell at $(160, 120)$ on a stride-8 grid is cell $(20, 15)$, since $160 / 8 = 20$ and $120 / 8 = 15$.

## Practice Questions

**Q1.** What does an anchor-based detector predict, relative to what?

> **Answer:** Offsets $(\Delta x, \Delta y, \Delta w, \Delta h)$ relative to pre-defined anchor boxes.

**Q2.** Name the three reasons the deck gives for anchor-free detectors winning.

> **Answer:** Fewer hand-designed priors, simpler hyperparameters, and better compatibility with dynamic label assignment.

**Q3.** Why does the deck say an anchor-free head makes the cells near the ground-truth center positive, rather than every cell inside the box?

> **Answer:** Cells near the center see balanced context and give tighter boxes, while cells near the box edge sit mostly on background. Choosing positives is still a rule the model needs, and it is handled in the assignment step (Part 49).

**Q4.** What does an anchor-free head predict for each feature cell, in place of offsets from an anchor?

> **Answer:** A point position and the distances to the four box edges (or a distribution over those distances, Part 50), together with a score, so no anchor shape has to be chosen in advance.

**Q5.** Does anchor-free detection remove the need to decide which cells are positives? Explain.

> **Answer:** No. The deck says the model still needs a principled rule for choosing positives. Anchor-free changes the rule's inputs (center and distances instead of anchor IoU), not the need for one.

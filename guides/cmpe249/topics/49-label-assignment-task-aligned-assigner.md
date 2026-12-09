# Label Assignment: The Task-Aligned Assigner

> **Final exam weight:** Module 1, Modern 2D Object Detection and Transformer Detectors: **20% of the exam** (pre-midterm), the instructor's figure. Topic: Anchor-free detection and label assignment, about **6.7% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M1 | phase=pre | topic="Anchor-free detection and label assignment" | weight=20.0% -->

## Overview

Label assignment decides which predictions are trained as positives for each ground-truth object. The lecture deck calls it "the hidden engine of modern detectors." The old rule in anchor-based detectors is fixed: a box is positive if its anchor's IoU with the ground truth crosses a threshold. That rule is easy to implement but brittle, because it ignores how well the prediction actually scores.

Modern detectors choose positives dynamically. The deck contrasts the old view (fixed anchors) with the modern one (dynamic matching by a cost that combines classification confidence, localization quality, and a center prior). The Task-Aligned Assigner (TAL) is the deck's example of the modern rule. It comes from TOOD and is used in YOLOv6, PP-YOLOE, and YOLOv8.

## Key Concepts

- **Old rule.** Fixed anchor IoU threshold. Easy to implement, brittle to the scale and shape of objects.
- **Modern rule.** Dynamic matching. Each candidate's cost combines classification confidence, localization quality, and a center prior.
- **The research question.** The deck frames it as two questions: which samples should teach the detector, and how many positives should each object get.
- **TAL (Task-Aligned Assigner).** The deck names the TaskAlignedAssigner from TOOD and says YOLOv8 adopts it. It aligns the positive choice with the same quality measure the classification head is trained to predict.
- **Other examples in the deck.** SimOTA (YOLOX), Task-Aligned Learning (PP-YOLOE and YOLOv6), and consistent dual assignments (YOLOv10).
- **Why alignment matters.** If the classifier and the assigner use different notions of a good box, the top-scoring box at inference may not be the one the classifier was trained to rank highest. Aligning the two removes that mismatch.

The deck names TAL but does not write out its score formula. The exact TAL metric used in YOLOv8 is background, not on the slides: the implementation scores each candidate as $t = s^{\alpha} u^{\beta}$ with classification score $s$ and CIoU-based localization quality $u$, takes the top-$k$ candidates per object, and re-normalizes soft targets from the alignment scores. The exponents and $k$ used in code are implementation choices and are not given in the course decks.

### ELI5

Old assignment is like giving a seat on the bus to anyone who lives within a fixed number of blocks of the stop. Dynamic assignment is like picking the riders who will actually use the seat well, based on how close they are and how likely they are to get on. Task-aligned assignment also makes sure the rule for picking riders and the rule for scoring them agree.

## Worked Examples

### Example 1: Fixed threshold versus a cost

A fixed IoU threshold of 0.5 labels a candidate positive or negative with no regard to its score. Two candidates with IoU 0.52 and 0.48 get opposite labels, even if the 0.48 candidate has a much higher class score.

A cost-based rule ranks candidates by a combined score instead of applying one cutoff. The candidate with the better combined score is chosen, so the decision uses classification confidence and localization together.

(This comparison is an illustration of the two rule types the deck contrasts. The deck does not give these numbers.)

### Example 2: Which view fits a decoupled head

A decoupled head (Part 48) trains the classification and regression branches separately. An assigner that ranks by the same quality measure as the classifier keeps the two branches consistent. This is why the deck lists the decoupled head and TAL together under YOLOv8.

## Practice Questions

**Q1.** What is the old anchor-based rule for choosing positives?

> **Answer:** A box is positive if its anchor IoU with the ground truth crosses a fixed threshold.

**Q2.** Name the three factors the deck says the modern cost combines.

> **Answer:** Classification confidence, localization quality, and a center prior.

**Q3.** Which assigner does the deck name for YOLOv8, and which original work does it come from?

> **Answer:** The TaskAlignedAssigner, from TOOD.

**Q4.** Name two other assigners the deck lists.

> **Answer:** Any two of: SimOTA (YOLOX), Task-Aligned Learning (PP-YOLOE and YOLOv6), and consistent dual assignments (YOLOv10).

**Q5.** Why can a fixed IoU threshold be brittle?

> **Answer:** It ignores the prediction's score, so a candidate just above or just below the cutoff gets a label regardless of how well it would rank.

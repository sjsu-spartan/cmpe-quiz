# Distribution Focal Loss: Box Regression as a Distribution

> **Final exam weight:** Module 1, Modern 2D Object Detection and Transformer Detectors: **20% of the exam** (pre-midterm), the instructor's figure. Topic: Anchor-free detection and label assignment, about **6.7% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M1 | phase=pre | topic="Anchor-free detection and label assignment" | weight=20.0% -->

## Overview

Standard box regression predicts one continuous number for each edge distance. Distribution Focal Loss (DFL) changes the target. It quantizes the continuous box target (for example, $x_{\min}$, $y_{\min}$, $x_{\max}$, $y_{\max}$) into discrete bins, and the network predicts a probability distribution over those bins instead of a single value. The predicted box edge is the expectation of that distribution, which gives sub-bin precision.

The lecture deck presents DFL as the localization method used in YOLOv8's anchor-free head, and cites Generalized Focal Loss as its source. In the YOLOv8 detection loss, DFL is combined with a CIoU loss for the box term.

## Key Concepts

- **Quantize the target.** The continuous box edge is mapped to bins over a fixed range. The deck describes the target as a distribution over these bins.
- **Predict a distribution.** The network outputs a probability for each bin. The deck calls the predicted value the integral over the distribution.
- **Expectation gives sub-bin precision.** Neighboring bins carry the uncertainty, and the expected value falls between bins. The deck states that this allows sub-bin precision.
- **Loss.** DFL compares the predicted distribution with the ground-truth distribution, which sits on the two bins adjacent to the true value.
- **reg_max.** In YOLOv8, reg_max is the number of bins per edge. The continuous offset range is divided into reg_max bins, and the model predicts which bin the true offset falls into.
- **Where it appears.** The deck places GFL and DFL-style localization in many modern YOLO heads, including YOLOv8. The YOLOv8 loss is BCE for classification plus DFL with CIoU for regression.

### ELI5

Instead of asking the network to say "the edge is at exactly 37.4 pixels," DFL asks it to say how likely the edge is to be in each small range, such as "probably between 36 and 38." The final answer is the average of those ranges, so the box can still land between two bin marks.

## Worked Examples

### Example 1: Expected value from a distribution

Take three bins with centers 36, 37, and 38 pixels, and a predicted distribution $p = (0.2, 0.7, 0.1)$. The expected edge is

$$\hat{d} = 0.2 \cdot 36 + 0.7 \cdot 37 + 0.1 \cdot 38 = 7.2 + 25.9 + 3.8 = 36.9 \text{ px}.$$

Check: the probabilities sum to $0.2 + 0.7 + 0.1 = 1.0$, so the expectation is a valid weighted average. The predicted edge $36.9$ lies between bin centers, which is the sub-bin precision the deck describes.

### Example 2: Neighboring-bin target

If the true edge is $36.6$ pixels, the target falls between bin centers 36 and 37. The usual DFL target puts weight on those two neighbors in proportion to their distance from the true value. Here the weight on 37 is $0.6$ and on 36 is $0.4$, since $36.6$ is $0.6$ of the way from 36 to 37. (This is the standard DFL target construction. The deck names the neighboring-bin idea but the exact weights here are an illustration.)

## Practice Questions

**Q1.** What does DFL change about the box regression target?

> **Answer:** It quantizes the continuous box edge into bins and predicts a probability distribution over the bins instead of one continuous value.

**Q2.** Why does DFL decode the edge as an expectation over the bins rather than taking the most probable bin?

> **Answer:** The expectation is a probability-weighted average, so it can fall between bin centers (sub-bin precision) and stays differentiable. Taking the most probable bin would snap the edge to a bin center.

**Q3.** In YOLOv8, what does reg_max control?

> **Answer:** The number of bins per box edge, which discretizes the offset range.

**Q4.** Which loss does YOLOv8 pair with DFL for the box term?

> **Answer:** CIoU.

**Q5.** Why does DFL allow sub-bin precision?

> **Answer:** The predicted value is the expectation over the bins, so it can fall between bin centers when neighboring bins have nonzero probability.

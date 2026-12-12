# Before and Beyond Sliding Windows: Region Proposals and R-CNN

> **Final exam weight:** this topic is not named in the instructor's final-exam outline, so it carries no stated weight. It is kept for cumulative review.

## Overview

Before region-proposal methods emerged, the straightforward way to apply an image classifier to object detection was exhaustive **sliding-window search**: crop the image at every spatial location, scale, and aspect ratio, and run a classifier on every window to test whether an object is present. The fundamental weakness of sliding windows is computational explosion: evaluating millions of candidate crops per frame incurs prohibitive latency, especially when each window requires a deep neural network forward pass.

The key missing insight was simple search-space pruning: avoid classifying every possible crop in the image. **Region-proposal algorithms** pre-filter the image using fast, low-level visual structure to propose only hundreds or a few thousand class-agnostic candidate boxes likely to contain objects, before running an expensive learned classifier.

Two classic non-learned region-proposal algorithms established this paradigm:
- **Selective Search** (Uijlings et al., 2013) builds a **hierarchical segmentation**: it starts from fine superpixels (small, visually coherent pixel clusters) and greedily merges neighboring regions using four complementary similarity cues (**color, texture, size, and shape/fill**), recording bounding boxes around merged regions across all scales of the hierarchy.
- **EdgeBoxes** (Zitnick and Dollar, 2014) operates on image contours: it scores candidate bounding boxes by the **number of edges wholly enclosed inside the box minus edges that cross the box boundary**. The intuition is that a tight object box encloses most of the object's contours while minimizing contours straddling its perimeter.

Crucially, both Selective Search and EdgeBoxes are algorithmic pre-filters driven by low-level visual cues rather than trainable neural classifiers. Their role is purely search-space reduction (from millions of windows down to roughly $10^2$ to $2 \times 10^3$ candidates), leaving semantic recognition to a downstream learned model.

**Regions with Convolutional Neural Networks (R-CNN)** (Girshick et al., CVPR 2014) connected region proposals to deep convolutional features in a four-stage pipeline: take an input image, generate roughly $2{,}000$ proposals via Selective Search, warp each proposal to a fixed input size and pass it through a convolutional neural network (CNN) to extract features, and apply per-class support vector machines (SVMs) and linear bounding-box regressors. While R-CNN proved accurate and cleanly modular, running $\approx 2{,}000$ separate CNN forward passes per image caused slow training and inference, and its separately trained components ("ad hoc objectives") prevented unified end-to-end optimization. Those exact weaknesses directly motivated Fast R-CNN and Faster R-CNN.

## Key Concepts

- **Sliding-window bottleneck:** Exhaustively classifying crops across all spatial positions, scales, and aspect ratios evaluates millions of windows per image, causing prohibitive latency.
- **Core region-proposal insight:** Avoid classifying every possible crop by filtering the image down to hundreds or a few thousand likely object candidates before expensive classification.
- **Selective Search:** Performs hierarchical segmentation by starting from superpixels and iteratively merging them using **color, texture, size, and shape** similarity cues.
- **EdgeBoxes:** Scores candidate boxes by **internal contour edges minus boundary-crossing edges**, rewarding boxes that tightly enclose coherent objects.
- **Non-learned algorithmic pre-filters:** Both Selective Search and EdgeBoxes rely on low-level image cues rather than trained neural weights; they shrink the search space for the downstream classifier.
- **R-CNN four-stage pipeline:** $\text{Image} \to \text{Proposals} (\approx 2{,}000) \to \text{Warp + CNN per region} \to \text{SVM classification + Bounding-Box Regression}$.
- **R-CNN pros and cons:** Pros are high accuracy (relative to pre-CNN detectors) and modularity; cons are redundant per-region CNN forward passes, slow training, slow inference, and disjointly trained (ad hoc) objectives.
- **Historical bridge:** R-CNN's redundant CNN passes and disjoint training stages directly motivated shared feature extraction (Fast R-CNN) and learned in-network proposals (Faster R-CNN).

### ELI5

Imagine looking for your keys by checking every square inch of the house at every zoom level. That is a sliding window, and with a neural network at each step it takes forever. Region proposal methods first mark a couple of thousand spots that look like objects, using simple cues like color, texture, and edges. R-CNN then runs a CNN on each of those spots. This is far cheaper than a full sweep, but still repeats a lot of work, which later detectors remove.

## Worked Examples

**Search-space reduction: sliding windows vs. Selective Search.** Consider an $800 \times 600$ image scanned exhaustively by a sliding window at stride $4\text{ px}$ across $10$ object scales and $5$ aspect ratios:

$$
N_{\text{locations}} = \frac{800}{4} \times \frac{600}{4} = 200 \times 150 = 30{,}000
$$

$$
N_{\text{windows}} = 30{,}000 \times 10 \times 5 = 1{,}500{,}000\text{ windows}
$$

Using Selective Search to propose $N_{\text{proposals}} = 2{,}000$ class-agnostic regions cuts the number of classifier evaluations by a factor of:

$$
\frac{1{,}500{,}000}{2{,}000} = 750\times
$$

Even at $20\text{ ms}$ per CNN forward pass, evaluating $1.5 \times 10^6$ sliding windows would take $30{,}000\text{ s}$ ($\approx 8.3\text{ hours} $) per frame, whereas $2{,}000$ proposals drop that to $40\text{ s}$ per frame, making CNN detection feasible for the first time while still exposing the redundancy that Fast R-CNN later removes.

## Practice Questions

**Q1.** What core computational limitation of sliding-window detection motivated region-proposal methods?

> **Answer:** Sliding-window detection classifies crops across every location, scale, and aspect ratio, requiring millions of evaluations per image and causing extreme latency. Region proposals address the missing idea of avoiding exhaustive crop classification by narrowing the search to hundreds or a few thousand promising candidates.

**Q2.** How does Selective Search generate candidate object regions, and which four similarity cues guide it?

> **Answer:** Selective Search performs hierarchical segmentation: it begins with fine superpixels and iteratively merges neighboring regions across scales using four cues: color, texture, size, and shape.

**Q3.** How does EdgeBoxes score candidate bounding boxes, and what geometric intuition underlies that formula?

> **Answer:** EdgeBoxes scores each box by the number of contour edges wholly contained inside the box minus the edges crossing its boundary. A well-fitted object box encloses most of the object's contours while minimizing edges straddling the box perimeter.

**Q4.** Are Selective Search and EdgeBoxes trained neural models? Why does this distinction matter in a two-stage pipeline?

> **Answer:** No; both are fixed, non-differentiable algorithmic procedures based on low-level image cues (superpixel similarity or contour density). They serve solely to prune the candidate search space quickly, while semantic object recognition is performed downstream by a learned classifier.

**Q5.** Beyond slow inference from running $\approx 2{,}000$ CNN forward passes, what training-objective weakness of R-CNN motivated Fast R-CNN and Faster R-CNN?

> **Answer:** R-CNN relies on disjoint, separately trained ("ad hoc") objectives: CNN features are extracted and frozen offline, then per-class binary SVMs and linear bounding-box regressors are trained separately rather than optimizing the full network jointly under one unified differentiable loss.

---

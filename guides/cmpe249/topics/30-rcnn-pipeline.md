# R-CNN Pipeline (2014) and Its Bottleneck

> **Final exam weight:** this topic is not named in the instructor's final-exam outline, so it carries no stated weight. It is kept for cumulative review.

## Overview

Regions with Convolutional Neural Networks (R-CNN) (Girshick et al., CVPR 2014) demonstrated that deep convolutional features dramatically outperform hand-crafted descriptors (such as HOG) for object detection. Its pipeline executes in four strictly sequential stages:

1. **Input Image and Region Proposal.** Selective Search runs on the raw image on CPU (roughly $1.5$ to $2\text{ s}$ per frame) and outputs approximately $2{,}000$ class-agnostic region-of-interest (RoI) bounding boxes ranked by objectness likelihood.
2. **Warp and convolutional neural network (CNN) Feature Extraction.** Because each proposal has arbitrary aspect ratio and size while an AlexNet-style CNN requires a fixed spatial input ($227 \times 227 $), every proposal is cropped, warped to $227 \times 227$, and passed independently through the CNN backbone. Each pass produces a $4{,}096$-dimensional feature vector from the final fully connected hidden layer. At roughly $0.02\text{ s}$ per graphics processing unit (GPU) pass across $2{,}000$ proposals, this stage accounts for roughly $40\text{ s}$ and dominates total runtime.
3. **Per-Class support vector machine (SVM) Classification.** An independent binary linear SVM is trained for each object category on the cached $4{,}096$-dimensional CNN features. At inference time, each region's feature vector is scored across all $K$ class SVMs to assign category scores (followed by per-class Non-Maximum Suppression).
4. **Bounding-Box Regression.** A linear ridge regressor takes the same cached CNN features and predicts four continuous coordinate refinements $(\Delta x, \Delta y, \Delta w, \Delta h)$ that adjust the proposed box's location and size $(x_0, y_0, w, h)$. Unlike classification, which outputs a discrete category label, regression outputs continuous numerical coordinates.

**Why R-CNN cannot train end-to-end:** CNN features are extracted once and cached to disk as frozen vectors before the SVMs and linear regressors are fit in separate offline steps ("ad hoc objectives"). Selective Search is also non-differentiable. Consequently, gradients from classification and bounding-box regression never backpropagate into the CNN backbone during those stages.

**Why R-CNN is fundamentally slow:** The dominant bottleneck is running $\approx 2{,}000$ independent CNN forward passes per image (roughly $40$ to $45\text{ s}$ per frame on GPU). Because neighboring proposals overlap heavily over the same pixels, R-CNN redundantly recomputes identical low- and mid-level convolutions thousands of times per frame. Eliminating this per-region feature recomputation is the exact problem solved by SPP-Net, Fast R-CNN, and Faster R-CNN.

## Key Concepts

- **Four-stage sequential pipeline:** $\text{Image} \to \text{Proposals } (\approx 2{,}000) \to \text{Warp + CNN per region} \to \text{SVM classification + Bounding-Box Regression}$ (mnemonic: Propose, Extract, Classify, Refine).
- **Why warping is required:** Proposals vary arbitrarily in width and height, whereas CNNs with fully connected heads require fixed-size spatial inputs (e.g., $227 \times 227$ for AlexNet).
- **Dominant computational bottleneck:** Executing a full CNN forward pass independently on each of $\approx 2{,}000$ overlapping region proposals dominates inference and training time ($\approx 95\%$ of runtime).
- **Frozen features and ad hoc objectives:** CNN features are cached to disk and frozen; per-class SVMs and linear box regressors are trained separately offline, preventing end-to-end backpropagation into the backbone.
- **Classification vs. regression outputs:** Per-class SVMs return discrete categorical decisions (class labels/scores), whereas bounding-box regression returns four continuous numerical values refining $(x_0, y_0, w, h)$ via $(\Delta x, \Delta y, \Delta w, \Delta h)$.
- **Bounding-box regression loss:** Linear ridge regression minimizes squared L2 error between predicted adjustments $r$ and ground-truth targets $t$:

$$
L_{\text{reg}} = \lVert t - r \rVert_2^2 + \lambda \lVert w \rVert_2^2
$$

### ELI5: Why 2,000 forward passes is the real bottleneck

Imagine finding every pedestrian in a street photograph. R-CNN first draws $2{,}000$ candidate boxes where objects might sit (Selective Search), then hands each cropped box one by one to an expert (AlexNet) to inspect from scratch. If inspecting one crop takes $20\text{ ms}$, checking $2{,}000$ crops takes $2{,}000 \times 20\text{ ms} = 40{,}000\text{ ms} = 40\text{ s}$ for a single frame.

Because many of those $2{,}000$ boxes overlap heavily on the same car or pedestrian, the network re-runs edge and texture convolutions over the exact same pixels hundreds of times. Sharing one full-image CNN pass across all regions (as Fast R-CNN does) removes almost all of that redundant compute.

## Worked Examples

**Runtime breakdown on an $800 \times 600$ image with $2{,}000$ proposals.** Assume Selective Search takes $1.5\text{ s}$ on CPU, each warped CNN forward pass takes $0.02\text{ s}$ ($20\text{ ms} $), and post-processing (SVM scoring, box regression, and non-maximum suppression (NMS)) takes $0.5\text{ s}$ total:

$$
T_{\text{CNN}} = 2{,}000 \times 0.02\text{ s} = 40.0\text{ s}
$$

$$
T_{\text{total}} = 1.5\text{ s} + 40.0\text{ s} + 0.5\text{ s} = 42.0\text{ s}
$$

The fraction of runtime spent in redundant per-proposal CNN forward passes is:

$$
\frac{40.0}{42.0} \approx 95.2\%
$$

**Per-pass latency estimate.** For a $227 \times 227$ warped crop passing through an $8$-layer AlexNet where each layer averages $2.5\text{ ms}$:

$$
T_{\text{pass}} = 8 \times 2.5\text{ ms} = 20\text{ ms} = 0.02\text{ s}
$$

Multiplying $20\text{ ms}$ by $2{,}000$ proposals recovers the $40\text{ s}$ CNN cost above, confirming why R-CNN is orders of magnitude too slow for real-time $10$ to $30\text{ FPS}$ autonomous driving.

## Practice Questions

**Q1.** How many CNN forward passes does R-CNN execute per image, and why is this its primary computational bottleneck?

> **Answer:** R-CNN runs roughly $2{,}000$ independent CNN forward passes per image, one for each warped Selective Search proposal. Because proposals overlap heavily across the same image regions, running the CNN separately per crop redundantly recomputes convolutions thousands of times, consuming roughly $95\%$ of total runtime ($\approx 40\text{ s}$ per frame).

**Q2.** Name the two models run in R-CNN's fourth stage and state what each outputs.

> **Answer:** (1) Per-class binary linear SVMs, which take each region's $4{,}096$-dimensional CNN feature vector and output class scores; and (2) linear ridge bounding-box regressors, which take the same features and output four continuous box refinements $(\Delta x, \Delta y, \Delta w, \Delta h)$ adjusting $(x_0, y_0, w, h)$.

**Q3.** Why can R-CNN not be trained end-to-end, and what architectural change is needed to unlock end-to-end training?

> **Answer:** R-CNN caches frozen CNN features to disk and fits its SVMs and linear box regressors in separate offline stages (while Selective Search is non-differentiable), so classification and regression gradients never flow back into the CNN backbone. Replacing offline SVMs and separate regressors with differentiable softmax and Smooth L1 heads on a shared feature map (as in Fast R-CNN) enables joint backpropagation through the backbone.

**Q4.** Why does replacing Selective Search with a faster proposal method not fix R-CNN's speed problem?

> **Answer:** The dominant cost is running the CNN separately on each of the $\approx 2{,}000$ overlapping proposals, which takes roughly $95\%$ of the runtime. A faster proposal stage leaves that repeated per-crop computation in place, so only sharing convolutional features across proposals, as Fast R-CNN does, removes the bottleneck.

**Q5.** Why does R-CNN warp every region proposal to a fixed size (such as $227 \times 227 $) prior to CNN feature extraction?

> **Answer:** Selective Search outputs proposals with arbitrary widths, heights, and aspect ratios, whereas AlexNet's fixed-size fully connected layers require a uniform spatial input dimension ($227 \times 227 $) for every forward pass.

---

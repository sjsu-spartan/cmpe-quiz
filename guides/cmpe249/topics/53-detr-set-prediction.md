# DETR: Object Detection as Set Prediction

> **Final exam weight:** Module 1, Modern 2D Object Detection and Transformer Detectors: **20% of the exam** (pre-midterm), the instructor's figure. Topic: Detection transformer (DETR) family and Real-Time Detection Transformer (RT-DETR), about **6.7% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

## Overview

DETR (Carion et al., 2020) reframes object detection as direct set prediction rather than proposal-then-classify (Faster Regions with Convolutional Neural Networks (R-CNN)) or dense grid regression (YOLO). Because an image contains an unknown number $M$ of objects, DETR always predicts a fixed set of $N$ candidate slots (typically $N = 100 $) and uses Hungarian bipartite matching during training to establish a unique one-to-one pairing between predictions and ground-truth objects, removing hand-designed anchors and non-maximum suppression (NMS) post-processing.

**End-to-end DETR pipeline:**

1. **Convolutional neural network (CNN) backbone:** Extracts a compact spatial feature map (e.g., ResNet-50 output with $2{,}048$ channels at stride $32 $), followed by a $1 \times 1$ convolution reducing channels to $d = 256$.
2. **Flattening and 2D positional encoding:** The spatial map of shape $(d, H', W')$ is flattened into $H' W'$ image tokens, and 2D sinusoidal or learned positional encodings are added so the Transformer retains spatial layout.
3. **Transformer encoder:** Multi-head self-attention across all $H' W'$ image tokens lets every spatial region exchange global scene context.
4. **Learned object queries:** $N$ learned embeddings (typically $N = 100 $) act as abstract object slots, initialized independently of any fixed spatial grid cell.
5. **Transformer decoder:** Object queries interact via decoder self-attention (preventing duplicate slots from targeting the same object) and cross-attend to the encoder memory ($Q$ from object queries; $K, V$ from encoder memory).
6. **Feed-forward network (FFN) prediction heads:** Applied independently to each of the $N$ refined query embeddings: a classification linear head outputting $C + 1$ logits ($C$ object classes plus one "no object" class $\varnothing $) and a box multilayer perceptron (MLP) outputting normalized $(c_x, c_y, w, h) \in [0, 1]^4$.

**Bipartite matching and Hungarian loss.** Given $N$ predictions and $M \le N$ ground-truth objects padded with $N - M$ $\varnothing$ entries, the Hungarian algorithm finds the optimal one-to-one permutation $\hat{\sigma} \in \mathfrak{S}_N$ minimizing total pairwise matching cost:

$$
\hat{\sigma} = \arg\min_{\sigma \in \mathfrak{S}_N} \sum_{i=1}^{N} \mathcal{L}_{\text{match}}(y_i, \hat{y}_{\sigma(i)})
$$

The Hungarian training loss over the optimal assignment combines negative log-likelihood classification loss and a matched-box regression loss:

$$
\mathcal{L}_{\text{Hungarian}}(y, \hat{y}) = \sum_{i=1}^{N} \left[ -\log \hat{p}_{\hat{\sigma}(i)}(c_i) + \mathbb{1}_{\{c_i \neq \varnothing\}} \, \mathcal{L}_{\text{box}}(b_i, \hat{b}_{\hat{\sigma}(i)}) \right]
$$

where the box loss combines L1 coordinate distance and Generalized intersection over union (IoU) (with typical weights $\lambda_{\text{L1}} = 5$, $\lambda_{\text{giou}} = 2 $):

$$
\mathcal{L}_{\text{box}}(b, \hat{b}) = \lambda_{\text{L1}} \lVert b - \hat{b} \rVert_1 + \lambda_{\text{giou}} \left(1 - \text{GIoU}(b, \hat{b})\right)
$$

Because every ground-truth object is assigned to exactly one query and the remaining $N - M$ queries are supervised to predict $\varnothing$, duplicate detections are penalized directly during training, eliminating NMS at inference.

**Paradigm comparison:**

- **Faster R-CNN (proposal-centric):** Proposes dense spatial candidates via Region Proposal Network (RPN), pools region of interest (RoI) features, refines and classifies each proposal, and suppresses duplicates with NMS.
- **YOLO (grid-centric):** Predicts boxes densely across P3/P4/P5 grid cells and removes duplicates with NMS (until NMS-free dual-assignment designs).
- **DETR (set-centric):** Predicts $N$ global object slots in parallel and enforces uniqueness through one-to-one bipartite matching.

## Key Concepts

- **Why DETR needs no NMS:** One-to-one Hungarian matching combined with decoder self-attention trains the $N$ queries to coordinate and emit at most one detection per ground-truth object, training away the duplicate boxes that NMS removes in dense detectors.
- **Role of the "no object" ($\varnothing $) class:** Because $N$ is fixed (e.g., $100 $) while most images contain far fewer objects, the extra $(C+1)$-th class gives unmatched queries an explicit negative target during training and lets them be discarded at inference.
- **Why both L1 and generalized IoU (GIoU) appear in $\mathcal{L}_{\text{box}}$:** L1 loss measures raw coordinate discrepancy but varies with box scale, whereas scale-invariant GIoU aligns box overlap and shape; combining both stabilizes box regression across object sizes.
- **Known practical limitations of vanilla DETR:** Slow training convergence (roughly $300$ to $500$ epochs on COCO) from unstructured initial queries and unstable early matching, plus weak small-object localization caused by single-scale stride-$32$ features and quadratic encoder self-attention cost.

### Intuition: How Hungarian Matching Prevents Duplicates Without NMS

In anchor-based or dense grid detectors, dozens of adjacent cells or anchors match the same object (many-to-one assignment), so NMS must clean up overlapping duplicates after inference. DETR instead outputs exactly $N = 100$ slots and pairs them one-to-one against the $M$ true objects. If an image holds $3$ cars, Hungarian matching assigns the $3$ lowest-cost slots to those $3$ cars and forces the other $97$ slots to predict "no object." Any duplicate prediction incurs a classification penalty on the unmatched slot, teaching the decoder via self-attention to suppress duplicates directly.

### ELI5

Most detectors guess thousands of boxes and then delete the duplicates. DETR instead hands a fixed number of slots (100) to a Transformer and asks each slot to claim at most one object. In training, a matching step pairs each real object with exactly one slot, and every unpaired slot is taught to say "no object." Because duplicates are penalized while learning, there is no need to delete them afterward. The slots can talk to each other, which helps them avoid picking the same object.

## Worked Examples

**Matching $N = 100$ queries to $M = 5$ ground-truth objects:**

Suppose an image contains $M = 5$ ground-truth objects and DETR predicts $N = 100$ slots.

1. Compute the $100 \times 5$ pairwise matching cost matrix $C_{ij}$ combining classification probability, L1 box distance, and GIoU cost.
2. Run the Hungarian algorithm to select $5$ distinct query indices minimizing $\sum_{j=1}^{5} C_{\hat{\sigma}(j), j}$.
3. Compute both classification loss and $\mathcal{L}_{\text{box}}$ (L1 + GIoU) for those $5$ matched queries.
4. Supervise the remaining $100 - 5 = 95$ unmatched queries strictly with the classification loss toward the $\varnothing$ ("no object") class, with zero box loss ($\mathbb{1}_{\{c_i \neq \varnothing\}} = 0 $).

## Practice Questions

**Q1.** Why does DETR use the Hungarian algorithm during training, and what quantities enter its matching cost?
> **Answer:** Because DETR predicts an unordered set of $N$ object slots with no fixed grid correspondence, the Hungarian algorithm finds the minimum-cost one-to-one assignment between the $N$ predictions and $M$ ground-truth objects. The pairwise cost combines classification probability, L1 box distance, and GIoU cost.

**Q2.** Why does DETR not require NMS post-processing at inference?
> **Answer:** One-to-one bipartite matching assigns each ground truth to exactly one query and trains all other queries to predict "no object," while decoder self-attention lets queries coordinate to avoid claiming the same object. Duplicates are suppressed during training rather than via heuristic post-processing.

**Q3.** How does DETR convert a $2{,}048$-channel ResNet-50 feature map into a Transformer encoder input?
> **Answer:** A $1 \times 1$ convolution projects channels from $2{,}048$ to $d = 256$, spatial dimensions $(H', W')$ are flattened into a token sequence of length $H' W'$, and 2D positional encodings are added to preserve spatial coordinates.

**Q4.** In DETR's decoder cross-attention, where do $Q$, $K$, and $V$ originate?
> **Answer:** Queries $Q$ come from the decoder object queries (with learned query positional embeddings), while keys $K$ and values $V$ come from the Transformer encoder's image memory (with 2D spatial positional encodings added to $K $).

**Q5.** Given $N = 100$ queries and $M = 5$ ground-truth objects, how are losses applied to the matched vs. unmatched queries?
> **Answer:** The $5$ matched queries receive both classification loss and box regression loss ($\lambda_{\text{L1}}$ L1 + $\lambda_{\text{giou}}$ GIoU). The $95$ unmatched queries receive only classification loss targeting the $(C+1)$-th "no object" class, with no box loss.

---

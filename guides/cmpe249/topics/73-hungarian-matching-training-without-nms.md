# Hungarian Matching: Training Without NMS

> **Final exam weight:** Module 5, Multi-Camera 3D Perception and 3D Occupancy Networks: **15% of the exam** (post-midterm), the instructor's figure. Topic: Multi-camera BEV paradigms, about **7.5% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M5 | phase=post | topic="Multi-camera BEV paradigms" | weight=15.0% -->

## Overview

Query-based 3D object detectors such as DETR3D, PETR, and PETRv2 output an unordered set of $N$ predicted boxes rather than a spatial grid of anchor or heatmap predictions. Computing a supervised training loss requires deciding which predicted box corresponds to each ground-truth object in the scene.

Bipartite **Hungarian matching** solves this set-to-set assignment problem by finding the optimal one-to-one pairing between predictions and ground-truth objects that minimizes a combined classification and 3D geometry cost. Because every ground-truth object is assigned to exactly one query and every leftover query is trained as a "no-object" background class, the loss penalizes duplicate predictions directly during training and removes the need for Non-Maximum Suppression (NMS) at inference.

## Key Concepts

- **Unordered set prediction problem.** A sparse query detector emits a fixed set of $N$ predictions (commonly $N = 900 $) with no spatial ordering, while a typical scene contains far fewer ground-truth objects $M \ll N$ (for example, $M = 3$ vehicles). Standard per-slot regression cannot run until each ground-truth box is paired with a unique prediction slot.
- **Optimal one-to-one assignment equation.** Hungarian matching finds the injective assignment $\sigma^*$ mapping each ground-truth object $j \in \{1, \dots, M\}$ to a distinct prediction $\sigma(j) \in \{1, \dots, N\}$ with the lowest total pairwise cost:

$$\sigma^* = \arg\min_{\sigma} \sum_{j=1}^{M} C(\hat{y}_{\sigma(j)}, y_j)$$

- **One-to-one pairing and the no-object class.** Each ground-truth object is claimed by **exactly one** query. All remaining $N - M$ unmatched queries are assigned to a "no-object" ($\varnothing $) background class. Matched queries receive both classification and 3D box regression losses, whereas unmatched queries receive only the background classification loss.
- **3D pairwise matching cost.** The pairwise cost between predicted output $\hat{y}_i = (p_i, \hat{b}_i)$ and ground-truth object $y_j = (c_j, b_j)$ combines three weighted terms:

$$C(\hat{y}_i, y_j) = \lambda_{\text{cls}} \mathrm{CE}(p_i, c_j) + \lambda_{L_1} \lVert \hat{b}_i - b_j \rVert_1 + \lambda_{\text{iou}} \left(1 - \mathrm{IoU}_{\text{3D}}(\hat{b}_i, b_j)\right)$$

  - **Classification term ($\mathrm{CE} $):** Favors queries predicting high probability for the true class $c_j$.
  - **$L_1$ box distance ($\lVert \hat{b}_i - b_j \rVert_1 $):** Favors predictions whose box parameters are numerically close to ground truth.
  - **3D IoU cost ($1 - \mathrm{IoU}_{\text{3D}} $):** Favors predictions with high 3D volumetric overlap, providing scale-invariant geometric feedback.
  - The geometric matching box typically uses $(x, y, z, w, h, l, \sin\theta, \cos\theta)$; velocity $(v_x, v_y)$ is included in the full 3D regression loss computed after matching.
- **Why one-to-one matching eliminates NMS.** If two queries sit on the same vehicle, strict one-to-one matching assigns only the lower-cost query as a positive match. The second query is forced to predict "no-object" during training. Over training iterations, query self-attention learns to coordinate across slots so only one query fires per object, removing the need for heuristic NMS post-processing.
- **Dense heatmap assignment versus query-based and hybrid detectors.**
  - **Dense heatmap detectors (e.g., CenterPoint):** Predict a BEV heatmap supervised by focal loss plus an $L_1$ box loss around object centers. Many adjacent grid cells produce overlapping candidate boxes for one object, so inference requires top-$K$ peak selection and NMS.
  - **Set-based query detectors (e.g., DETR3D, PETR, PETRv2):** Use sparse queries with one-to-one Hungarian matching and require no NMS.
  - **Hybrid architectures:** Combine a BEV feature encoder with object queries, denoising training (injecting noisy ground-truth boxes as auxiliary queries to stabilize early matching), and temporal memory.
  - Note that the choice between dense NMS-based decoding and set-based NMS-free matching belongs to the **detection head**: a BEV feature encoder can be paired with either a DETR-style query head (Hungarian matching) or a dense CenterPoint-style head (heatmap plus NMS).
- **Kuhn-Munkres (Hungarian) algorithm.** Finds the exact global minimum of the bipartite assignment problem in polynomial time ($O(N^3)$ for square matrices, or $O(M^2 N)$ for $M \ll N $), avoiding the factorial $N! / (N - M)!$ cost of brute-force search.

### ELI5

Imagine $900$ detectors each making a guess in a scene with only $3$ cars. The Hungarian matcher acts like a strict referee that pairs each car with the single cheapest guess and tells the other $897$ guesses "nothing is here." If two guesses hover over the same car, only one gets credit while the extra guess is penalized as background. Because duplicates are punished during training, the model learns not to output duplicates in the first place, so NMS cleanup is unnecessary.

## Worked Examples

**Example 1: Exact optimal assignment on a $3 \times 2$ cost matrix.** Consider $N = 3$ predictions ($p_1, p_2, p_3 $) and $M = 2$ ground-truth objects ($g_1$ car, $g_2$ pedestrian) with pairwise cost matrix:

$$C = \begin{bmatrix} 0.2 & 0.9 \\ 0.4 & 0.3 \\ 0.8 & 0.1 \end{bmatrix}$$

Because each ground-truth object must map to a distinct prediction, there are $3 \times 2 = 6$ valid injective assignments:
- $g_1 \to p_1,\; g_2 \to p_2$: $0.2 + 0.3 = 0.5$
- $g_1 \to p_1,\; g_2 \to p_3$: $0.2 + 0.1 = 0.3$ (minimum)
- $g_1 \to p_2,\; g_2 \to p_1$: $0.4 + 0.9 = 1.3$
- $g_1 \to p_2,\; g_2 \to p_3$: $0.4 + 0.1 = 0.5$
- $g_1 \to p_3,\; g_2 \to p_1$: $0.8 + 0.9 = 1.7$
- $g_1 \to p_3,\; g_2 \to p_2$: $0.8 + 0.3 = 1.1$

The optimal assignment is $\sigma^*(g_1) = p_1$ and $\sigma^*(g_2) = p_3$ with total cost $0.3$. Prediction $p_2$ is unmatched and supervised as "no-object." The Hungarian algorithm finds this exact minimum without enumerating all permutations.

**Example 2: Evaluating the 3D pairwise matching cost.** Suppose $\lambda_{\text{cls}} = 2.0$, $\lambda_{L_1} = 0.25$, and $\lambda_{\text{iou}} = 1.0$. Two queries compete for the same ground-truth car:
- **Query A:** $\mathrm{CE} = 0.30$, $\lVert \hat{b}_A - b \rVert_1 = 1.20$, $\mathrm{IoU}_{\text{3D}} = 0.70$, giving $C_A = 2.0(0.30) + 0.25(1.20) + 1.0(1 - 0.70) = 0.60 + 0.30 + 0.30 = 1.20$.
- **Query B:** $\mathrm{CE} = 0.30$, $\lVert \hat{b}_B - b \rVert_1 = 2.00$, $\mathrm{IoU}_{\text{3D}} = 0.40$, giving $C_B = 2.0(0.30) + 0.25(2.00) + 1.0(1 - 0.40) = 0.60 + 0.50 + 0.60 = 1.70$.

Even with identical classification confidence, Query A has a lower matching cost ($1.20 < 1.70 $), claims the positive match, and forces Query B to be supervised as background.

**Example 3: Positive versus background ratio in a $900$-query scene.** With $N = 900$ queries and $M = 3$ ground-truth vehicles:
- Matched positive queries: $3$ ($0.33\% $), receiving classification plus 3D box regression losses.
- Unmatched background queries: $900 - 3 = 897$ ($99.67\% $), receiving the "no-object" classification loss only.

## Practice Questions

**Q1.** Explain the exact training-time mechanism by which one-to-one Hungarian matching eliminates the need for Non-Maximum Suppression (NMS).

> **Answer:** NMS exists to suppress multiple overlapping boxes predicted for the same physical object. Under one-to-one Hungarian matching, each ground-truth object is paired with strictly one query (the lowest-cost match), while any second query predicting a box near that same object is left unmatched and assigned the "no-object" background target. Backpropagation therefore penalizes duplicate predictions directly during training, encouraging query self-attention to deduplicate predictions internally without a post-processing NMS threshold.

**Q2.** Why does Hungarian matching minimize the total cost over all ground-truth objects, and what happens to the predictions that are left unmatched?

> **Answer:** The pairing must be one-to-one, so a prediction cannot serve two ground-truth objects, and the cheapest prediction for one object may be needed by another. Minimizing the total cost over the whole assignment resolves these conflicts (see Worked Example 1). Predictions that are left unmatched receive the "no-object" background label during loss computation.

**Q3.** Name the three terms in the 3D Hungarian matching cost $C(\hat{y}_i, y_j)$, explain what each term contributes, and state why combining $L_1$ and 3D IoU is stronger than using either geometry term alone.

> **Answer:** The three terms are (1) classification cross-entropy $\mathrm{CE}(p_i, c_j)$, which favors semantically matching predictions; (2) $L_1$ box distance $\lVert \hat{b}_i - b_j \rVert_1$, which provides smooth gradients even when boxes do not overlap; and (3) 3D IoU cost $1 - \mathrm{IoU}_{\text{3D}}(\hat{b}_i, b_j)$, which provides scale-invariant volumetric alignment. Using $L_1$ alone penalizes large vehicles more heavily than pedestrians for the same relative error, whereas 3D IoU vanishes when two boxes have zero overlap; combining both balances scale invariance with non-zero gradients at initialization.

**Q4.** Contrast a dense CenterPoint-style BEV detector and a sparse DETR3D-style query detector in terms of candidate generation, target assignment, and post-processing.

> **Answer:** A dense CenterPoint detector outputs a prediction at every spatial cell of the BEV grid, assigns targets via a center Gaussian heatmap with focal plus $L_1$ loss, produces many overlapping boxes around each object center, and relies on top-$K$ decoding plus NMS to remove duplicates. A sparse query detector outputs a fixed set of $N$ unordered query predictions, assigns each ground-truth object to exactly one query via Hungarian matching while marking the rest "no-object," and outputs final detections directly without NMS.

**Q5.** Why is it necessary to specify both the BEV encoder and the detection head when stating whether a 3D perception model uses Hungarian matching or NMS?

> **Answer:** The view-transformation backbone (such as a BEV Transformer encoder or lift-splat encoder) produces a spatial BEV feature map, which is agnostic to how final boxes are decoded. A DETR-style object-query head placed on top of BEV features uses one-to-one Hungarian matching without NMS, whereas a dense CenterPoint-style heatmap head placed on the same BEV features uses per-cell heatmap supervision and requires NMS. Target assignment and NMS requirements are properties of the detection head and loss formulation.

---

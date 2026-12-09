# Deformable DETR

> **Final exam weight:** Module 1, Modern 2D Object Detection and Transformer Detectors: **20% of the exam** (pre-midterm), the instructor's figure. Topic: DETR family and RT-DETR, about **6.7% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M1 | phase=pre | topic="DETR family and RT-DETR" | weight=20.0% -->

## Overview

Deformable DETR (Zhu et al., 2021) directly solves the two main engineering bottlenecks of original DETR (slow $500$-epoch convergence and weak small-object detection) while keeping set prediction and Hungarian bipartite matching intact. Both bottlenecks stem from the cost of running dense global self-attention over high-resolution feature maps.

**Core innovation: multi-scale deformable attention.** Instead of attending to every spatial location across the feature map, each query attends only to a small, fixed number $K$ of learned sampling points (typically $K = 4 $) per attention head and per feature-pyramid level $l \in \{1, \dots, L\}$ (typically $L = 4$ scales at strides $8, 16, 32, 64 $). Each sampling location is computed by adding a learned query-conditioned offset to a base reference point:

$$
p_{lqhk} = p_{lqh}^{\text{ref}} + \Delta p_{lqhk}
$$

where $q$ indexes the query, $h \in \{1, \dots, M\}$ indexes the attention head, $l \in \{1, \dots, L\}$ indexes the feature level, and $k \in \{1, \dots, K\}$ indexes the sampling point. Both the sampling offsets $\Delta p_{lqhk}$ and normalized attention weights $A_{lqhk}$ are predicted directly from the query feature via linear projections, acting as a learned pre-filter for salient spatial locations.

**Computational complexity.** Because each query attends to only $M L K$ sampled points instead of all $H W$ spatial tokens:

- **Total deformable attention complexity:** $O(N_q M L K)$, which is **linear** in the number of queries $N_q$ (and linear in spatial tokens $H W$ in the encoder where $N_q = H W$, replacing quadratic $O((HW)^2)$ global attention).

**Three direct benefits:**

1. **Roughly $10\times$ faster convergence:** Converges in roughly $50$ epochs on COCO instead of DETR's roughly $500$ epochs, because sparse reference-anchored sampling focuses gradients immediately onto informative local regions.
2. **Stronger small-object detection ("multi-scale for free"):** Every query samples points directly across all $L$ backbone feature levels inside the attention layer itself, fusing multi-scale context without needing an extra Feature Pyramid Network (FPN).
3. **High-resolution scalability:** Linear spatial scaling makes stride-$8$ and multi-scale attention computationally tractable.

## Key Concepts

- **"Sparse" refers to attention sampling, not fewer output boxes:** Deformable DETR still outputs the full set of $N$ object query predictions across all feature scales. Only the internal attention computation per query is sparse ($K$ learned points per head and level instead of all $H W$ pixels).
- **Two distinct gains from two paired changes:** Sparse reference-point attention removes quadratic compute and accelerates convergence ($10\times$ fewer epochs), while multi-scale sampling across strides $8, 16, 32, 64$ directly improves small-object localization.
- **Query-dependent learned offsets:** Unlike fixed dilated convolutions or hand-crafted sparse grids, sampling locations $p_{lqh}^{\text{ref}} + \Delta p_{lqhk}$ adapt dynamically to the content of each query and image.
- **Two-stage query initialization:** In the two-stage variant of Deformable DETR, the encoder scores spatial tokens and selects the top-$K$ encoder proposals to initialize decoder queries, replacing random query initialization with informative spatial priors.

### Intuition: Why Sparse Attention Does Not Mean Fewer Predictions

A frequent misconception is that sparse attention reduces how many objects the detector can output. In practice, every decoder query still predicts a class and bounding box across all pyramid scales. What becomes sparse is where each query looks: instead of computing dot products against tens of thousands of background pixels, each query checks $K = 4$ learned points around its reference anchor at each scale. Output capacity is unchanged while attention compute drops dramatically.

### ELI5

Regular attention makes every pixel look at every other pixel, which is expensive at high resolution. Deformable DETR lets each query look at only a handful of spots (4 per scale), and it learns where those spots should be by shifting them away from a reference point. Because it samples from several image scales at once, small objects are covered too. The model still outputs the same number of boxes, so only the looking is sparse. The cost then grows in proportion to the number of tokens instead of their square, and training takes about a tenth as many epochs.

## Worked Examples

**Comparing attention operations per head on a stride-$8$ feature map ($100 \times 160 = 16{,}000$ tokens):**

- **Vanilla DETR global encoder self-attention:** Each of $N_q = 16{,}000$ query tokens attends to all $16{,}000$ key tokens:

$$
16{,}000 \times 16{,}000 = 2.56 \times 10^8 \text{ query-key interactions per head}
$$

- **Multi-scale deformable encoder attention** ($L = 4$ feature levels, $K = 4$ sampling points per level per head, so $L K = 16$ sampled points per query per head):

$$
16{,}000 \times (4 \times 4) = 2.56 \times 10^5 \text{ query-key samples per head}
$$

For that stride-$8$ level, deformable attention performs $1{,}000\times$ fewer attention interactions per head than dense global self-attention while simultaneously reading all $L = 4$ scales.

## Practice Questions

**Q1.** How does deformable attention compute its sampling locations, and what is its overall computational complexity?
> **Answer:** Each sampling location adds a learned offset to a query's reference point: $p_{lqhk} = p_{lqh}^{\text{ref}} + \Delta p_{lqhk}$. Overall complexity is $O(N_q M L K)$ (linear in the number of queries $N_q$, with $M$ heads, $L$ levels, and $K$ points per head/level), avoiding quadratic $O((HW)^2)$ scaling.

**Q2.** Does Deformable DETR's sparse attention reduce the number of predicted detections? Explain.
> **Answer:** No. Deformable DETR preserves the full set of $N$ decoder object queries and outputs a class and box for every query. Sparsity applies strictly to the internal attention sampling ($K$ learned points per scale instead of all feature pixels).

**Q3.** How does Deformable DETR achieve multi-scale aggregation without a separate FPN?
> **Answer:** Each query's deformable attention layer directly samples $K$ points from every backbone feature level $l \in \{1, \dots, L\}$ (e.g., strides $8, 16, 32, 64 $) in one unified operation, aggregating multi-scale features directly inside attention.

**Q4.** How do Deformable DETR's training schedule and small-object accuracy compare to vanilla DETR?
> **Answer:** Deformable DETR converges in roughly $50$ epochs instead of vanilla DETR's roughly $500$ epochs (a $10\times$ reduction) while achieving higher COCO AP, especially on small objects.

**Q5.** Why are Deformable DETR's sampling offsets described as content-adaptive?
> **Answer:** Rather than using fixed hand-crafted grid offsets, a linear layer predicts $\Delta p_{lqhk}$ and attention weights directly from each query's feature vector, allowing each query to focus dynamically on salient object regions.

---

## Group 2E: Vision Transformers and the DETR Family

Covers Parts 52 to 56 (Week 8).

### Vision Transformer (ViT)

- Splits an image of size $H \times W$ into non-overlapping $P \times P$ patches, flattens each patch, projects linearly to $D$ dimensions, adds positional embeddings, and prepends a `[CLS]` token:

$$N_{\text{tokens}} = \left(\frac{H}{P}\right)\left(\frac{W}{P}\right) + 1$$

- Lacks CNN inductive biases (locality, translation equivariance), so it needs larger datasets or strong pre-training, but captures global context in layer 1.

### DETR (End-to-End Set Prediction)

- **Pipeline:** CNN backbone -> 2D positional encoding -> Transformer Encoder -> Transformer Decoder with $N$ learned **object queries** -> parallel FFN class + box heads.
- **Bipartite Hungarian Matching:** Enforces a one-to-one assignment between $N$ predicted queries and ground-truth objects using class + L1 box + GIoU cost, **eliminating anchor boxes and NMS**.
- **DETR Limitations:** Slow convergence (~500 epochs), weak small-object detection (single low-res feature map), and quadratic $O((HW)^2)$ encoder self-attention cost.

### Deformable DETR and DINO-DETR

- **Deformable DETR:** Replaces dense global attention with sparse **multi-scale deformable attention** attending to $K$ learned sampling offsets around reference points across FPN scales (10x faster convergence, strong small objects).
- **DINO-DETR Lineage:** Adds **contrastive denoising (CDN)** training (positive + negative noisy boxes), **mixed query selection** (initializing anchor positions from encoder top-$K$ while keeping content queries learnable), and **look forward twice** box refinement.

### RT-DETR: Real-Time DETR (Part 92)

- **Three moves:** an efficient hybrid encoder, better initial queries, and tunable decoder depth at inference. R50 reaches $53.1$ AP at $108$ FPS on a T4 with no NMS.
- **Hybrid encoder:** AIFI is one transformer layer on the stride-32 map only. CCFF is PAN-style convolutional fusion across scales. Decoupling cuts encoder cost by about 35 percent.
- **Query selection:** the top $K = 300$ encoder tokens become the initial queries, chosen so class score and box quality agree. Vanilla DETR queries are learned embeddings with no spatial meaning at the start.
- **Varifocal loss:** the class target is the IoU $q$ of the predicted box. Positives are weighted by $q$, negatives by $\alpha p^{\gamma}$ with $\alpha = 0.75$, $\gamma = 2$. Total per query: $\text{VFL} + 5L_1 + 2L_{\text{GIoU}}$.
- **Denoising queries** (about 200, training only) are masked so matched queries cannot see the answers, and dropped at inference, so test cost is zero.
- **Successors:** RT-DETRv2, D-FINE (distribution box edges), DEIM (dense one-to-one matching), RF-DETR (DINOv2 backbone with architecture search).

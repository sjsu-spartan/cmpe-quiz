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

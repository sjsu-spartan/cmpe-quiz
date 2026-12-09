# BEV Transformer: Encoder, Decoder, and Cross-Attention

> **Final exam weight:** Module 5, Multi-Camera 3D Perception and 3D Occupancy Networks: **15% of the exam** (post-midterm), the instructor's figure. Topic: Multi-camera BEV paradigms, about **7.5% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M5 | phase=post | topic="Multi-camera BEV paradigms" | weight=15.0% -->

## Overview

Camera-to-BEV view transformation follows two main paradigms: explicit bottom-up depth lifting (such as Lift-Splat-Shoot, which projects every pixel into 3D via a predicted depth distribution) and learned attention via a Transformer decoder. A BEV Transformer maps multi-camera 2D image features into a bird's-eye-view (BEV) feature grid without explicit per-pixel depth bins.

In this architecture, a Transformer **encoder** applies self-attention across multi-camera image tokens to fuse cross-view context, while a Transformer **decoder** represents the BEV ground grid as learnable spatial queries and uses **cross-attention** to read relevant camera features into each BEV cell. Understanding the exact assignments of queries ($Q $), keys ($K $), values ($V $), positional encodings, and attention matrix scaling clarifies both how learned view transformation works and why dense global cross-attention hits a memory bottleneck.

## Key Concepts

- **BEV feature map and token flattening.** A BEV feature map is a top-down metric grid of spatial dimensions $H_{\text{bev}} \times W_{\text{bev}}$ and $d$ feature channels, determined by the configured perception range and cell resolution. For Transformer processing, the 2D grid is flattened into a sequence of shape $d \times s_{\text{bev}}$, where the number of BEV query tokens is:

$$s_{\text{bev}} = H_{\text{bev}} \cdot W_{\text{bev}}$$

- **Multi-camera encoder input sequence.** Given $N_c$ surround cameras whose backbone feature maps each have spatial dimensions $H_c \times W_c$, flattening all camera views produces an image token sequence of length:

$$s_c = N_c \cdot H_c \cdot W_c$$

- **Encoder self-attention.** Inside the Transformer encoder (analogous to ViT or Swin Transformer stages), $Q$, $K$, and $V$ all originate from the same input tensor (multi-camera image features). Self-attention fuses visual information across cameras and strengthens feature representations before view transformation. The encoder block is typically stacked $N$ times.
- **Decoder cross-attention ($Q$, $K$, and $V$ assignment).** Unlike self-attention, cross-attention draws $Q$ from one modality/coordinate frame and $K, V$ from another:
  - **Queries ($Q $):** Processed BEV features plus BEV positional encodings.
  - **Keys ($K $):** Encoded camera features plus camera feature positional encodings.
  - **Values ($V $):** Encoded camera features (without adding positional encodings).
  - All $s_{\text{bev}}$ BEV queries are processed in parallel across the layer. Including camera positional encodings in $K$ while keeping $V$ pure lets each BEV cell match camera tokens by spatial location and appearance while copying clean visual content into the BEV representation.
- **Decoder block architecture.** Each Transformer decoder layer contains three submodules in sequence: a **self-attention** module (allowing BEV queries to exchange spatial context with one another), a **cross-attention** module (transforming encoded camera features into the BEV frame), and a **feed-forward network (FFN)**. Stacking $M$ decoder layers outputs the final dense BEV feature map.
- **BEV queries versus DETR object queries.** Both DETR and BEV Transformers use learned queries decoded in parallel at every decoder layer, but each query represents something different:
  - In **DETR**, each learned query is an **object slot**; the decoder outputs $N$ object embeddings passed to a shared FFN that emits bounding-box predictions or a "no-object" class, requiring set-based matching during training.
  - In a **BEV Transformer**, each learned query is a **metric ground-plane grid cell**; the decoder outputs a dense spatial BEV feature map that downstream heads (3D detection, BEV segmentation, or occupancy) read.
- **Necessity of BEV positional encodings.** Standard attention is permutation-equivariant with respect to token order. Without distinct BEV positional encodings tying each query to its $(x, y)$ ground coordinate, two grid cells with identical initial features would compute identical attention weights and produce identical outputs.
- **Dense cross-attention memory bottleneck.** Full global cross-attention between $s_{\text{bev}}$ BEV queries and $s_c$ camera tokens forms an $s_{\text{bev}} \times s_c$ attention score matrix per head per layer. For realistic BEV grids (such as $200 \times 200 $) and multi-camera feature maps, this dense query cost quickly exhausts GPU memory, motivating sparse and deformable cross-attention methods that sample only a small set of projected image locations per query.

### ELI5

Picture a top-down checkerboard laid over the road around the car. Each square on the checkerboard asks the surround cameras: "What do you see at my ground location?" Cross-attention lets every square inspect camera pixels in parallel, weight the most relevant ones, and combine their features. Each camera pixel's key carries both what it looks like and where it sits so the square can match on geometry, while its value carries only what it looks like so the square collects clean visual evidence.

## Worked Examples

**Example 1: BEV sequence length and feature tensor size.** Consider a standard dense BEV grid of size $200 \times 200$ with $d = 256$ channels:
- Number of BEV query tokens: $s_{\text{bev}} = 200 \times 200 = 40{,}000$.
- Total elements in the flattened BEV tensor: $d \times s_{\text{bev}} = 256 \times 40{,}000 = 10{,}240{,}000$ values.
- Memory footprint per sample: $10{,}240{,}000 \times 2\text{ bytes} \approx 20.5\text{ MB}$ in fp16 (or $\approx 41.0\text{ MB}$ in fp32).

**Example 2: Dense global cross-attention score matrix.** Take $N_c = 6$ surround cameras, each with a backbone feature map of size $H_c \times W_c = 32 \times 88$, attending from the $200 \times 200$ BEV grid:
- Camera token count:

$$s_c = 6 \times 32 \times 88 = 6 \times 2{,}816 = 16{,}896$$

- Score matrix entries for one attention head in one layer (batch size $1 $):

$$s_{\text{bev}} \times s_c = 40{,}000 \times 16{,}896 = 675{,}840{,}000\text{ entries}$$

- Memory in fp16 ($2$ bytes per value): $675{,}840{,}000 \times 2 = 1{,}351{,}680{,}000\text{ bytes} \approx 1.35\text{ GB}$ for a single head in a single layer.
- With $8$ heads and $6$ decoder layers, storing full score matrices across layers scales to $1.35\text{ GB} \times 8 \times 6 \approx 64.9\text{ GB}$ per sample before batching. This arithmetic explains why practical BEV Transformers replace dense global cross-attention with sparse deformable sampling.

**Example 3: Memory reduction via sparse sampling.** Suppose each of the $40{,}000$ BEV queries instead attends to $4$ projected reference points across $2$ visible cameras ($8$ sampled keys per query rather than all $16{,}896$ camera tokens):
- Attention entries per head: $40{,}000 \times 8 = 320{,}000$.
- Memory in fp16: $320{,}000 \times 2 = 640{,}000\text{ bytes} \approx 0.64\text{ MB}$.
- Reduction factor: $675{,}840{,}000 / 320{,}000 = 2{,}112\times$ fewer attention scores per head.

## Practice Questions

**Q1.** Explain why the encoder and decoder in a BEV Transformer draw $Q$, $K$, and $V$ from different sources, and state what each stage accomplishes.

> **Answer:** In the encoder, $Q$, $K$, and $V$ all come from the multi-camera image features (self-attention), allowing tokens across cameras to attend to one another and produce stronger fused image representations. In the decoder's cross-attention layer, $Q$ comes from the BEV grid queries while $K$ and $V$ come from the encoded camera features. Drawing $Q$ from the target BEV grid and $K, V$ from the source image tokens lets each ground-plane cell pull relevant appearance features from the cameras into the BEV coordinate frame.

**Q2.** In BEV decoder cross-attention, keys add camera positional encodings to the encoded camera features, whereas values use the encoded camera features alone. Why are positional encodings included in $K$ but omitted from $V$?

> **Answer:** The dot product $Q K^\top$ computes attention compatibility scores between each BEV query (carrying its BEV positional encoding) and each camera token. Adding camera positional encodings to $K$ supplies geometric location cues so queries can attend to spatially corresponding camera pixels. Omitting positional encodings from $V$ ensures that the weighted sum $\mathrm{softmax}(Q K^\top / \sqrt{d_k}) V$ aggregates clean visual content features rather than injecting positional encoding artifacts into the resulting BEV features.

**Q3.** Why does global cross-attention between a dense BEV grid and the tokens of several surround cameras become a memory bottleneck, and what does sparse sampling change?

> **Answer:** Each of the $s_{\text{bev}}$ BEV queries scores every one of the $s_c$ camera tokens, so each head in each layer stores an $s_{\text{bev}} \times s_c$ score matrix, and heads, layers, and batch size multiply that cost. Sparse deformable sampling lets each query read only a small set of projected image locations, so the number of scores per query falls from all camera tokens to a handful (compare Worked Examples 2 and 3).

**Q4.** Compare learned queries in DETR against learned queries in a BEV Transformer in terms of what each query represents and what the decoder outputs.

> **Answer:** In DETR, each learned query represents an unordered object hypothesis (slot), and the decoder outputs a set of $N$ object embeddings mapped directly to bounding boxes or a "no-object" background class, requiring one-to-one bipartite matching during training. In a BEV Transformer, each learned query corresponds to a fixed spatial cell on a metric ground grid, and the decoder outputs a dense $H_{\text{bev}} \times W_{\text{bev}}$ BEV feature map that downstream task heads process for detection, segmentation, or occupancy prediction.

**Q5.** State one core advantage and one core cost of Transformer cross-attention compared with explicit depth lifting (LSS) for camera-to-BEV view transformation.

> **Answer:** The core advantage of cross-attention is that it avoids predicting an explicit dense per-pixel depth probability distribution and lifting every pixel into 3D frustum points, reducing sensitivity to discrete depth-bin errors. The core cost is dense attention scaling: attending globally from $s_{\text{bev}}$ BEV queries to $s_c$ camera tokens requires $O(s_{\text{bev}} s_c)$ memory and compute per head (over $1.35\text{ GB}$ per head in fp16 for a $200 \times 200$ grid with $16{,}896$ camera tokens), forcing practical architectures to introduce sparse or deformable sampling.

---

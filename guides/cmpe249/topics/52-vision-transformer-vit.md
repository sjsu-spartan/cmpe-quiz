# Vision Transformer (ViT)

> **Final exam weight:** Module 1, Modern 2D Object Detection and Transformer Detectors: **20% of the exam** (pre-midterm), the instructor's figure. Topic: Detection transformer (DETR) family and Real-Time Detection Transformer (RT-DETR), about **6.7% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

## Overview

The Vision Transformer (ViT, Dosovitskiy et al., 2020) treats an image as a sequence of fixed-size patches so that a standard Transformer encoder originally designed for text can be applied to vision with minimal architectural changes.

**Input processing.** An image of height $H$, width $W$, and $C$ channels (e.g., $224 \times 224 \times 3 $) is partitioned into non-overlapping $P \times P$ patches (e.g., $P = 16 $). The number of patches $N$ and flattened patch dimension are:

$$
N = \frac{H W}{P^2} = \frac{224 \times 224}{16^2} = 14 \times 14 = 196, \qquad P^2 C = 16 \times 16 \times 3 = 768
$$

Each patch is linearly projected into a $D$-dimensional embedding space (e.g., $D = 768 $). In PyTorch, this patch extraction plus linear projection is implemented in one step via `nn.Conv2d(in_channels=3, out_channels=D, kernel_size=P, stride=P)`. A learnable `[CLS]` token is prepended to the $N$ patch embeddings, yielding $N + 1 = 197$ tokens. A learnable position embedding of shape $(N + 1) \times D$ is then added element-wise to inject spatial order.

**Transformer encoder.** The $197$ tokens pass through $L$ stacked pre-norm Transformer encoder blocks, each applying Multi-Head Self-Attention (MSA) and an multilayer perceptron (MLP) with LayerNorm before each sublayer and residual connections after each sublayer:

$$
\mathbf{z}'_\ell = \text{MSA}(\text{LN}(\mathbf{z}_{\ell-1})) + \mathbf{z}_{\ell-1}, \qquad \mathbf{z}_\ell = \text{MLP}(\text{LN}(\mathbf{z}'_\ell)) + \mathbf{z}'_\ell
$$

**Classification head.** After the final encoder layer, the `[CLS]` token embedding at index $0$ (`x[:, 0]`) is extracted and passed through a LayerNorm and linear/MLP head to predict class logits.

**Inductive bias and data scaling.** Because ViT discards convolutional inductive biases (spatial locality and translation equivariance), it underperforms comparable convolutional neural networks (CNNs) when trained from scratch on moderate datasets like ImageNet-1k alone. Pretraining on large-scale datasets (ImageNet-21k, JFT-300M) or via self-supervised frameworks such as DINOv2 allows ViT to learn strong, transferable visual features that outperform CNNs at scale.

## Key Concepts

- **Token count and scaling:** For $224 \times 224$ input with $P = 16$, ViT processes $N = 196$ patches plus $1$ `[CLS]` token ($197$ total tokens). Doubling patch size $P$ reduces sequence length $N$ by $4\times$ (cutting quadratic self-attention cost by $16\times $) while quadrupling raw patch size $P^2 C$.
- **Why position embeddings are mandatory:** Self-attention computes pairwise dot products purely from token content and is permutation-invariant. Without position embeddings, permuting all image patches leaves the set of attention outputs unchanged, erasing spatial structure.
- **Equivalence of strided `Conv2d` to patch projection:** A `Conv2d` with `kernel_size = stride = P` slides non-overlapping $P \times P$ windows across the image and applies the same learned linear weights to each patch, matching manual patch flattening followed by `nn.Linear` in a single fused graphics processing unit (GPU) kernel.
- **Role of the `[CLS]` token:** Prepended at index $0$ (following BERT), the `[CLS]` token carries no fixed image patch of its own and aggregates a global image representation across layers via self-attention.

### ELI5

A Vision Transformer cuts the picture into a grid of small squares, like tiles in a mosaic, and treats each tile as a word in a sentence. Each tile is turned into a list of numbers, and a position tag is added so the model knows where it came from. Without those tags the tiles would be a shuffled bag. A special extra token collects what the model learned about the whole image and is used to pick the class. It needs a lot of training data because it has no built-in sense of nearby pixels.

## Worked Examples

**Patch count and flattened dimension for $224 \times 224 \times 3$ input with $P = 16$ vs. $P = 32$:**

- With $P = 16$:

$$
N = \frac{224 \times 224}{16^2} = 14^2 = 196, \qquad \text{tokens} = 196 + 1 = 197, \qquad P^2 C = 16^2 \times 3 = 768
$$

- Doubling patch size to $P = 32$:

$$
N = \frac{224 \times 224}{32^2} = 7^2 = 49, \qquad \text{tokens} = 49 + 1 = 50, \qquad P^2 C = 32^2 \times 3 = 3{,}072
$$

Doubling $P$ divides $N$ by $4$ ($196 \to 49 $) and multiplies flattened patch dimension by $4$ ($768 \to 3{,}072 $).

## Practice Questions

**Q1.** What do the patch count $N$ and the encoder token count depend on, and why is the token count one larger than $N$?
> **Answer:** $N = HW / P^2$ depends on the image size and the patch size, so a smaller patch gives more tokens. The encoder sees $N + 1$ tokens because a learnable `[CLS]` token is prepended to the patch embeddings.

**Q2.** Why must ViT add position embeddings to patch tokens before entering the Transformer encoder?
> **Answer:** Self-attention is permutation-invariant and operates on token content alone without built-in awareness of spatial layout. Adding a learnable $(N + 1) \times D$ position embedding injects patch location information.

**Q3.** How does `nn.Conv2d(3, D, kernel_size=P, stride=P)` implement ViT's linear patch projection?
> **Answer:** Setting stride equal to kernel size extracts non-overlapping $P \times P$ patches and applies the same $D$-output linear transformation to each patch in one efficient operation.

**Q4.** Why does ViT require larger pretraining datasets than CNNs to reach strong accuracy?
> **Answer:** CNNs hard-code locality and translation equivariance into their architecture, which regularizes learning on smaller datasets. ViT lacks these built-in priors and must learn spatial structure from data, requiring large supervised datasets (e.g., ImageNet-21k) or self-supervised pretraining (e.g., DINOv2).

**Q5.** Write the pre-norm encoder block equations for ViT and identify where LayerNorm and residual connections sit.
> **Answer:** $\mathbf{z}'_\ell = \text{MSA}(\text{LN}(\mathbf{z}_{\ell-1})) + \mathbf{z}_{\ell-1}$ and $\mathbf{z}_\ell = \text{MLP}(\text{LN}(\mathbf{z}'_\ell)) + \mathbf{z}'_\ell$. LayerNorm is applied before each sublayer (MSA and MLP), and residual connections are added after each sublayer.

---

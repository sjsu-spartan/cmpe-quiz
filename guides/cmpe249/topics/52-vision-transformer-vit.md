# Vision Transformer (ViT)

## Overview

The Vision Transformer treats an image as a sequence of patches, so the standard transformer architecture, originally developed for text, can be applied to vision with minimal modification.

**Input processing.** A 224x224 image is split into non-overlapping 16x16 patches, giving (224/16)^2 = 14x14 = 196 patches total. Each patch is flattened into a one-dimensional vector: a 16x16 patch with 3 color channels gives 16*16*3 = 768 values. This flattened vector is then linearly projected into a d-dimensional embedding space (commonly d=768) via a fully-connected layer. A special [CLS] (classification) token is prepended to the sequence of patch embeddings, bringing the total token count to 197. A positional encoding (either learned or sinusoidal) is added to each token's embedding, since the transformer's self-attention mechanism has no inherent notion of spatial order on its own.

**Transformer encoder.** The sequence of 197 tokens is processed through L stacked transformer blocks, each containing multi-head self-attention followed by a feedforward (MLP) sublayer, following the standard transformer encoder design.

**Output and classification.** After the final transformer block, the [CLS] token's embedding (not the patch tokens) is extracted and passed through a small MLP classification head to produce class logits. The idea is that the [CLS] token, having attended to all patch tokens through the stacked self-attention layers, accumulates a global summary representation of the entire image.

**Key insight and limitation.** ViT treats images purely as sequences of patches, allowing the same scaling laws and architectures that work for text transformers to be applied to vision. However, ViT requires large-scale pretraining, typically on datasets like ImageNet-21k or JFT, far larger than standard ImageNet-1k, to perform well; it does not learn strong representations from ImageNet-1k alone, since it lacks the convolutional inductive biases (such as locality and translation equivariance) that let CNNs generalize well from smaller datasets. Modern practice often uses DINOv2 or similar self-supervised ViT variants pretrained on large, diverse internet-scale image collections, providing strong off-the-shelf visual features without requiring task-specific large-scale labeled pretraining.

## Key Concepts

- The total token count of 197 (196 patches plus 1 [CLS] token) for a 224x224 image with 16x16 patches is a specific, memorable number worth retaining, since it recurs across many ViT-based architecture discussions.
- Positional encoding is necessary precisely because self-attention, as a mechanism, computes relationships between tokens based purely on their content (via queries, keys, and values), with no inherent sense of which token came "before" or "after," or in vision's case, which patch is spatially adjacent to which. Without positional encoding, shuffling the patch order would produce an identical set of attention computations.
- The [CLS] token's role is specifically to serve as a dedicated summary slot: unlike the 196 patch tokens, which each start out representing a specific local image region, the [CLS] token starts with no inherent spatial meaning and is free to accumulate a global representation through attention over all other tokens across the stacked encoder layers.
- ViT's dependence on large-scale pretraining is a direct consequence of giving up the convolutional inductive biases (locality, translation equivariance) that CNNs have built in architecturally; ViT must instead learn these useful properties from data, which requires substantially more training examples than a CNN needs to reach comparable performance.

## Worked Examples

**Patch and token count derivation for 224x224 input, 16x16 patches.** Number of patches along each spatial dimension: 224 / 16 = 14. Total number of patches: 14 * 14 = 196. Flattened patch dimension: 16 * 16 * 3 (color channels) = 768 values per patch, before the linear projection into the embedding space. Total token count after prepending the [CLS] token: 196 + 1 = 197.

## Practice Questions

**Q1.** For a 224x224 input image split into 16x16 patches, how many patches are produced, and what is the total token count fed into the transformer encoder?
> **Answer:** Number of patches: (224/16)^2 = 14 * 14 = 196. After prepending the [CLS] token, the total token count fed into the transformer encoder is 196 + 1 = 197.

**Q2.** Why must a positional encoding be added to each patch embedding before the transformer encoder processes the sequence?
> **Answer:** Self-attention computes relationships between tokens based on their content (through learned query, key, and value projections), with no built-in sense of token order or spatial position. Without an explicit positional encoding added to each patch's embedding, the model would have no way to distinguish, for example, a patch from the top-left corner of the image from one at the bottom-right, since the raw attention computation treats the sequence as an unordered set of content vectors.

**Q3.** What is the purpose of the [CLS] token in ViT, and why is its final-layer embedding used for classification rather than, say, averaging all 196 patch-token embeddings?
> **Answer:** The [CLS] token is a dedicated learnable token prepended to the patch sequence specifically to serve as a global summary representation. Through the stacked self-attention layers, it attends to and accumulates information from all 196 patch tokens, becoming a learned aggregate representation of the whole image by the final layer. Using its final embedding for classification follows the same convention established by BERT-style text transformers, where a dedicated classification token plays an analogous aggregating role; this is an architectural design choice (one that could in principle be replaced by patch-embedding averaging), rather than a strict mathematical necessity.

**Q4.** Why does ViT require substantially larger-scale pretraining datasets (such as ImageNet-21k or JFT) compared to a standard CNN trained on ImageNet-1k, to reach comparable performance?
> **Answer:** CNNs have built-in convolutional inductive biases, specifically locality (nearby pixels are processed together) and translation equivariance (the same filter detects a pattern regardless of its position in the image), which make them naturally efficient at learning from comparatively smaller datasets. ViT has no such built-in bias; it treats the image purely as an unordered (before positional encoding) sequence of patches, and must learn useful spatial relationships and locality patterns entirely from data through self-attention. This requires substantially more training examples to reach performance comparable to a well-tuned CNN, which is why ViT needs large-scale pretraining on datasets far bigger than ImageNet-1k to perform well.

**Q5.** What is the role of modern approaches like DINOv2 in the practical use of Vision Transformers?
> **Answer:** DINOv2 and similar self-supervised ViT variants are pretrained on large, diverse internet-scale image collections using self-supervised objectives (not requiring human-labeled classes). This produces strong, general-purpose visual feature representations that can be used off-the-shelf for many downstream tasks, without each individual application needing to perform its own large-scale labeled pretraining from scratch, addressing ViT's core limitation of needing large labeled datasets to train well.

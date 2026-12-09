# CLIP: Contrastive Language-Image Pre-Training

> **Final exam weight:** Module 6, Multimodal Deep Learning and Vision-Language Models: **10% of the exam** (post-midterm), the instructor's figure. Topic: CLIP and contrastive learning, about **3.3% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M6 | phase=post | topic="CLIP and contrastive learning" | weight=10.0% -->

## Overview

CLIP (OpenAI, 2021) learns images and text in one shared space using nothing but image and caption pairs from the internet. Instead of training a classifier on a fixed set of labels, it trains an image encoder and a text encoder so that a matching image and caption land close together, and the result can classify images zero-shot by comparing an image with text prompts. This topic covers the CLIP idea, encoders, and use; the loss is in Part 77. It follows Part 75 and leads into BLIP (Part 78).

## Key Concepts

- **The idea** (deck, OpenAI blog and paper arXiv 2103.00020). Jointly train an image encoder and a text encoder to predict the correct pairings in a batch of (image, text) examples.
  - Standard vision systems predict a fixed set of predetermined categories. CLIP instead learns from natural-language supervision that is abundant on the internet.
  - After pre-training, natural language references the learned visual concepts, which enables zero-shot transfer to downstream tasks.
  - The deck quotes the claim that it closes up to 75 percent of the accuracy gap that standard ImageNet models show on shifted test sets while matching the original ResNet-50 on ImageNet zero-shot, without using any of the 1.28 million labeled examples.
- **Applications** (deck). Image classification without task-specific training data, image search (retrieve images from text and the reverse), and content creation that needs both modalities.
- **Contrastive learning.** The model learns by distinguishing correct from incorrect (image, text) pairs. Each image has one correct caption and the other captions in the batch serve as negatives.
- **Shared embedding space.** An image encoder $f_\theta(I)$ and a text encoder $g_\phi(T)$ produce embeddings, which are L2-normalized:

$$
v_i = \frac{f_\theta(I_i)}{\lVert f_\theta(I_i) \rVert}, \qquad t_i = \frac{g_\phi(T_i)}{\lVert g_\phi(T_i) \rVert}, \qquad s_{ij} = v_i^{\top} t_j
$$

  - Normalization puts all embeddings on a unit hypersphere, so the similarity $s_{ij}$ is the cosine similarity. Matching pairs should have high similarity and non-matching pairs low.
- **Implementation recipe** (deck pseudocode).
  1. Encode the image batch and the text batch to features.
  2. Project each to the joint embedding with learned matrices $W_i$ and $W_t$ and L2-normalize.
  3. Compute scaled pairwise cosine similarities $\text{logits} = I_e T_e^{\top} \cdot \exp(t)$, an $n \times n$ matrix, where $t$ is a learned temperature parameter.
  4. Use labels $0, 1, \ldots, n-1$ (the diagonal) with a symmetric cross-entropy loss, averaging the image-to-text and text-to-image directions.
- **Models trained** (deck). Five ResNets and three Vision Transformers.
  - ResNets: ResNet-50, ResNet-101, and three more with EfficientNet-style scaling that use about 4, 16, and 64 times the compute of ResNet-50, named RN50x4, RN50x16, and RN50x64.
  - Vision Transformers: ViT-B/32, ViT-B/16, and ViT-L/14.
  - **Text encoder:** a Transformer. Base size is 63M parameters, 12 layers, 512 wide, 8 attention heads. It operates on a lower-cased byte pair encoding (BPE) of the text with a 49,152 vocabulary. Maximum sequence length is capped at 76. The text is wrapped in [SOS] and [EOS] tokens, and the top-layer activation at the [EOS] token is layer-normalized and linearly projected into the multimodal embedding space.

### ELI5

Imagine matching photos to captions. CLIP is trained by shuffling a big pile of photo-caption pairs and learning which caption belongs to which photo. Once it can do that, you can show it a new photo and a list of possible captions like "a photo of a dog" and "a photo of a cat", and it picks the best match without ever having been trained on a "dog versus cat" task.

## Worked Examples

**Zero-shot classification.** To classify one image into 1,000 classes, build 1,000 text prompts, one per class name. Encode the image and all prompts, compute 1,000 cosine similarities, and choose the largest. Chance is $1/1000 = 0.1$ percent. No class-specific training is used.

**Normalization.** The vector $[3, 4]$ has norm $5$, so its unit version is $[0.6, 0.8]$. For unit vectors the dot product equals the cosine similarity and lies in $[-1, 1]$, with identical directions giving 1.

**Similarity matrix size.** For a batch of $n = 32$ pairs the matrix is $32 \times 32 = 1{,}024$ entries, with 32 positives on the diagonal and 31 negatives for each image.

**Text encoder width.** 8 heads on a 512-wide model give $512/8 = 64$ dimensions per head. The vocabulary embedding table has about $49{,}152 \times 512 \approx 25.2$ million parameters, which is roughly 40 percent of the 63M total. This split is derived arithmetic, not a figure from the deck.

**Compute scaling.** RN50x4, RN50x16, and RN50x64 use about 4, 16, and 64 times the compute of ResNet-50, so RN50x64 is about 16 times RN50x4.

## Practice Questions

**Q1.** What does CLIP train, and what makes zero-shot classification possible?

> **Answer:** It jointly trains an image encoder and a text encoder so that matching image-text pairs have high cosine similarity in a shared space. After training, class names written as text prompts can be compared with an image, so classification works with no task-specific labeled data.

**Q2.** Why does CLIP L2-normalize its embeddings?

> **Answer:** Normalization puts embeddings on a unit hypersphere, so the dot product equals the cosine similarity $s_{ij} = v_i^{\top} t_j$, which is the quantity the contrastive loss compares.

**Q3.** Describe CLIP's text encoder and how it produces a single text feature.

> **Answer:** It is a 63M-parameter Transformer with 12 layers, width 512, and 8 heads, operating on lower-cased BPE with a 49,152 vocabulary and a maximum length of 76. The text is bracketed by [SOS] and [EOS], and the top-layer activation at the [EOS] token is layer-normalized and linearly projected into the multimodal embedding space.

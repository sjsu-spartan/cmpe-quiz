# DPT: Vision Transformer for Dense Prediction

> **Final exam weight:** Module 4, Monocular, Self-Supervised and Foundation Depth Estimation: **15% of the exam** (post-midterm), the instructor's figure. Topic: Visual foundation models for depth, about **5.0% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M4 | phase=post | topic="Visual foundation models for depth" | weight=15.0% -->

## Overview

Dense prediction tasks, such as monocular depth estimation and semantic segmentation, require predicting an output value for every pixel in an image. A standard Vision Transformer (ViT) divides an image into patches and processes them as a flat 1D sequence of tokens with a global receptive field from the very first layer, avoiding the progressive spatial downsampling of CNNs. However, because a ViT outputs a flat token sequence rather than a multi-scale 2D feature pyramid, it cannot directly feed a standard convolutional dense prediction head.

Dense Prediction Transformers (DPT, Ranftl et al., arXiv 2103.13413) keep the ViT encoder for global context and attach a convolutional multi-scale decoder that reassembles intermediate token representations back into 2D image-like feature maps and progressively fuses them from coarse to fine resolution. This DPT encoder-to-decoder pattern is also widely reused inside modern depth foundation models, including MiDaS, Depth Anything V2 (both relative and metric outdoor variants), and ZoeDepth, which produce per-pixel depth maps that can later feed downstream camera-to-BEV lifting pipelines.

## Key Concepts

- **Tokenization:** Converts an input image into a sequence of embeddings. DPT-Base and DPT-Large partition the image into non-overlapping patches (for example, $16 \times 16 $) and apply a linear projection to each patch. DPT-Hybrid replaces linear patch projection with a ResNet-50 convolutional feature extractor whose spatial output serves as the initial tokens.
- **Positional embeddings and readout token:** Learned positional embeddings are added to patch embeddings so the Transformer preserves 2D spatial layout. A special patch-independent readout token (analogous to the ViT `[CLS]` token, not tied to any spatial patch) is appended to the sequence and carried through all Transformer stages.
- **Multi-stage Transformer tap points:** Tokens pass sequentially through the Transformer encoder layers at constant spatial token resolution. Intermediate token sequences are tapped at four stages (from early fine-detail layers to deep semantic layers) and routed to four Reassemble modules.
- **Reassemble blocks:** Convert each flat 1D token sequence back into a 2D image-like feature tensor at scale $1/s$ of the input resolution (denoted $\text{Reassemble-}s$, such as $\text{Reassemble-}4$ at $1/4$ resolution). Each block applies three steps:
  - **Read:** Combines the patch-independent readout token with the patch tokens (such as concatenating or projecting) so global context is folded into spatial tokens.
  - **Concatenate / Spatial reshape:** Reshapes the token sequence back onto a 2D spatial grid.
  - **Resample and Project:** Applies spatial resampling (upsampling or strided downsampling) and channel projection to hit the target scale $1/s$ and channel width.
- **Progressive coarse-to-fine Fusion blocks:** Form the convolutional decoder pyramid. Each Fusion block takes the upsampled feature map from the previous (coarser) Fusion block, passes it through a Residual Convolutional Unit (RCU), and adds it to the matching-scale output from the corresponding Reassemble block. The sum passes through a second RCU, a $\text{Resample-}0.5$ step (stride $0.5$, which doubles spatial resolution by $2\times $), and a channel Project step feeding the next finer stage.
- **Task-specific Head:** Maps the highest-resolution fused feature map to the final per-pixel dense output (such as relative disparity, metric depth, or semantic class logits).
- **Decoder reuse in depth foundation models:** MiDaS and DPT established reusable cross-dataset relative depth priors; Depth Anything V2 pairs a DINOv2 ViT backbone with a DPT-style dense head (and a DPT metric head in its metric outdoor variant) to fuse multi-scale features back to per-pixel depth.

### ELI5: Turning Stickers Back Into a Sharp Map

A Vision Transformer slices a picture into a flat row of small square stickers plus one extra summary sticker, letting every sticker look at every other sticker at once. DPT's Reassemble blocks lay those stickers back onto 2D grids at several zoom levels, and the Fusion blocks merge the blurry big-picture grids with the sharp fine-detail grids step by step until every pixel has both global context and crisp object edges.

## Worked Examples

### ViT Token Count, Reassemble Feature Maps, and Fusion Upsampling

Consider an illustrative $384 \times 384$ input image tokenized into non-overlapping $16 \times 16$ patches ($P = 16 $).

1. **Token count entering the ViT encoder:**
   - The patch grid dimensions are $(384 / 16) \times (384 / 16) = 24 \times 24$.
   - Number of patch tokens: $24 \times 24 = 576$.
   - Including the single patch-independent readout token: $576 + 1 = 577$ tokens per image.

2. **Reassemble feature map dimensions:**
   For a $384 \times 384$ input, each $\text{Reassemble-}s$ block produces a 2D map of size $(384 / s) \times (384 / s)$:

| Reassemble stage | Scale factor | Feature map size |
| :--- | :--- | :--- |
| Reassemble-4 | $1/4$ | $96 \times 96$ |
| Reassemble-8 | $1/8$ | $48 \times 48$ |
| Reassemble-16 | $1/16$ | $24 \times 24$ |
| Reassemble-32 | $1/32$ | $12 \times 12$ |

   Note that the native $24 \times 24$ token grid matches $\text{Reassemble-}16$ because the patch size is $P = 16$. $\text{Reassemble-}4$ and $\text{Reassemble-}8$ upsample the token grid, whereas $\text{Reassemble-}32$ downsamples it by $2\times$.

3. **Coarse-to-fine Fusion doubling:**
   Starting from the coarsest $\text{Reassemble-}32$ map ($12 \times 12 $), each Fusion block applies $\text{Resample-}0.5$ ($2\times$ spatial upsampling):

$$12 \times 12 \xrightarrow{\text{Resample-}0.5} 24 \times 24 \xrightarrow{\text{Resample-}0.5} 48 \times 48 \xrightarrow{\text{Resample-}0.5} 96 \times 96$$

   Each upsampled output matches the spatial dimensions of the next finer Reassemble stage ($\text{Reassemble-}16$, $\text{Reassemble-}8$, and $\text{Reassemble-}4 $), enabling element-wise addition inside the decoder before the task-specific head produces the final dense prediction.

## Practice Questions

**Q1.** Why does a standard ViT encoder require a Reassemble stage before a convolutional dense prediction head can produce per-pixel outputs?

> **Answer:** A ViT encoder outputs a flat 1D sequence of tokens with no explicit 2D spatial grid. Convolutional fusion blocks and dense heads require 2D feature tensors with height and width dimensions. Reassemble folds the readout token into the patch tokens, reshapes the sequence onto a 2D grid, and resamples it to target scales $1/s$ so multi-scale convolutions can operate on it.

**Q2.** What does DPT's decoder gain by tapping and fusing four Transformer stages at multiple spatial scales rather than decoding only the final Transformer layer?

> **Answer:** Earlier Transformer stages preserve finer local spatial detail and edge structure, whereas deeper stages capture broader high-level semantics and global scene geometry. Progressively fusing four tapped stages from coarse ($1/32 $) to fine ($1/4 $) combines global scene consistency with sharp object boundaries.

**Q3.** Why does the native ViT token grid match Reassemble-16 when the patch size is $16$, and what do Reassemble-4, Reassemble-8, and Reassemble-32 do to that grid?

> **Answer:** With patch size $P = 16$, the token grid has $(H/16) \times (W/16)$ positions, which is the $1/16$ scale, so Reassemble-16 needs no spatial resizing. Reassemble-4 and Reassemble-8 upsample the token grid to finer scales, while Reassemble-32 downsamples it. The readout token is one extra token and is not part of the spatial grid.

**Q4.** A student claims the readout token is an extra image patch cropped around the border of the input image. Why is that incorrect?

> **Answer:** The readout token is patch-independent and is not tied to any spatial region of the image. It is appended to the token sequence, carried through all Transformer layers to aggregate global context, and then combined with spatial patch tokens during the Read step of each Reassemble module.

**Q5.** Trace the exact data flow inside one DPT Fusion block, naming its two inputs and the sequence of operations applied before outputting to the next stage.

> **Answer:** A Fusion block receives two inputs: the upsampled feature map from the previous coarser Fusion block and the matching-scale feature map from the corresponding Reassemble block. The previous fusion output passes through a Residual Convolutional Unit (RCU) and is added element-wise to the Reassemble features. The sum passes through a second RCU, a $\text{Resample-}0.5$ layer (halving stride to double spatial resolution), and a channel projection layer for the next stage.

---

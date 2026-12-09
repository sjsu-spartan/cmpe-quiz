# BLIP: Mixture of Encoder-Decoder and CapFilt

> **Final exam weight:** Module 6, Multimodal Deep Learning and Vision-Language Models: **10% of the exam** (post-midterm), the instructor's figure. Topic: BLIP, BLIP-2, Flamingo, and modern VLMs, about **3.3% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M6 | phase=post | topic="BLIP, BLIP-2, Flamingo, and modern VLMs" | weight=10.0% -->

## Overview

CLIP aligns images and text but cannot generate text, and it needs very large, noisy web data. BLIP (Bootstrapping Language-Image Pre-training, Salesforce, 2022) has two ideas: one architecture that can both understand and generate, and a way to clean its own training data. This topic follows CLIP and InfoNCE (Parts 76 and 77) and leads into BLIP-2 (Part 79), which freezes the big models instead of training everything end to end.

## Key Concepts

- **Multimodal mixture of encoder-decoder (MED).** One model that can act in three ways, with shared parameters between them (same colors in the paper's figure).
  - **Unimodal encoders.** Encode the image and the text separately, as CLIP does. No cross-attention, so the two encoders act independently.
  - **Image-grounded text encoder.** Adds cross-attention layers that attend to image features, with bidirectional self-attention. Used for understanding tasks.
  - **Image-grounded text decoder.** Replaces bidirectional self-attention with causal self-attention, and shares the cross-attention and feed-forward layers. Generates captions autoregressively.
- **Three pre-training losses, optimized jointly.**
  - **Image-Text Contrastive (ITC).** CLIP-style symmetric InfoNCE that aligns global image and text embeddings. It trains the unimodal encoders and does no cross-attention.
  - **Image-Text Matching (ITM).** A binary classification loss: using the image-grounded text encoder, predict match (1) or no match (0) for an image-text pair. A small linear head on the [CLS] token makes the prediction. This teaches fine-grained alignment.
  - **Language Modeling (LM).** Cross-entropy for next-token prediction of a caption given an image, using the image-grounded text decoder. This teaches the model to describe images.
- **How to remember them** (deck). ITC is CLIP-style global alignment, ITM is fine-grained understanding ("does this caption describe this specific image?"), and LM is generative supervision ("given this image, write a fluent caption"). Together they teach the model to understand, align, and generate.
- **CapFilt: bootstrapping the data.** Web image-text pairs are noisy. BLIP uses the model itself to build a cleaner dataset.
  - A **captioner** generates synthetic captions for web images.
  - A **filter** removes noisy captions.
  - The cleaned, larger dataset is used to retrain the model.
- **Contrast with CLIP.** CLIP has two unimodal encoders and one loss, and cannot generate text. BLIP adds image-grounded encoder and decoder modes, so it handles understanding and generation in one model.
- **Library use** (deck). `BlipForConditionalGeneration` (Salesforce/blip-image-captioning-base) generates a caption, for example "a woman sitting on the beach with her dog". `BlipForQuestionAnswering` (Salesforce/blip-vqa-base) answers a question about an image.

### ELI5

CLIP can tell whether a caption fits a photo, but it cannot write one. BLIP is a model with three jobs: line up photos and words (ITC), double-check a specific photo-caption pair (ITM), and write captions (LM). It also cleans its own homework: one part writes new captions for web photos and another throws out the bad ones, so the next round trains on better data.

## Worked Examples

**Total loss.** BLIP optimizes $\mathcal{L} = \mathcal{L}_{\text{ITC}} + \mathcal{L}_{\text{ITM}} + \mathcal{L}_{\text{LM}}$. For example values $0.5 + 0.3 + 1.2 = 2.0$. The example values are illustrative.

**ITM loss.** It is a two-class cross-entropy. For a true pair with $p(\text{match}) = 0.9$ the loss is $-\ln 0.9 \approx 0.105$. For a non-matching pair the model scores $p(\text{match}) = 0.9$, the loss is $-\ln(1 - 0.9) = -\ln 0.1 \approx 2.30$, a heavy penalty for confidently accepting a wrong pair.

**LM loss.** For a 4-token caption with token probabilities $0.5, 0.4, 0.8, 0.25$ the average cross-entropy is $\tfrac14(0.693 + 0.916 + 0.223 + 1.386) \approx 0.805$.

**Which mode for which task.** Retrieval by embedding similarity uses the unimodal encoders. Deciding whether a caption matches an image uses the image-grounded text encoder with ITM. Writing a caption or answering in free text uses the image-grounded text decoder.

## Practice Questions

**Q1.** Name BLIP's three pre-training losses and what each teaches.

> **Answer:** ITC aligns global image and text embeddings, like CLIP. ITM is a binary match classifier on the image-grounded text encoder that teaches fine-grained alignment. LM is next-token caption prediction on the image-grounded text decoder that teaches generation.

**Q2.** Explain CapFilt and why BLIP needs it.

> **Answer:** Web image-text pairs are noisy. BLIP uses a captioner to write synthetic captions for web images and a filter to remove bad captions, producing a larger, cleaner dataset to retrain on.

**Q3.** How does the image-grounded text decoder differ from the image-grounded text encoder?

> **Answer:** The encoder uses bidirectional self-attention and is used for understanding, while the decoder replaces it with causal self-attention to generate text autoregressively. They share the cross-attention and feed-forward layers.

# Flamingo and Modern Vision-Language Models

> **Final exam weight:** Module 6, Multimodal Deep Learning and Vision-Language Models: **10% of the exam** (post-midterm), the instructor's figure. Topic: BLIP, BLIP-2, Flamingo, and modern VLMs, about **3.3% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M6 | phase=post | topic="BLIP, BLIP-2, Flamingo, and modern VLMs" | weight=10.0% -->

## Overview

After CLIP, BLIP, and BLIP-2, the lecture covers the models that turned vision-language work into assistants. Flamingo (2022) glues a frozen vision encoder to a frozen LLM with new trainable layers and learns from interleaved image and text. The lecture then surveys PaLI, Kosmos-1, LLaVA, InstructBLIP, and Qwen-VL, which differ mainly in which vision encoder, language model, and bridge they choose. This topic follows Part 79 and completes the multimodal module of the outline.

## Key Concepts

- **Flamingo** (DeepMind, 2022, arXiv 2204.14198): a visual language model for few-shot learning. Its main innovation is an efficient architecture that glues a powerful pre-trained vision encoder and a powerful pre-trained LLM together, keeping both frozen.
  - **Perceiver Resampler** (small, trainable transformer). The vision encoder outputs thousands of feature vectors, which is too many for the LLM. The resampler uses cross-attention with a few learnable queries to compress the variable-sized set of image features into a small, fixed number of visual tokens (for example 64).
  - **Gated XATTN-DENSE layers** (trained). New layers inserted between the frozen LM blocks. A text token goes through a frozen self-attention block, then a new trainable gated cross-attention block, where the text representation is the query and the resampler's visual tokens are the keys and values. The visually conditioned token goes on to the next frozen block. This injects visual information without breaking the LLM's pre-trained knowledge.
  - **The gate.** The cross-attention output is multiplied by $\tanh(\alpha_{\text{xattn}})$, where $\alpha_{\text{xattn}}$ is a learnable scalar initialized to zero. At the start of training the layer adds nothing, so the frozen LLM stays stable, and training gradually opens the gate by increasing $\alpha$.
  - **Interleaved image-text training.** Trained on web pages with images and text mixed together, for example "This is my cat <image>. He is 4 years old. Here he is in a box <image>.". This teaches few-shot prompting: given "<image 1> Eiffel Tower. <image 2> Statue of Liberty. What is <image 3>?" the model can answer "The Golden Gate Bridge" by following the pattern in the examples.
- **Modern VLMs** (deck table).

| Model | Core idea | Vision backbone | Text backbone |
| :--- | :--- | :--- | :--- |
| PaLI (Google, 2022) | Joint multilingual multimodal training | ViT-G (2B parameters, ViT-G/16) | mT5 |
| Kosmos-1 (Microsoft, 2023) | Unified perception-language model | ViT | GPT-style |
| LLaVA (2023) | Align CLIP vision features with an LLM | CLIP ViT-L/14 | LLaMA or Vicuna |
| InstructBLIP | Instruction-tuned BLIP-2 | ViT-L or ViT-G (frozen) | Flan-T5 or Qwen |
| Qwen-VL (Alibaba, 2023) | Larger instruction-tuned LLM on a BLIP-2-style design | ViT-L or Swin-L (frozen) | Qwen-7B or 14B |

  - **PaLI:** handles captioning, VQA, multilingual OCR, and translation at once, trained on about 10B multilingual image-text samples, fusing through shared embeddings and cross-attention.
  - **Kosmos-1** (arXiv 2302.14045, "Language Is Not All You Need"): perception-language grounding beyond vision and text, including captioning, VQA, OCR, and audio reasoning. It frames tasks as language generation, with image or audio tokens fused into the text sequence by a cross-modal embedding projection.
  - **LLaVA** (arXiv 2304.08485): a CLIP ViT-L/14 encoder with a LLaMA or Vicuna language model, joined by a small two-layer MLP projection that maps image features into the LLM's embedding space. It is conversational.
  - **InstructBLIP:** builds on BLIP-2's Q-Former and fine-tunes it on instruction-style tasks (VQA, captioning, GQA, visual reasoning) so the model follows natural-language instructions such as "Describe the image briefly."
  - **Qwen-VL:** extends the BLIP-2 and InstructBLIP design with a larger instruction-tuned LLM, supports image-text chat, OCR reasoning, document understanding, multi-turn conversation, and high-resolution images.
- **How the bridges differ.** BLIP-2: Q-Former with learned queries. Flamingo: Perceiver Resampler plus gated cross-attention layers inside the frozen LLM. LLaVA: a simple MLP projection. InstructBLIP and Qwen-VL: a Q-Former-style bridge with instruction tuning.

### ELI5

Flamingo is a frozen reader of text that you teach to also glance at pictures. A tiny helper squeezes the photo into 64 short notes, and new cross-attention windows let each word peek at those notes. A volume knob on each window starts at zero, so the reader is not confused at the start and learns to turn the pictures up only as much as helps. LLaVA does the same job with an even simpler adapter: a small two-layer network that turns picture features into word-like vectors.

## Worked Examples

**The gate.** A gated layer computes $x + \tanh(\alpha)\cdot\text{XATTN}(x)$. With $\alpha = 0$, $\tanh(0) = 0$ so the output equals $x$ exactly. Growing $\alpha$ opens the gate:

| $\alpha$ | $\tanh(\alpha)$ |
| :--- | :--- |
| 0 | 0.000 |
| 0.1 | 0.100 |
| 0.5 | 0.462 |
| 1 | 0.762 |
| 2 | 0.964 |

The residual form $x + \tanh(\alpha)\cdot\text{XATTN}(x)$ is the standard way to write this gating and is my notation, not a formula printed on the slide.

**Resampler compression.** If a vision encoder gives $4096$ feature vectors and the resampler outputs $64$ tokens, the compression is $4096/64 = 64$ times. The $4096$ is an illustration of "thousands of features".

**LLaVA token count.** A CLIP ViT-L/14 on a $224 \times 224$ image yields $16 \times 16 = 256$ patch features. A two-layer MLP maps each into the LLM embedding space, so the LLM receives 256 visual tokens. This is derived arithmetic from the patch grid, not a figure stated on the slide.

**Q-Former versus MLP.** BLIP-2's bridge compresses 256 patch tokens to 32 queries, while LLaVA's projector keeps all 256 but maps each to LLM dimensions. The first trades detail for fewer tokens, the second keeps detail at a higher token cost.

## Practice Questions

**Q1.** Describe Flamingo's two new trainable components and how the LLM stays stable.

> **Answer:** The Perceiver Resampler compresses many vision features into a small fixed set of visual tokens with learned queries and cross-attention. Gated XATTN-DENSE layers inserted between frozen LLM blocks let text tokens attend to those visual tokens. The cross-attention output is multiplied by $\tanh(\alpha)$ with $\alpha$ initialized to zero, so the layer adds nothing at first and the frozen LLM is undisturbed.

**Q2.** Compare the bridges used by BLIP-2, Flamingo, and LLaVA.

> **Answer:** BLIP-2 uses a Q-Former with about 32 learned queries. Flamingo uses a Perceiver Resampler plus gated cross-attention layers inside the frozen LLM. LLaVA uses a small two-layer MLP projection from CLIP ViT-L/14 features into the LLM's embedding space.

**Q3.** Which vision and text backbones do PaLI and LLaVA use?

> **Answer:** PaLI uses a ViT-G (about 2B parameters) with mT5. LLaVA uses a CLIP ViT-L/14 with LLaMA or Vicuna.

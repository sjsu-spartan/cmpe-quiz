# BLIP-2: The Q-Former and Frozen Encoders

> **Final exam weight:** Module 6, Multimodal Deep Learning and Vision-Language Models: **10% of the exam** (post-midterm), the instructor's figure. Topic: BLIP, BLIP-2, Flamingo, and modern VLMs, about **3.3% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M6 | phase=post | topic="BLIP, BLIP-2, Flamingo, and modern VLMs" | weight=10.0% -->

## Overview

Training a giant vision-and-language model end to end, as BLIP does, is expensive. BLIP-2 (Salesforce, 2023, arXiv 2301.12597) uses off-the-shelf models instead: a frozen image encoder and a frozen large language model, joined by one small trainable module, the Q-Former. This is the template that later vision-language models copy. This topic follows BLIP (Part 78) and leads into Flamingo and the modern VLMs (Part 80).

## Key Concepts

- **The problem it solves** (deck). Vision and language models became enormous, and end-to-end training of a model like BLIP is very expensive.
- **The three parts.**
  - **Frozen image encoder.** A standard ViT (for example from CLIP) that encodes the image into patch features. Not trained.
  - **Frozen LLM.** A standard text-only model such as Flan-T5 or OPT. Not trained.
  - **Q-Former (Querying Transformer).** The only major trainable part. It sits between the other two.
- **How the Q-Former works.**
  - It holds a small set of learned query tokens, about $K \approx 32$.
  - The queries are trainable vectors that start as random values and are updated during training to become specialized "questions" asked of the image, capturing objects, actions, and style.
  - They interact with the frozen visual features through cross-attention.
  - Input: the learned query tokens, and during pre-training optionally text tokens. Output: condensed, language-aligned visual features that capture what is most relevant to the text.
  - Text input is used only during the first pre-training stage, to teach the Q-Former.
- **Three training tasks for the Q-Former**, each with its own attention mask.
  - **Image-Text Matching (ITM):** classify an image-text pair as match or no match. Mask: bidirectional (multimodal), so queries and text can all see each other.
  - **Image-Text Contrastive (ITC):** pull matching pairs together and push others apart, like InfoNCE. Mask: uni-modal.
  - **Image-Grounded Text Generation (IGT):** generate the caption given the image. Mask: multimodal causal. The learned queries can see each other, so they form a full image representation. Text tokens see only earlier text tokens, which is standard for generation, and can also see all the queries.
- **Result.** The Q-Former turns a large, variable set of visual features into a short, fixed set of language-aligned tokens that the frozen LLM can use.
- **Library use** (deck). `Blip2ForConditionalGeneration` with `Salesforce/blip2-flan-t5-xl` does zero-shot captioning and visual question answering (for example "What is the woman wearing?" gives "a blue shirt and shorts"). In Hugging Face, `Blip2VisionModel` wraps a ViT, `Blip2QFormerModel` is the Q-Former, and `Blip2Model` is the main body. The original code is in Salesforce LAVIS.
- **Comparison with BLIP.** BLIP trains the whole model end to end. BLIP-2 freezes the image encoder and the LLM and trains only a small bridge, which cuts training cost and lets it reuse strong existing models.

### ELI5

Imagine a photographer who knows nothing about writing and a writer who cannot see. Both are already experts and neither is retrained. You hire a small translator, the Q-Former, who learns to ask the photographer the right 32 questions and pass short notes to the writer. Only the translator is trained, which is much cheaper than retraining either expert.

## Worked Examples

**Compression by the Q-Former.** A ViT with $14 \times 14$ patches on a $224 \times 224$ image gives $16 \times 16 = 256$ patch tokens (257 with a classification token). The Q-Former passes only $K = 32$ queries to the LLM, a reduction of $256/32 = 8$ times.

**Attention cost.** Cross-attention from 32 queries to 257 visual tokens has $32 \times 257 = 8{,}224$ scores. Full self-attention over the 257 visual tokens would have $257^2 = 66{,}049$, about 8 times more.

**Which parts train.** Frozen image encoder and frozen LLM contribute zero trainable parameters. Only the Q-Former and its queries train. This is the reason the method is cheap: gradients flow only through the bridge, although they must pass through the frozen LLM's computation in the generation stage.

**Masks, by task.**

| Task | Query-query | Text-text | Text sees queries |
| :--- | :--- | :--- | :--- |
| ITM | bidirectional | bidirectional | yes |
| ITC | uni-modal | uni-modal | no (separate) |
| IGT | all queries see each other | causal | yes |

## Practice Questions

**Q1.** Name BLIP-2's three components and say which are trained.

> **Answer:** A frozen image encoder (a ViT), a frozen LLM (such as Flan-T5 or OPT), and the Q-Former. Only the Q-Former is trained.

**Q2.** What do the Q-Former's learned queries do?

> **Answer:** About 32 trainable query vectors cross-attend to the frozen image features and extract the information most relevant to the text, outputting a short, language-aligned set of visual tokens for the LLM.

**Q3.** Explain the attention mask used for image-grounded text generation in the Q-Former.

> **Answer:** A multimodal causal mask: the learned queries can see each other so they form a complete image representation, text tokens see only earlier text tokens as in standard generation, and text tokens can also see all the queries.

# Vision Transformer and Visual Attention Grounding

> **Final exam weight:** Module 6, Multimodal Deep Learning and Vision-Language Models: **10% of the exam** (post-midterm), the instructor's figure. Topic: ViT and visual attention grounding, about **3.3% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M6 | phase=post | topic="ViT and visual attention grounding" | weight=10.0% -->

## Overview

Lecture 26 opens the multimodal section by asking where the transformer fits when the input is an image instead of text. The answer is the Vision Transformer (ViT), which turns an image into a sequence of patch tokens and runs a standard transformer encoder over it. The lecture then looks back at the older way of connecting images to language, RNN and LSTM decoders with visual attention for image captioning and visual question answering, which is the classic example of grounding words in image regions. This topic starts the multimodal and vision-language module and leads into CLIP (Part 76).

## Key Concepts

- **Why modalities differ** (deck). Data is communicated in different ways, follows different distributions, and is structurally different to model. Image-in, text-out and audio-in, text-out are the two multi-modal text generation settings named in the deck.
- **ViT** (Dosovitskiy et al., "An Image is Worth 16x16 Words", ICLR 2021, Google Brain). The deck frames self-attention as a more complex CNN.
  - Split the image into fixed-size patches, linearly embed each patch, add position embeddings, and feed the resulting sequence of vectors to a standard transformer encoder.
  - For classification, prepend an extra learnable classification token to the sequence and use its output.
  - The encoder alternates multiheaded self-attention (MSA) and MLP blocks. LayerNorm is applied before every block and residual connections after every block. The MLP has two layers with a GELU non-linearity.
- **Patch arithmetic.** For an $H \times W$ image and patch size $P$, the number of patches is $(H/P)\cdot(W/P)$, and each flattened patch has $P \cdot P \cdot 3$ values for RGB. One extra token is added for the classification token.
- **Grounding with RNNs and attention** (Fei-Fei Li's CS231n material, in the deck).
  - **Image captioning with an RNN.** The image is encoded into a single context vector $c$, and an RNN decoder emits words until it samples an end token. The problem is the bottleneck: everything the model wants to say must pass through $c$.
  - **Captioning with attention.** Each decoder step uses a different context vector that looks at different parts of the image, so each word can be tied to a region.
  - **Visual question answering (Visual7W, CVPR 2015).** An LSTM reads the image features and the question word by word. At each word it computes attention over the convolutional feature map from its previous hidden state, deciding which regions to focus on. At decoding it scores an answer with a dot product between the answer's transformed visual feature (fc7) and the last LSTM hidden state.
- **Why this is called grounding.** The attention weights say which image regions each word or question token relied on, which links language to specific places in the image.

### ELI5

ViT cuts a picture into a grid of little squares, treats each square like a word, and lets a reader (a transformer) look at all the squares together. Older captioning systems squeezed the whole picture into one summary and then talked from memory, which loses detail. Adding attention lets the writer glance back at a different part of the picture for each word, so "dog" is tied to the dog's patch.

## Worked Examples

**Patch counts.** For a $224 \times 224$ image:

| Patch size | Patches | With classification token |
| :--- | :--- | :--- |
| 32 (ViT-B/32 style) | $7 \times 7 = 49$ | 50 |
| 16 (ViT-B/16 style) | $14 \times 14 = 196$ | 197 |
| 14 (ViT-L/14 style) | $16 \times 16 = 256$ | 257 |

**Patch size and cost.** Halving the patch size from 32 to 16 multiplies the token count by $196/49 = 4$. Self-attention compares every pair of tokens, so its cost grows with the square: $197^2/50^2 \approx 15.5$ times more entries in the attention matrix.

**Patch vector size.** A $16 \times 16$ RGB patch flattens to $16 \times 16 \times 3 = 768$ values before the linear embedding. A $14 \times 14$ patch gives $588$.

**Attention over regions.** If a captioning decoder attends over a $7 \times 7$ grid of 49 regions, the weights form a distribution over 49 regions that sums to 1. A uniform distribution would give each region $1/49 \approx 0.020$, so a focused step gives some regions far more weight.

## Practice Questions

**Q1.** Describe how ViT turns an image into a transformer input and how it classifies.

> **Answer:** It splits the image into fixed-size patches, linearly embeds each one, adds position embeddings, prepends a learnable classification token, and feeds the sequence to a standard transformer encoder. The output at the classification token is used for classification.

**Q2.** What is the bottleneck in RNN image captioning and how does attention remove it?

> **Answer:** The whole image is compressed into a single context vector $c$, so everything the model wants to say must pass through it. With attention, each decoder step uses a different context vector that looks at different image regions.

**Q3.** Why does a smaller patch size make ViT more expensive, and what does one flattened patch contain?

> **Answer:** The number of patches is $(H/P)(W/P)$, so a smaller patch size $P$ gives a longer sequence, and self-attention compares every pair of tokens so its cost grows with the square of the sequence length. Each flattened RGB patch holds $P \cdot P \cdot 3$ values, which a linear layer then embeds.

## Group 5A: Multimodal Deep Learning and Vision-Language Models

Covers Parts 75 to 80 (Lecture 26). Exam Module 6 (10% of the exam, post-midterm).

### Vision Transformer and Visual Attention Grounding

- **ViT:** split the image into fixed patches, linearly embed, add position embeddings, prepend a learnable classification token, and run a standard transformer encoder (MSA and MLP blocks, LayerNorm before, residual after, GELU in the MLP).
- **Patch counts at 224:** patch 32 gives 49, patch 16 gives 196 (197 tokens), patch 14 gives 256. Halving the patch size quadruples tokens and multiplies attention cost about 16 times.
- **Grounding:** RNN captioning squeezes the image into one context vector (a bottleneck). Attention gives each word its own context vector over image regions. Visual7W VQA computes attention over the feature map at each question word.

### CLIP and InfoNCE

- **CLIP:** an image encoder and a text encoder trained so matching pairs have high cosine similarity (L2-normalized embeddings). Zero-shot classification compares an image with text prompts of class names.
- **Text encoder:** 63M parameters, 12 layers, width 512, 8 heads, lower-cased BPE with a 49,152 vocabulary, max length 76, feature taken at the [EOS] token.
- **InfoNCE:** $\mathcal{L}_{I\to T} = -\frac1N\sum_i \log\frac{\exp(s_{ii}/\tau)}{\sum_j\exp(s_{ij}/\tau)}$, a cross-entropy where the correct class for image $I_i$ is text $T_i$. CLIP averages both directions. A model with no information scores $\ln N$.

### BLIP and BLIP-2

- **BLIP:** a mixture of encoder-decoder with three losses: ITC (CLIP-style alignment), ITM (binary match classification), and LM (caption generation). **CapFilt:** a captioner writes synthetic captions and a filter removes noisy ones.
- **BLIP-2:** frozen image encoder, frozen LLM, and a trainable Q-Former with about 32 learned queries that cross-attend to the image features. Q-Former tasks use different masks: ITM bidirectional, ITC uni-modal, generation multimodal causal.

### Flamingo and Modern VLMs

- **Flamingo:** frozen vision encoder and LLM, a Perceiver Resampler that compresses features to a fixed small set of tokens, and gated cross-attention layers between frozen LM blocks. The gate is $\tanh(\alpha)$ with $\alpha$ initialized to zero. Trained on interleaved image-text data for few-shot prompting.
- **Modern VLMs:** PaLI (ViT-G with mT5), Kosmos-1 (ViT with a GPT-style decoder), LLaVA (CLIP ViT-L/14 with LLaMA or Vicuna through a two-layer MLP), InstructBLIP (instruction-tuned BLIP-2), Qwen-VL (BLIP-2-style design with Qwen-7B or 14B).

# Why Decoder-Only Models Won for General-Purpose Assistants

> **Final exam weight:** Module 3, Encoder-Decoder vs. Decoder-Only LLMs, Evaluation, Scaling Laws and Decoding: **15% of the exam** (post-midterm), the instructor's figure. Topic: Encoder-decoder vs decoder-only models, about **3.8% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M3 | phase=post | topic="Encoder-decoder vs decoder-only models" | weight=15.0% -->

## Overview

Encoder-decoder Transformers (such as T5 and BART) and encoder-only masked language models (such as BERT and RoBERTa) remain effective for specialized NLP workloads, yet decoder-only Transformers became the dominant architecture for general-purpose assistants. Four engineering and modeling advantages drive this convergence: alignment between training and inference objectives, serving efficiency via key-value (KV) caching, compatibility with massive unpaired web text, and lower per-layer attention overhead. Understanding both these strengths and where bidirectional or encoder-decoder architectures still excel is essential for selecting the right model family in practice.

## Key Concepts

- **Train-inference objective alignment.** Next-token prediction (causal language modeling) matches streamed autoregressive decoding token for token. Every token in a training sequence provides a dense gradient signal, and the model performs the exact same next-token operation at inference that it practiced during pretraining, eliminating structural pretrain-inference mismatch.
- **Serving efficiency and KV caching.** During autoregressive decoding, causal masking guarantees that token $i$ attends only to positions $j \le i$. Consequently, the key and value projections $(K_j, V_j)$ of earlier tokens never change when new tokens are appended. Inference engines store past $(K, V)$ states in a **KV cache** and compute attention only for the newly generated token against the cache:
  - Without KV caching, generating token $t$ recomputes all $t$ positions, incurring $O(t^2)$ attention work per step ($O(T^3)$ across $T$ tokens).
  - With KV caching, each decode step runs a single query vector against $t$ cached keys/values ($O(t)$ per step, $O(T^2)$ across $T$ tokens), and multi-turn chats can reuse cached prompt prefixes across turns.
- **Web-scale data compatibility.** Causal next-token prediction trains directly on raw, unpaired, heterogeneous text (web pages, books, code, transcripts). By contrast, encoder-decoder models (such as T5) achieve their strongest task transfer with curated paired or structured span-denoising datasets, which are harder to construct cleanly at web scale.
- **Fewer attention blocks and no separate encoder pass.**
  - In an encoder-decoder model, inference runs a separate bidirectional encoder pass over the prompt, and every decoder layer executes **two** attention blocks: masked self-attention over past outputs plus **cross-attention** over all $m$ encoded prompt tokens. Cross-attention adds latency, memory bandwidth traffic, and compute that worsen as prompt length $m$ grows.
  - A decoder-only layer executes **one** masked self-attention block over the unified sequence (prompt plus past outputs), removing both the separate encoder stack and per-layer cross-attention.
- **Why masked language models (MLMs) struggle with free-form generation.** BERT-style MLMs exhibit two structural mismatches for open-ended generation:
  - **Conditional independence of co-masked tokens.** When multiple positions are masked in one pass, an MLM predicts each masked token independently conditioned only on unmasked context, ignoring dependencies among generated tokens and producing incoherent multi-token continuations.
  - **Pretrain-inference token mismatch.** The `[MASK]` token appears throughout pretraining but never appears in natural inference prompts.
- **Where encoder-only and encoder-decoder models still excel.** Decoder-only dominance applies to general-purpose assistants, not every ML workload:
  - **Encoder-only models** (BERT, DeBERTa, embedding encoders) remain highly parameter-efficient for dense retrieval embeddings, reranking, and token or sequence classification.
  - **Encoder-decoder models** (T5, BART, Whisper) remain strong for bounded, strongly separated sequence-to-sequence tasks such as neural machine translation, speech-to-text, and constrained summarization.

### Common Pitfalls

- **Treating "decoder-only won" as universal dominance on every benchmark.** Smaller encoder-only or encoder-decoder models frequently beat much larger decoder-only models on latency-sensitive classification, embedding retrieval, or dedicated machine translation.
- **Ignoring the KV cache memory bottleneck.** While KV caching saves compute during decoding, cache memory grows linearly with context length $T$, layer count $L$, and batch size $B$, making long-context serving memory-bandwidth bound.
- **Forgetting why KV caching requires causal masking.** If bidirectional attention were used over the growing sequence, appending token $t$ would alter the hidden states (and therefore keys and values) of all earlier tokens $1, \dots, t-1$, invalidating the cache.

### ELI5

An encoder-decoder model works like a two-person relay: one person reads the whole document and passes summary notes to a second person, who has to re-check those notes before writing every single word. A decoder-only model is one person reading and writing in a single notebook. Because earlier pages never change once written, the writer keeps sticky-note tabs (the KV cache) on past pages and only adds one new line at the bottom, avoiding extra hand-offs while using the exact same skill in practice that they learned in training.

## Worked Examples

### Example 1: Comparing Attention-Block Counts

Compare a 12-layer encoder-decoder Transformer (12 encoder layers + 12 decoder layers) against a 12-layer decoder-only Transformer:

- **12-layer encoder-decoder:**
  - Encoder stack: $12$ bidirectional self-attention blocks.
  - Decoder stack: $12$ masked self-attention blocks + $12$ cross-attention blocks = $24$ decoder attention blocks.
  - Total attention blocks: $12 + 24 = 36$ (including $12$ cross-attention blocks).
- **12-layer decoder-only:**
  - Decoder stack: $12$ masked self-attention blocks, $0$ cross-attention blocks, and $0$ encoder blocks.
  - Total attention blocks: $12$.

Both designs still retain one position-wise MLP per layer, so removing the encoder and cross-attention eliminates two-thirds of the attention blocks for a fixed decoder depth.

### Example 2: KV Cache Memory Scaling

For standard multi-head attention (MHA) with batch size $B$, sequence length $T$, $L$ layers, hidden dimension $d_{\text{model}} = H \cdot d_k$, and $b$ bytes per scalar (FP16 uses $b = 2$ bytes), the KV cache stores one key vector and one value vector per token per layer:

$$\text{KV Cache Bytes} = 2 \cdot B \cdot L \cdot T \cdot d_{\text{model}} \cdot b$$

1. **GPT-1 scale ($L = 12$, $d_{\text{model}} = 768$, $B = 1$, FP16 $b = 2$ bytes):**
   - Values per token per layer: $2 \times 768 = 1{,}536$ values ($3{,}072$ bytes).
   - Values per token across 12 layers: $12 \times 1{,}536 = 18{,}432$ values.
   - Bytes per token: $18{,}432 \times 2 = 36{,}864\text{ bytes} = 36\text{ KiB}$ ($\approx 36.9\text{ KB} $).
   - For $T = 1{,}000$ tokens: $36{,}864 \times 1{,}000 = 36{,}864{,}000\text{ bytes} \approx 36.86\text{ MB}$ ($\approx 35.16\text{ MiB} $).

2. **Modern 7B-class assistant scale ($L = 32$, $d_{\text{model}} = 4{,}096$, $B = 1$, FP16 $b = 2$ bytes, standard MHA):**
   - Bytes per token: $2 \times 32 \times 4{,}096 \times 2 = 524{,}288\text{ bytes} = 512\text{ KiB}$ ($0.5\text{ MiB} $).
   - For $T = 4{,}096$ tokens: $524{,}288 \times 4{,}096 = 2{,}147{,}483{,}648\text{ bytes} = 2.0\text{ GiB}$ for a single active sequence.

At batch size $B = 16$, that single 7B model needs $32\text{ GiB}$ purely for KV caches, illustrating why serving engines adopt Grouped-Query Attention (GQA) and KV cache quantization to curb memory growth.

## Practice Questions

**Q1.** Explain why next-token prediction avoids the pretrain-inference mismatch found in span-denoising or masked language models during open-ended generation.

> **Answer:** A span-denoising model learns to reconstruct corrupted spans marked by sentinel tokens, and a masked LM learns to fill `[MASK]` tokens, neither of which occurs when an assistant streams a fresh continuation at inference. A decoder-only model trains on next-token prediction and performs next-token prediction at inference, so the training distribution and generation procedure align directly.

**Q2.** Explain how KV caching accelerates autoregressive decoding and identify the exact property of masked self-attention that keeps cached states valid.

> **Answer:** During decoding, KV caching saves the projected key and value vectors $(K_j, V_j)$ of all previously processed tokens so each new step projects only the latest token and attends against the cached history, cutting per-step attention work from $O(t^2)$ recomputation to $O(t)$. This remains valid strictly because causal masking prevents earlier positions $j < t$ from attending to the new token $t$, guaranteeing that past keys and values never change.

**Q3.** In an encoder-decoder model with $L$ decoder layers and an encoded prompt of length $m$, describe how per-token cross-attention cost scales with prompt length $m$ and why long prompts hurt serving latency.

> **Answer:** At every one of the $L$ decoder layers, each newly generated output token computes cross-attention against all $m$ encoder output states. Even when encoder keys and values are cached after the initial encoder pass, every decode step still reads and attends over $O(L \cdot m)$ key-value vectors per output token in addition to decoder self-attention, increasing memory bandwidth traffic and per-token latency linearly with prompt length $m$.

**Q4.** Give two reasons BERT-style masked language models are poorly suited for generating long, coherent free-form continuations.

> **Answer:** First, when predicting multiple masked tokens in one forward pass, an MLM models them as conditionally independent given the unmasked context, ignoring token-to-token dependencies needed for coherent prose. Second, `[MASK]` tokens appear during pretraining but are absent from natural inference prompts, introducing a train-test distribution mismatch.

**Q5.** Suppose a small research team has only a modest, clean paired dataset (for example, 50,000 document-summary pairs) and limited compute. Which of the four decoder-only arguments weakens most in this regime, and what experiment should the team run?

> **Answer:** The web-scale data availability argument weakens most, because the team is not training on trillions of noisy unpaired web tokens and already possesses curated input-output pairs with a clear boundary. The team should benchmark a parameter-matched encoder-decoder model against a decoder-only model on the exact 50,000-pair dataset under the same compute budget, measuring held-out summarization quality (ROUGE/human ratings) alongside decoding latency.

---

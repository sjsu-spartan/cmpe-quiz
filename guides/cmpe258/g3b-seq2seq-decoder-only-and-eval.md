## Group 3B: Seq2Seq, Decoder-Only LLMs, and Language Modeling Evaluation

Covers Parts 45 to 51 (Weeks 10 to 12, Post-Midterm).

### Encoder-Decoder Models (BART and T5)

- **BART:** Denoising autoencoder pairing a bidirectional encoder with an autoregressive decoder trained to reconstruct corrupted text (token masking, deletion, text infilling, sentence permutation).
- **T5:** Casts every NLP task into a unified **text-to-text** format using span-corruption pre-training with sentinel tokens.
- **Limits of Encoder-Decoder for General LLMs:** Splits parameters between separate encoder and decoder stacks, adds cross-attention complexity, and underperforms unified decoder-only scaling for open-ended few-shot in-context generation.

### GPT Decoder-Only Architecture and Why Decoder-Only Won

- **Causal LM Objective & Shift Trick:** Predicts token $x_t$ given $x_{<t}$ via next-token cross-entropy across every token in parallel using a single causal mask (`inputs = seq[:-1]`, `targets = seq[1:]`).
- **Why Decoder-Only Won:**
  - Every token in a training sequence contributes a supervision gradient (unlike MLM's 15% masked subset).
  - Single unified stack maximizes parameter efficiency and enables fast **KV-cache** reuse during autoregressive decoding.
  - Naturally supports zero-shot and few-shot **in-context learning (ICL)** by framing instructions and demonstrations in the prefix.

### Language Modeling Evaluation (Perplexity and BPB)

- **Perplexity (PPL):** Exponentiated average negative log-likelihood per token:

$$\text{PPL} = \exp\!\left(-\frac{1}{N} \sum_{t=1}^N \log p(x_t \mid x_{<t})\right) = e^{\mathcal{L}_{\text{CE}}}$$

  Lower PPL is better, but PPL depends directly on **tokenizer granularity** and cannot fairly compare models with different vocabularies.
- **Bits-Per-Byte (BPB):** Normalizes total negative log-likelihood (in bits, base-2) by the exact number of UTF-8 **bytes** in the raw text, providing a **tokenizer-independent** comparison across different LLMs.

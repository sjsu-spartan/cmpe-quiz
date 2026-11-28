## Group 3A: Encoders, Tokenization, Sentence Embeddings, and RAG

Covers Parts 38 to 44 (Weeks 9 to 10, Post-Midterm).

### BERT and Bidirectional Pre-Training

- **Architecture:** Encoder-only Transformer using bidirectional self-attention over `[CLS]` + tokens + `[SEP]`.
- **Pre-Training Objectives:**
  - **MLM (Masked Language Modeling):** Masks 15% of tokens (`80% [MASK], 10% random, 10% unchanged` to curb pretrain/finetune mismatch) and predicts masked tokens from both left and right context.
  - **NSP (Next Sentence Prediction):** Binary classification of whether sentence B follows sentence A.
- **Extractive QA Fine-Tuning:** Predicts start and end token pointer distributions over the context span.

### Subword Tokenization, SBERT, and Hard Negatives

- **Subword Tokenization (BPE, WordPiece, SentencePiece):** Balances character-level coverage (eliminating OOV `[UNK]` explosions) with word-level efficiency.
- **Why Raw BERT Fails for Retrieval:** Cross-encoding every query-document pair costs $O(N^2)$ forward passes; mean-pooling raw BERT gives anisotropic embeddings.
- **SBERT (Bi-Encoder):** Uses Siamese/triplet shared-weight encoders + pooling to map sentences to fixed vectors searchable in $O(1)$ / ANN via **cosine similarity**.
- **Contrastive Losses & Hard Negatives:** **Multiple Negatives Ranking Loss (MNRL)** treats all other in-batch positives as negatives; mining **hard negatives** (lexically similar but semantically wrong passages) sharpens retrieval boundaries far more than easy random negatives.

### RAG and Retrieval Metrics

- **RAG Pipeline:** Embed query -> dense/hybrid retrieve top-$k$ chunks -> inject retrieved context into LLM prompt to ground generation and reduce hallucinations.
- **Core Retrieval Metrics:** `Recall@k`, `MRR` (Mean Reciprocal Rank of first relevant hit), and `NDCG@k` (graded relevance discounted logarithmically by rank).

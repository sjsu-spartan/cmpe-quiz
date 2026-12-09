# Sentence Embeddings, SBERT, and RAG Retrieval

> **Final exam weight:** Module 2, Encoder-Only Models, Tokenization, Sentence Embeddings and RAG: **15% of the exam** (post-midterm), the instructor's figure. Topic: SBERT and RAG metrics, about **5.0% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M2 | phase=post | topic="SBERT and RAG metrics" | weight=15.0% -->

## Overview

Token-level encoders such as vanilla BERT produce one contextualized vector per input token rather than a single calibrated vector for an entire sentence. Comparing thousands or millions of sentences for semantic similarity, clustering, or dense retrieval with vanilla BERT fails on two fronts: uncalibrated pooled vectors yield weak similarity scores, and cross-encoding sentence pairs requires $O(N^2)$ full Transformer forward passes ($\frac{N(N-1)}{2} \approx 50\text{M}$ passes for $N = 10{,}000$ sentences).

**Sentence-BERT (SBERT)** (Reimers and Gurevych, 2019) resolves both issues by fine-tuning a pretrained BERT or RoBERTa backbone inside a **Siamese or triplet network with shared weights**. Each sentence passes independently through the encoder, and a pooling layer (mean pooling, max pooling, or `[CLS]` pooling) collapses token vectors into a single fixed-size sentence embedding (such as 768 dimensions for `bert-base` or 384 dimensions for distilled models like `all-MiniLM-L6-v2`). This reduces corpus indexing to $O(N)$ offline passes and query-time search to $O(1)$ encoder pass plus fast $O(N)$ cosine-similarity or FAISS vector lookup.

In **Retrieval-Augmented Generation (RAG)**, sentence embeddings power the **Retrieval** stage that grounds a Large Language Model (LLM) in fresh external enterprise knowledge without constant retraining.

## Key Concepts

### 1. Token Pooling Strategies

A Transformer outputs `last_hidden_state` of shape `(batch_size, seq_len, hidden_dim)`. Converting token vectors into one sentence vector requires pooling:

- **`[CLS]` pooling**: Extracts the first token hidden state (`outputs.last_hidden_state[:, 0, :]`).
- **Mean pooling**: Averages non-padding token vectors across sequence length (default and typically strongest in SBERT).
- **Max pooling**: Takes the element-wise maximum across token vectors.

Without similarity-oriented fine-tuning, all three pooling strategies applied to vanilla BERT produce weak standalone sentence embeddings.

### 2. Computational Complexity: Cross-Encoder (Vanilla BERT) vs. Bi-Encoder (SBERT)

- **Vanilla BERT (cross-encoder)**: Concatenates `(Sentence A, Sentence B)` into one sequence and runs full token-to-token cross-attention across all layers for every pair.
  - All-pairs search across $N$ sentences: $\frac{N(N-1)}{2} = O(N^2)$ Transformer passes ($\approx 50\text{M}$ passes for $N = 10{,}000$).
  - Searching 1 query against $N$ candidates: $O(N)$ full Transformer passes at query time.
- **SBERT / `SentenceTransformer` (bi-encoder)**:
  1. **Offline precomputation**: Encode all $N$ candidates once into a matrix of shape `[N, d]` in $O(N)$ encoder passes (`model.encode(candidates)`).
  2. **Online query**: Encode the single query in $O(1)$ encoder pass (`model.encode(query)`, shape `[d]`) and compute dot products or cosine similarities against the matrix in $O(N)$ lightweight vector operations (`np.dot(candidate_embeddings, query_embedding)` or approximate nearest-neighbor search in FAISS).

### 3. Siamese/Triplet Architecture and Training Objectives

SBERT passes two sentences $(A, B)$ or a triplet `(anchor, positive, negative)` through **weight-sharing** BERT/RoBERTa branches, pools each branch into fixed-size vectors $\mathbf{u}, \mathbf{v} \in \mathbb{R}^d$, and optimizes task-appropriate objectives:

- **Classification objective (NLI)**: Concatenates $[\mathbf{u}; \mathbf{v}; \lvert \mathbf{u} - \mathbf{v} \rvert]$ (dimension $3d$) and trains a 3-class softmax head with Cross-Entropy Loss.
- **Regression objective (STS)**: Computes $\cos(\mathbf{u}, \mathbf{v})$ and minimizes Mean Squared Error (MSE) against normalized human similarity scores.
- **Triplet objective**: Pulls the positive vector $\mathbf{s}_p$ closer to anchor $\mathbf{s}_a$ than negative $\mathbf{s}_n$ by margin $\epsilon$:

$$\mathcal{L}_{\text{triplet}} = \max\!\left(\lVert \mathbf{s}_a - \mathbf{s}_p \rVert - \lVert \mathbf{s}_a - \mathbf{s}_n \rVert + \epsilon,\ 0\right)$$

Model dimensionality comparison:

- **`bert-base-uncased`**: 768-dimensional hidden representation.
- **`all-MiniLM-L6-v2`**: Distilled, faster SentenceTransformer model with a 384-dimensional embedding space tuned specifically for semantic similarity and dense retrieval.

Supported downstream tasks for fixed-size SBERT vectors include semantic search, semantic textual similarity (STS), sentence/document clustering, dense vector information retrieval, and retrieval-based question answering.

### 4. SBERT Training and Fine-Tuning Datasets

- **SNLI and MultiNLI**: `(premise, hypothesis)` pairs labeled into 3 classes (`entailment`, `contradiction`, `neutral`). MultiNLI extends SNLI across multiple genres (such as news, fiction, and travel); combined, they form the multi-domain NLI corpus for initial SBERT training.
- **STS Benchmark (Semantic Textual Similarity)**: Sentence pairs annotated with continuous human similarity scores on $[0, 5]$ ($0 =$ no similarity, $5 =$ semantic equivalence), used for regression fine-tuning (Cosine Similarity + MSE Loss) and correlation evaluation.
- **Quora Duplicate Questions**: Binary duplicate vs. non-duplicate question pairs used for paraphrase training with Contrastive Loss or Triplet Loss (`anchor = q1`, `positive = duplicate`, `negative = different`).
- **PAWS (Paraphrase Adversaries from Word Scrambling)**: Adversarial word-swapped pairs with high lexical and syntactic overlap but different meanings. Training on PAWS penalizes superficial bag-of-words overlap shortcuts and forces true semantic sensitivity.

### 5. Retrieval-Augmented Generation (RAG) Workflow

A RAG architecture has two primary stages, **Retrieval** and **Generation**, with Sentence Embeddings powering the Retrieval stage to maintain information freshness and ground LLM responses in external enterprise data:

1. **Chunking**: Split internal enterprise documents into smaller text chunks.
2. **Indexing (Offline)**: Encode every chunk into a dense vector using the Sentence Embedding model and store the vectors in a Vector Database.
3. **Query Encoding (Online)**: Encode the user's incoming question into a vector using the **same** Sentence Embedding model.
4. **Top-K Recall and Generation**: Compute Cosine Similarity between the query vector and stored chunk vectors to retrieve the Top-K most relevant chunks, then inject those chunks into the LLM prompt as grounded context.

### Common Pitfalls

- **Assuming SBERT uses separate unshared encoders per branch**: All branches in a Siamese or triplet SBERT network share the exact same encoder parameters so every sentence maps into one consistent vector space.
- **Encoding documents and queries with different embedding models in RAG**: Offline chunks and online queries must use the exact same embedding model; vectors from different models live in incompatible coordinate spaces.
- **Confusing $O(N)$ Transformer passes with $O(N)$ dot products at query time**: SBERT requires only $O(1)$ Transformer forward pass per incoming query; the $O(N)$ step is lightweight vector dot-product/cosine scoring (or sublinear ANN search with FAISS).
- **Mixing up NLI and STS label formats**: SNLI/MultiNLI use 3 discrete classes (`entailment`, `contradiction`, `neutral`), whereas STS Benchmark uses continuous similarity scores in $[0, 5]$.
- **Ignoring lexical-overlap shortcuts**: Models trained only on easy negatives often score word-scrambled non-paraphrases too high; adversarial datasets like PAWS expose and correct this failure mode.

### ELI5

Imagine comparing 10,000 resumes to find duplicates. Vanilla BERT works like a committee that can only judge two resumes when stapled together and read side-by-side from start to finish, requiring $\frac{10{,}000 \times 9{,}999}{2} \approx 50\text{M}$ readings. SBERT instead reads each resume once and writes a 384-number summary card for it (10,000 reads total). Afterward, comparing any two resumes is just comparing their summary cards with a dot product in milliseconds.

## Worked Examples

### Example 1: Pairwise Comparison Cost for 10,000 Sentences

Suppose a corpus holds $N = 10{,}000$ sentences and we need the most similar pair:

1. **Vanilla BERT (cross-encoder)**:
   - Every unordered pair $(s_i, s_j)$ must be concatenated and passed through BERT:

$$\frac{N(N - 1)}{2} = \frac{10{,}000 \times 9{,}999}{2} = 49{,}995{,}000 \approx 50\text{M Transformer forward passes}$$

2. **SBERT (`all-MiniLM-L6-v2`)**:
   - Encode each sentence once in $N = 10{,}000$ forward passes to form $E \in \mathbb{R}^{10{,}000 \times 384}$.
   - Normalize rows to unit L2 norm; all pairwise cosine similarities are then computed by a single matrix multiply $E E^\top$ with zero additional Transformer passes.

### Example 2: Online Query Search Tensor Shapes (`all-MiniLM-L6-v2`)

Given $N = 5{,}000$ indexed enterprise chunks and 1 incoming query encoded with `all-MiniLM-L6-v2` ($d = 384 $):

1. Offline indexing: `candidate_embeddings = model.encode(candidates)` produces shape `[5000, 384]`.
2. Online query encoding: `query_embedding = model.encode(query)` produces shape `[384]`.
3. Similarity scoring: `similarities = np.dot(candidate_embeddings, query_embedding)` multiplies `[5000, 384]` by `[384]` to output a 1-D array of shape `[5000]`, giving one similarity score per candidate chunk (equivalent to cosine similarity when embeddings are L2-normalized).

## Practice Questions

**Q1.** Why does vanilla BERT require $O(N^2)$ forward passes to compare $N$ sentences pairwise, and why can it not simply cache standalone vectors out of the box?
> **Answer:** Vanilla BERT concatenates each pair `(Sent A, Sent B)` and computes full cross-attention across all tokens in both sentences from scratch, costing $\frac{N(N-1)}{2} = O(N^2)$ forward passes ($\approx 50\text{M}$ for $N = 10{,}000$). Caching raw `[CLS]` or mean-pooled vectors from un-fine-tuned vanilla BERT produces poorly calibrated embeddings that perform weakly under cosine similarity.

**Q2.** How does SBERT modify BERT's training architecture to produce effective standalone sentence embeddings, and how are weights handled across branches?
> **Answer:** SBERT places a pretrained BERT or RoBERTa encoder inside a Siamese (two-branch) or triplet (three-branch) network where all branches share identical encoder weights. Each sentence is encoded independently, pooled (mean, max, or `[CLS]`), and fine-tuned with NLI classification, STS regression, or contrastive/triplet objectives so cosine similarity reflects semantic similarity.

**Q3.** State the offline and online complexities and tensor shapes when searching 1 query against $N$ candidates using `all-MiniLM-L6-v2`.
> **Answer:** Offline, all $N$ candidates are encoded once in $O(N)$ Transformer passes to yield `candidate_embeddings` of shape `[N, 384]`. Online, the single query requires $O(1)$ Transformer pass to yield `query_embedding` of shape `[384]`, followed by an $O(N)$ dot product (`np.dot(candidate_embeddings, query_embedding)`) producing a similarity vector of shape `[N]` with no re-encoding of candidates.

**Q4.** What specific failure mode is the PAWS dataset designed to expose and mitigate in sentence embedding models?
> **Answer:** PAWS (Paraphrase Adversaries from Word Scrambling) constructs word-swapped sentence pairs that share high lexical and syntactic overlap while carrying different meanings. Training on PAWS prevents embedding models from relying on superficial word-overlap shortcuts and forces genuine semantic representation.

**Q5.** Trace the four steps through which Sentence Embeddings operate inside a Retrieval-Augmented Generation (RAG) system.
> **Answer:** (1) Split enterprise documents into text chunks. (2) Encode all chunks offline with the Sentence Embedding model and index their vectors in a Vector Database. (3) At query time, encode the user's question with the same Sentence Embedding model. (4) Compute Cosine Similarity between the query vector and stored chunk vectors to retrieve the Top-K most relevant chunks and supply them to the LLM prompt as grounded context.

---

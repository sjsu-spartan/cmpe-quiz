# RAG Retrieval Metrics, IR Benchmarks, and Encoder-Decoder Seq2Seq

> **Final exam weight:** Module 2, Encoder-Only Models, Tokenization, Sentence Embeddings and RAG: **15% of the exam** (post-midterm), the instructor's figure. Topic: SBERT and RAG metrics, about **5.0% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M2 | phase=post | topic="SBERT and RAG metrics" | weight=15.0% -->

## Overview

In a Retrieval-Augmented Generation (RAG) system, answer quality depends directly on retrieval quality: if the retriever fetches irrelevant passages, the generator produces wrong or hallucinated answers ("Garbage in, Garbage out"). Evaluating dense embedding models therefore requires information-retrieval (IR) metrics that measure both whether relevant passages appear in the Top-K list and how high they are ranked. Core IR metrics include **Hit Rate / Recall@K**, **Precision@K**, **MAP (Mean Average Precision)**, **MRR (Mean Reciprocal Rank)**, and **NDCG (Normalized Discounted Cumulative Gain)**, paired with two standard evaluation suites: **SentEval** (for general sentence-representation transfer and similarity) and **BEIR** (Thakur et al., 2021, from UKP Lab, spanning 18+ datasets for zero-shot retrieval).

Moving beyond fixed-vector retrieval to general sequence-to-sequence mapping introduces **Encoder-Decoder** architectures. While encoder-only models excel at classification, tagging, and embedding retrieval, they cannot directly handle arbitrary $m \to n$ mappings such as machine translation or abstractive summarization where input length $m$ and output length $n$ differ. Pairing a bidirectional encoder with a context-primed autoregressive decoder (as in **T5**) unifies diverse NLP tasks (translation, grammatical acceptability, semantic similarity, summarization) inside a single text-to-text model.

## Key Concepts

- **Core RAG Retrieval Metrics:**
  1. **Hit Rate / Recall@K:**
     - Single-target Hit Rate across $Q$ queries:

       $$\text{Recall@K (Hit Rate)} = \frac{\text{Hits}}{\text{Total Queries}}$$

       Counts $1$ (Hit) if the document containing the target answer appears anywhere in the Top-K results (commonly $K = 5$ or $10$), and $0$ (Miss) otherwise.
     - **General Multi-Document Recall@K:** Fraction of all relevant documents for a query that appear in the top $k$ retrieved items.
     - **Limitation:** Insensitive to rank position within the Top-K. A relevant document ranked 1st and one buried at rank 10 receive the exact same score under Recall@10.
  2. **Precision@K and MAP (Mean Average Precision):**
     - **Precision@K ($P@k $):** Fraction of the top-k retrieved documents that are relevant.
     - **Average Precision (AP):** For a single query, averages $P@k$ across every rank position $k$ where a relevant document is retrieved (divided by the total number of relevant documents for that query).
     - **MAP:** Mean of AP across all queries, summarizing precision across ranks when multiple relevant documents exist.
  3. **MRR (Mean Reciprocal Rank):**
     - Formula across $Q$ queries:

       $$\text{MRR} = \frac{1}{Q} \sum_{i=1}^{Q} \frac{1}{\text{rank}_i}$$

       where $\text{rank}_i$ is the 1-based rank position of the **first** relevant document for query $i$.
     - **Strength and Scope:** Strongly rewards placing the first relevant passage at the very top of the ranking (scores decay as $1, 1/2, 1/3, 1/4, \dots$), making it well suited for RAG queries that need a single primary answer fast. However, MRR assumes binary relevance and ignores all relevant documents after the first hit.
  4. **DCG@K and NDCG (Normalized Discounted Cumulative Gain):**
     - Discounted Cumulative Gain at cutoff $k$:

       $$\text{DCG@k} = \sum_{i=1}^{k} \frac{\text{rel}_i}{\log_2(i + 1)}$$

     - Normalized DCG:

       $$\text{NDCG@k} = \frac{\text{DCG@k}}{\text{IDCG@k}}$$

     - **Three Design Pillars:**
       - **Graded Relevance ($\text{rel}_i $):** Supports multi-level relevance ratings such as Highly Relevant ($3 $), Generally Relevant ($2 $), Weakly Relevant ($1 $), and Irrelevant ($0 $), rather than binary labels only.
       - **Logarithmic Rank Discounting:** Dividing by $\log_2(i + 1)$ gives rank $1$ full credit ($\log_2(2) = 1 $) while applying a smooth logarithmic penalty at lower ranks because users and LLMs attend most strongly to top-ranked context.
       - **Ideal-Order Normalization ($\text{IDCG@k} $):** Divides $\text{DCG@k}$ by the DCG of the ideal descending relevance ordering, bounding $\text{NDCG@k} \in [0, 1]$ so scores are comparable across queries with different numbers of relevant documents.

- **Retrieval Metric Comparison:**

| Metric | Relevance Scale | Rank Sensitive | Evaluates Multiple Relevant Docs | Range |
| :--- | :--- | :--- | :--- | :--- |
| Hit Rate / Recall@K | Binary | No (within Top-K) | Yes (general Recall@K) | $[0, 1]$ |
| Precision@K | Binary | No (within Top-K) | Yes | $[0, 1]$ |
| MAP | Binary | Yes | Yes | $[0, 1]$ |
| MRR | Binary | Yes (first hit only) | No (stops at first hit) | $[0, 1]$ |
| NDCG@K | Graded (or binary) | Yes (logarithmic discount) | Yes | $[0, 1]$ |

- **Sentence Embedding and Retrieval Benchmarks:**
  - **SentEval Toolkit:** Evaluates general sentence embeddings across three task families:
    - **Classification:** SST-2 (binary sentiment), MR (movie reviews), SUBJ (subjectivity), TREC (question classification), MPQA (opinion polarity).
    - **NLI and Paraphrase:** SNLI, MultiNLI (natural language inference), MRPC, QQP (paraphrase detection).
    - **Semantic Similarity:** STS12-16, STS Benchmark, SICK-R.
  - **BEIR (Benchmark for Information Retrieval):**
    - Introduced by **Thakur et al. (2021)** from **UKP Lab** (the same research group behind Sentence-BERT).
    - Spans **18+ heterogeneous retrieval datasets** across diverse domains (biomedical, financial, scientific, fact verification, QA).
    - Evaluates **dense, sparse (such as BM25), and hybrid** retrievers in one unified framework, focusing specifically on **zero-shot retrieval generalization** without domain-specific fine-tuning.

- **Encoder-Decoder Architectures and Unified Seq2Seq:**
  - **Why Encoder-Only Fails General $m \to n$ Tasks:** An encoder-only Transformer maps $m$ input tokens to $m$ contextualized token vectors (or one pooled vector). It has no autoregressive generation loop and cannot directly produce variable-length $n$-token outputs required for machine translation or abstractive summarization.
  - **Complementary Roles in Encoder-Decoder Models:**
    - **Encoder:** Performs **bidirectional self-attention** over the full source sequence and produces contextualized key/value representations that ground generation.
    - **Decoder:** Uses **masked (causal) self-attention** over previously generated tokens plus **cross-attention** over the encoder's output to forecast the target sequence token by token.
  - **Unified Text-to-Text Formulation (T5):**
    - Rather than training separate task-specific models or classification heads for translation, grammaticality (CoLA), semantic similarity (STS-B), and summarization, **T5** reformulates every task as text-to-text generation with natural-language task prefixes (such as `"translate English to German: ..."`, `"cola sentence: ..."`, `"stsb sentence1: ... sentence2: ..."`, `"summarize: ..."`).
  - **Zero-Shot Classification via Natural-Language Labels:**
    - Similarly, NLI-trained or instruction-tuned models perform zero-shot classification by taking both the input text and arbitrary candidate labels (for example, `CINEMA, ART, MUSIC`) at inference time and scoring entailment or probability over those labels without task-specific training data.

### Common Pitfalls

- **Confusing MRR with MAP.** MRR considers only the rank of the *first* relevant document per query, ignoring all subsequent hits. MAP averages Precision@K across the ranks of *every* relevant document retrieved.
- **Forgetting the $+1$ offset in the DCG denominator.** Using $\log_2(i)$ instead of $\log_2(i + 1)$ causes division by zero at rank $i = 1$ ($\log_2(1) = 0 $). The correct denominator is $\log_2(i + 1)$, which gives $\log_2(2) = 1$ at rank $1$.
- **Assuming Recall@K distinguishes top-ranked hits from bottom-ranked hits.** If a RAG pipeline feeds only the top 3 passages to an LLM or suffers from "lost in the middle" degradation, Recall@10 alone can hide poor ranking quality; pair Recall@K with MRR or NDCG@K.
- **Conflating SentEval with BEIR.** SentEval measures general sentence transfer (classification, NLI, STS), whereas BEIR specifically benchmarks zero-shot information retrieval across dense, sparse, and hybrid systems.

### ELI5

Suppose you ask a research assistant for books to answer a question, and the assistant hands you a stack of 10 books:

- **Recall@10 (Hit Rate)** only asks: "Is the right book *anywhere* in this stack of 10?" Whether it sits on top (1st) or at the bottom (10th), Recall@10 gives the exact same score of $1$.
- **MRR** asks: "How far down the stack did I dig to find the *first* right book?" Rank 1 scores $1.0$, rank 2 scores $0.5$, rank 4 scores $0.25$. Once it finds the first right book, MRR stops checking the rest of the stack.
- **NDCG** examines the *entire* stack of 10, rates every book on a graded scale (say $0$ to $3$ stars), applies a logarithmic bonus for putting 3-star books near the top, and divides by the score of a perfectly sorted stack so the grade always falls in $[0, 1]$.

## Worked Examples

### Example 1: Precision@K and Average Precision

Suppose a query has 3 relevant documents in the corpus, and the top 5 ranked results returned by a retriever have binary relevance labels $[1, 0, 1, 1, 0]$ (relevant items appear at ranks $1, 3, 4$).

1. Compute $P@k$ at each rank where a relevant document is retrieved (plus overall $P@5$):
   - Rank $1$ ($\text{rel}_1 = 1 $): $P@1 = \dfrac{1}{1} = 1.000$
   - Rank $3$ ($\text{rel}_3 = 1 $): $P@3 = \dfrac{2}{3} \approx 0.667$
   - Rank $4$ ($\text{rel}_4 = 1 $): $P@4 = \dfrac{3}{4} = 0.750$
   - Overall top-5 precision: $P@5 = \dfrac{3}{5} = 0.600$
2. Compute Average Precision (AP) across the 3 relevant documents:

   $$\text{AP} = \frac{P@1 + P@3 + P@4}{3} = \frac{1 + \frac{2}{3} + \frac{3}{4}}{3} = \frac{29}{36} \approx 0.806$$

### Example 2: Mean Reciprocal Rank (MRR) for Three Queries

Suppose $Q = 3$ queries have their first relevant document at ranks $1$, $2$, and $4$, respectively.

1. Reciprocal ranks:
   - Query 1 ($\text{rank}_1 = 1 $): $\dfrac{1}{1} = 1.00$
   - Query 2 ($\text{rank}_2 = 2 $): $\dfrac{1}{2} = 0.50$
   - Query 3 ($\text{rank}_3 = 4 $): $\dfrac{1}{4} = 0.25$
2. Compute MRR:

   $$\text{MRR} = \frac{1}{3} \left(1 + \frac{1}{2} + \frac{1}{4}\right) = \frac{1}{3} \times \frac{7}{4} = \frac{7}{12} \approx 0.583$$

### Example 3: DCG@5 and NDCG@5 Calculation

Suppose a query has 3 binary-relevant documents ($\text{rel} = 1 $) placed at ranks $1, 2,$ and $5$, giving the relevance vector $[1, 1, 0, 0, 1]$.

1. Discounted gain at each relevant rank $i$ using $\dfrac{\text{rel}_i}{\log_2(i + 1)}$:
   - Rank $i = 1$: $\dfrac{1}{\log_2(2)} = \dfrac{1}{1} = 1.000$
   - Rank $i = 2$: $\dfrac{1}{\log_2(3)} \approx \dfrac{1}{1.585} \approx 0.631$
   - Rank $i = 5$: $\dfrac{1}{\log_2(6)} \approx \dfrac{1}{2.585} \approx 0.387$
2. Sum to obtain $\text{DCG@5}$:

   $$\text{DCG@5} = 1.000 + 0.631 + 0.387 = 2.018$$

3. Compute Ideal DCG ($\text{IDCG@5} $) by placing all 3 relevant documents at ranks $1, 2, 3$ ($[1, 1, 1, 0, 0] $):

   $$\text{IDCG@5} = \frac{1}{\log_2(2)} + \frac{1}{\log_2(3)} + \frac{1}{\log_2(4)} = 1.000 + 0.631 + 0.500 = 2.131$$

4. Normalize to obtain $\text{NDCG@5}$:

   $$\text{NDCG@5} = \frac{2.018}{2.131} \approx 0.947$$

## Practice Questions

**Q1.** What is the main limitation of Hit Rate / Recall@K when evaluating a RAG retriever, and how does MRR address that limitation?

> **Answer:** Hit Rate / Recall@K only checks whether a relevant document appears anywhere inside the Top-K results, giving a hit at rank 1 the exact same score as a hit buried at rank $K$ (for example, rank 10 in Recall@10). MRR addresses this rank insensitivity via $\frac{1}{Q}\sum_{i=1}^Q \frac{1}{\text{rank}_i}$, where $\text{rank}_i$ is the position of the first relevant document, rewarding top-ranked hits and decaying reciprocally for lower ranks.

**Q2.** In what two ways does NDCG improve upon MRR for evaluating ranked retrieval lists?

> **Answer:** First, MRR evaluates only the rank of the single *first* relevant result and ignores all additional relevant passages, whereas NDCG evaluates all top-k positions with logarithmic rank discounting ($\frac{\text{rel}_i}{\log_2(i+1)} $). Second, MRR assumes binary relevance, whereas NDCG supports graded relevance levels (such as $3$ for highly relevant down to $0$ for irrelevant) and normalizes by $\text{IDCG@k}$ so scores always lie in $[0, 1]$.

**Q3.** What is the BEIR benchmark (Thakur et al., 2021), who developed it, and what specific retrieval setting is it designed to test?

> **Answer:** BEIR (Benchmark for Information Retrieval) is a heterogeneous retrieval suite of 18+ datasets developed by UKP Lab (the same team behind Sentence-BERT). It evaluates dense, sparse, and hybrid retrieval models under one unified framework, focusing specifically on **zero-shot retrieval generalization** across diverse domains without domain-specific fine-tuning.

**Q4.** Why is an encoder-only Transformer insufficient for general $m \to n$ sequence-to-sequence tasks such as translation, and how do the encoder and decoder divide the work in an Encoder-Decoder architecture?

> **Answer:** An encoder-only model outputs one vector per input token (length $m$) or a single pooled vector, so it cannot natively generate variable-length $n$-token output sequences when $m \ne n$. In an Encoder-Decoder model, the encoder runs bidirectional self-attention over the full source input to produce contextualized representations, and the decoder uses causal self-attention plus cross-attention over the encoder output to autoregressively generate the target sequence of arbitrary length $n$.

**Q5.** How does T5 unify heterogeneous NLP tasks that previously required separate task-specific models or output heads?

> **Answer:** T5 reformulates every NLP task (including machine translation, CoLA grammatical acceptability, STS-B semantic similarity regression, and summarization) into a single text-to-text Encoder-Decoder framework by prepending a natural-language task prefix to each input (such as `"translate English to German: ..."`, `"cola sentence: ..."`, `"stsb sentence1: ... sentence2: ..."`, or `"summarize: ..."`) and generating every target, including class labels and numeric scores like `"3.8"`, as text tokens.

---

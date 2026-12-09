# Tokenization, Subword Algorithms, and Static vs. Dynamic Word Embeddings

> **Final exam weight:** Module 2, Encoder-Only Models, Tokenization, Sentence Embeddings and RAG: **15% of the exam** (post-midterm), the instructor's figure. Topic: Tokenization and embeddings, about **5.0% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M2 | phase=post | topic="Tokenization and embeddings" | weight=15.0% -->

## Overview

Before a neural network can process raw text, a two-stage pipeline converts characters into dense vectors: **tokenization** segments text into discrete units mapped to integer IDs, and **embedding** maps those IDs to numerical vectors.

This note covers:

- Trade-offs among **word-based**, **character-based**, and **subword-based** tokenization.
- The four dominant subword tokenization approaches: **Byte-Pair Encoding (BPE)**, **WordPiece**, **Unigram**, and **SentencePiece**.
- How subword tokenizers solve the **Out-of-Vocabulary (OOV)** problem and replace manual stemming/lemmatization.
- **Word2Vec (CBOW and Skip-Gram)** and the shift from **Static Word Embeddings** (Word2Vec, GloVe) to **Dynamic Contextual Embeddings** (BERT, GPT).
- Why vanilla BERT performs poorly on large-scale standalone sentence similarity, motivating Sentence-BERT (SBERT).

## Key Concepts

### 1. Word vs. Character vs. Subword Tokenization

| Unit | Mechanism | Key Trade-offs |
| :--- | :--- | :--- |
| **Word-based** | Split on whitespace and punctuation (`"Don't"` or `"let's"` need dedicated entries) | **OOV collapse**: Unseen words or morphological variants collapse to `<UNK>`. **Vocabulary explosion**: Storing every inflection (`run`, `runs`, `running`, `ran`) creates a massive embedding table. |
| **Character-based** | Treat every individual character (`"a"`, `"b"`) as a token | **Weak per-token semantics**: Single characters carry minimal meaning on their own. **High compute cost**: Sequences become 5x to 10x longer, sharply inflating $O(n^2)$ self-attention cost. |
| **Subword-based** | Keep frequent words intact; split rare or inflected words into recurring roots and affixes (`"playing" -> ["play", "##ing"]`) | **Balanced trade-off**: Preserves morphological meaning per token within a compact vocabulary (30K to 50K tokens) while virtually eliminating `<UNK>`. |

Modern subword tokenizers learn recurring subword units statistically from a corpus rather than relying on hand-written prefix/suffix rules, which do not scale across languages or evolving domains.

### 2. Three-Step Tokenization Pipeline and Subword Algorithms

A standard fast tokenizer executes three stages:

1. **Preprocessing (Normalization and Pre-tokenization)**:
   - **Normalization**: Lowercasing (for uncased models), Unicode normalization, accent stripping.
   - **Pre-tokenization**: Coarse splitting on whitespace and punctuation (e.g., `"Don't panic!" -> ["Don", "'", "t", "panic", "!"]`).
2. **Subword Segmentation Algorithm**:
   - **Byte-Pair Encoding (BPE)** (*GPT, GPT-2, RoBERTa, Llama*): **Bottom-up** algorithm that starts from characters or bytes and iteratively merges the **most frequent** adjacent pair in the corpus (e.g., `"unhappiness" -> ["un", "happy", "ness"]`).
   - **WordPiece** (*BERT, DistilBERT*): **Bottom-up** algorithm like BPE, but merges the pair $(x, y)$ that **maximizes training-corpus likelihood** under a unigram score $\frac{\text{count}(x, y)}{\text{count}(x)\,\text{count}(y)}$ rather than raw pair frequency. Non-initial continuation subwords carry a **`##`** prefix (e.g., `"playing" -> ["play", "##ing"]`).
   - **Unigram Language Model** (*T5, ALBERT, XLNet*): **Top-down** algorithm that starts with a large candidate vocabulary and iteratively **prunes low-probability subwords** that least reduce corpus likelihood until reaching the target vocabulary size.
   - **SentencePiece** (*Llama, T5, ALBERT, mBART*): Language-independent end-to-end tokenizer and detokenizer implementing BPE or Unigram **directly on raw text without whitespace pre-splitting**, encoding whitespace as a special space meta-symbol (`_`). This handles languages without space delimiters (such as Chinese, Japanese, and Thai) cleanly.
3. **Vocabulary ID Mapping**:
   - Maps each subword string to its integer vocabulary ID:

```python
tokens = tokenizer.tokenize(text)  # ['Token', 'ization', ...]
ids = tokenizer.encode(text)       # [15496, 1121, ...]
```

### 3. OOV Handling and NLP Pipeline Evolution

- **Classical Pipeline 1**: `Word Tokenization -> Stemming/Lemmatization -> TF-IDF`
- **Classical Pipeline 2**: `Word Tokenization -> Stemming/Lemmatization -> Word2Vec`
- **Modern Transformer Pipeline**: `Subword Tokenization (BPE / WordPiece) -> Transformer Model (BERT, GPT)`

Because subword tokenizers decompose rare or unseen inflections into known morphemes (such as `"Tokenization" -> ["Token", "ization"]`), modern Transformer pipelines handle morphology and OOV words directly without separate stemming or lemmatization stages.

### 4. Word2Vec (2013): CBOW vs. Skip-Gram

Word2Vec uses a shallow **two-layer neural network** to learn distributed word vectors where semantically related words occupy nearby points in vector space:

- **CBOW (Continuous Bag-of-Words)**: Predicts a **target center word** from its surrounding **context words**.
- **Skip-Gram**: Predicts the **surrounding context words** from a **single center word**.

Vector-space embeddings support multiple downstream applications:

- **Search and ranking**: Retrieve items with small distance (high cosine similarity) to a query.
- **Clustering and recommendations**: Group or recommend semantically nearby items.
- **Anomaly detection**: Flag outliers that exhibit large vector distance (low relatedness) from normal items.
- **Diversity measurement and classification**: Quantify spread across embeddings or train classifiers on vector features.

### 5. Static vs. Dynamic (Contextual) Word Embeddings

| Property | Static Embeddings (**Word2Vec, GloVe**) | Dynamic Embeddings (**BERT, GPT**) |
| :--- | :--- | :--- |
| **Vector per word** | One fixed lookup vector (`Embedding(vocab_size, dim)`) independent of context | Context-dependent vector refined across Transformer self-attention layers |
| **Polysemy handling** | Cannot disambiguate senses (`"bank"` in `"river bank"` and `"finance bank"` share one vector) | Resolves polysemy via context (`"Apple"` in `"apple pie"` vs. `"Apple stock"` produces distinct vectors) |
| **OOV handling** | Maps unseen words (`"tweeting"`) to `<UNK>` | Decomposes rare words into known subwords before embedding |
| **Word order and syntax** | Ignores syntax and word order once trained | Encodes word order explicitly via positional embeddings and self-attention |

### 6. Why Vanilla BERT Struggles at Standalone Sentence Similarity

Two bottlenecks prevent off-the-shelf vanilla BERT from working well for large-scale semantic search or clustering:

1. **Poor uncalibrated sentence vectors**: Extracting vanilla BERT's `[CLS]` vector or applying mean/max pooling over token vectors without similarity fine-tuning produces weak sentence representations (often below static GloVe averages on STS benchmarks).
2. **$O(n^2)$ cross-encoder cost**: Comparing sentences pairwise via `[CLS] Sent A [SEP] Sent B [SEP]` recomputes cross-attention across all tokens in both sentences from scratch for every pair. Comparing $n = 10{,}000$ sentences pairwise takes $\frac{n(n-1)}{2} \approx 50\text{M}$ forward passes, motivating Siamese bi-encoders like Sentence-BERT (SBERT).

### Common Pitfalls

- **Reversing CBOW and Skip-Gram**: CBOW goes from context words to center word; Skip-Gram goes from center word to surrounding context words.
- **Confusing BPE and Unigram directions**: BPE and WordPiece build vocabularies **bottom-up** by merging pairs; Unigram builds its vocabulary **top-down** by pruning a large initial set.
- **Treating SentencePiece as a third algorithm alongside BPE and Unigram**: SentencePiece is a language-agnostic tokenization framework that implements BPE or Unigram directly on raw unsplit text.
- **Conflating `tokenize()` and `encode()`**: `tokenizer.tokenize(text)` returns subword strings; `tokenizer.encode(text)` maps those subwords to integer vocabulary IDs (and typically adds model-specific special tokens).
- **Assuming static BERT input embeddings are already contextual**: A Transformer's Layer 0 lookup table is still static per subword ID; contextualization emerges only after multi-layer self-attention mixes information across positions.

### ELI5

- **Word tokenization** is a set of glued-together toys: if you need a brand-new shape, you are stuck (`<UNK>`).
- **Character tokenization** is grains of sand: you can build anything, but every sentence becomes painfully long.
- **Subword tokenization** is reusable building blocks (`"un"`, `"happy"`, `"ness"`): frequent words stay whole, and unfamiliar words snap together from known pieces.
- **Static embeddings** assign each word a single fixed flashcard, so `"bat"` looks identical in a cave and on a baseball field. **Dynamic embeddings** read the surrounding sentence with self-attention and adjust `"bat"` to fit the scene.

## Worked Examples

### Example 1: Comparing Tokenization Outputs on an Unseen Word

Consider `"Don't unhappiness playing"` where `"unhappiness"` did not appear as a whole word in training:

1. **Word tokenizer**: `["Don't", "<UNK>", "playing"]` (meaning of `"unhappiness"` is lost).
2. **Pre-tokenization (whitespace + punctuation)**: `["Don", "'", "t", "unhappiness", "playing"]`.
3. **BPE (GPT-style)**: Splits into frequent merged subwords without `##` markers: `["Don", "'", "t", "un", "happy", "ness", "play", "ing"]`.
4. **WordPiece (BERT-style uncased)**: Lowercases and marks continuation pieces with `##`: `["don", "'", "t", "un", "##hap", "##pi", "##ness", "play", "##ing"]`.

### Example 2: Pairwise Vanilla BERT Scaling for 10,000 Sentences

Finding the most similar sentence pair among $n = 10{,}000$ sentences using vanilla BERT as a cross-encoder (`[CLS] s_i [SEP] s_j [SEP]`):

$$\binom{n}{2} = \frac{n(n - 1)}{2} = \frac{10{,}000 \times 9{,}999}{2} = 49{,}995{,}000 \approx 50\text{ million forward passes}$$

Because cross-attention between $s_i$ and $s_j$ couples all tokens of both sentences inside every layer, standalone sentence vectors cannot be cached in advance.

## Practice Questions

**Q1.** Compare word-based, character-based, and subword-based tokenization across vocabulary size, sequence length, and Out-of-Vocabulary (OOV) handling.
> **Answer:**
> - **Word-based**: Very large vocabulary, short sequences, fails on unseen words by collapsing them to `<UNK>`.
> - **Character-based**: Tiny vocabulary, avoids `<UNK>`, but loses word-level semantics per token and creates 5x to 10x longer sequences that increase compute sharply.
> - **Subword-based (BPE, WordPiece, Unigram)**: Moderate fixed vocabulary (30K to 50K), keeps frequent words intact while splitting rare words into reusable morphemes, eliminating most `<UNK>` errors without explicit stemming.

**Q2.** Contrast BPE, WordPiece, Unigram, and SentencePiece, including example models for each.
> **Answer:**
> - **BPE (GPT, GPT-2, RoBERTa)**: Bottom-up algorithm iteratively merging the most frequent adjacent pair.
> - **WordPiece (BERT, DistilBERT)**: Bottom-up algorithm merging the pair that maximizes corpus likelihood $\frac{\text{count}(x, y)}{\text{count}(x)\,\text{count}(y)}$, marking continuation pieces with `##`.
> - **Unigram (T5, ALBERT, XLNet)**: Top-down algorithm starting from a large candidate vocabulary and pruning low-probability subwords.
> - **SentencePiece (Llama, T5, mBART)**: Language-independent tokenizer/detokenizer running BPE or Unigram directly on raw text without whitespace pre-splitting, ideal for multilingual corpora and spaceless scripts.

**Q3.** Distinguish Word2Vec's CBOW and Skip-Gram architectures and state three limitations of static word embeddings.
> **Answer:** **CBOW** predicts a target center word from surrounding context words, whereas **Skip-Gram** predicts surrounding context words from a single center word. Three limitations of static embeddings (Word2Vec, GloVe) are: (1) a single fixed vector per word regardless of context, (2) inability to resolve polysemy (e.g., `"bank"` in river vs. finance), and (3) ignoring word order/syntax while collapsing OOV words to `<UNK>`.

**Q4.** How do Transformer models turn initial subword lookups into dynamic contextual embeddings?
> **Answer:** Rare words are first segmented into known subwords (BPE/WordPiece), and each subword retrieves an initial vector from the token embedding table. Positional (and segment) embeddings are summed with these vectors, and stacked multi-head self-attention layers dynamically refine each token's representation by aggregating information from surrounding words, giving `"Apple"` distinct vectors in `"apple pie"` versus `"Apple stock"`.

**Q5.** State the two core reasons vanilla BERT is poorly suited for large-scale sentence similarity and semantic search out of the box.
> **Answer:**
> 1. **Weak standalone sentence vectors**: Without Siamese similarity fine-tuning, vanilla BERT's `[CLS]` vector or mean/max-pooled token vectors perform poorly under cosine similarity.
> 2. **$O(n^2)$ cross-encoder inference cost**: Feeding pairs `[CLS] Sent A [SEP] Sent B [SEP]` recomputes cross-attention from scratch for every pair, requiring $\frac{10{,}000 \times 9{,}999}{2} \approx 50\text{M}$ forward passes for 10,000 sentences.

---

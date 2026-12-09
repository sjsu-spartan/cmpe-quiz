# BERT Architecture, Pretraining (MLM and NSP), and RoBERTa

> **Final exam weight:** Module 2, Encoder-Only Models, Tokenization, Sentence Embeddings and RAG: **15% of the exam** (post-midterm), the instructor's figure. Topic: BERT and RoBERTa, about **5.0% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M2 | phase=post | topic="BERT and RoBERTa" | weight=15.0% -->

## Overview

**BERT (Bidirectional Encoder Representations from Transformers)** (Devlin et al., 2018) adapts the Transformer Encoder for deep bidirectional language representation learning. Unlike unidirectional left-to-right language models, BERT conditions every token representation on both left and right context across all layers.

This note covers:

- The encoder-only Transformer architecture and parameter configurations of `BERT-base` and `BERT-large`.
- BERT's three-part summed input embedding representation (`token`, `segment`, and learned `position` embeddings).
- BERT's two self-supervised pretraining objectives: **Masked Language Modeling (MLM)** and **Next Sentence Prediction (NSP)**.
- Key refinements introduced by **RoBERTa** (Liu et al., 2019) and major BERT derivatives.

## Key Concepts

### 1. Encoder-Only Bidirectional Architecture

BERT stacks **Transformer Encoder** blocks only, with no decoder and no causal attention mask. Every token attends to all tokens on both its left and its right at every layer.

Model configurations:

| Model | Layers ($L $) | Hidden Size ($H $) | Attention Heads ($A $) | Per-Head Dim ($d_k $) | FFN Inner Size ($4H $) | Total Parameters |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **BERT-base** | 12 | 768 | 12 | 64 | 3072 | **110M** |
| **BERT-large** | 24 | 1024 | 16 | 64 | 4096 | **340M** |

Pretraining corpus and schedule (original BERT):

- **BooksCorpus** (800M words) plus **English Wikipedia** (2,500M words, extracting running text while excluding lists, tables, and headers) for **3.3 billion words** total.
- Document-level contiguous text (rather than shuffled individual sentences) is required to form long context sequences and sample genuine consecutive sentence pairs.
- Pretrained for 1M steps with a batch size of 256 sequences (up to 512 tokens per sequence, roughly 40 epochs over the corpus).

### 2. Input Representation (Sum of Three Embeddings)

To support both single sentences and sentence pairs `(Sentence A, Sentence B)` within one unified token sequence, BERT inserts special tokens and sums **three** embeddings of dimension $H$ (`768` in `BERT-base`) at every position $i$:

$$\mathbf{E}_{\text{input}}[i] = \mathbf{E}_{\text{token}}[i] + \mathbf{E}_{\text{segment}}[i] + \mathbf{E}_{\text{position}}[i]$$

The three components are:

1. **Token Embeddings (`word_embeddings`)**: WordPiece subword vocabulary of roughly 30,000 tokens (`vocab_size = 30522` in `bert-base-uncased`).
   - Every sequence starts with **`[CLS]`** (special classification token at index `0`).
   - Sentences in a pair are separated by **`[SEP]`**, and every sequence terminates with **`[SEP]`**.
2. **Segment Embeddings (`token_type_embeddings`)**: A learned binary embedding distinguishing two input segments ($E_A$ with ID `0` for all tokens in Sentence A, including `[CLS]` and the first `[SEP]`; $E_B$ with ID `1` for all tokens in Sentence B, including the final `[SEP]`).
3. **Position Embeddings (`position_embeddings`)**: **Learned** absolute positional embeddings supporting sequence lengths up to `max_position_embeddings = 512` (unlike the fixed sinusoidal encodings in the original Vaswani et al. Transformer).

In `BertEmbeddings`, the element-wise sum passes through `LayerNorm(768, eps=1e-12)` followed by `Dropout(p=0.1)`.

### 3. Pretraining Task 1: Masked Language Modeling (MLM)

Standard left-to-right or right-to-left language models cannot simply be stacked bidirectionally without masking: in a multi-layer bidirectional encoder, each token attends to its neighbors in Layer 1 and indirectly "sees itself" in Layer 2 and beyond, collapsing standard next-token prediction into trivial identity copying.

BERT resolves this with a **Cloze-style Masked Language Modeling (MLM)** objective:

- **Selection rate**: Randomly choose **15%** of WordPiece token positions in each sequence as prediction targets.
- **80/10/10 corruption rule** (to reduce the pretraining-to-fine-tuning mismatch, since `[MASK]` never appears during downstream fine-tuning):
  - **80% of selected tokens** (12% of all tokens): Replace with `[MASK]` (e.g., `my dog is hairy` becomes `my dog is [MASK]`).
  - **10% of selected tokens** (1.5% of all tokens): Replace with a random vocabulary token (e.g., `my dog is apple`).
  - **10% of selected tokens** (1.5% of all tokens): Leave the token unchanged (e.g., `my dog is hairy`).
- **Effect of the 10/10 split**: Because the encoder cannot tell which unmasked tokens will be evaluated or were corrupted, it is forced to maintain accurate contextual representations at every position, not just at `[MASK]` positions.
- **Loss computation**: Only the final hidden vectors $\mathbf{T}_i \in \mathbb{R}^H$ at the 15% selected positions are projected over the vocabulary via a Linear + Softmax head and trained with Cross-Entropy Loss. The remaining 85% of positions are excluded from the loss (`ignore_index = -100`).

### 4. Pretraining Task 2: Next Sentence Prediction (NSP)

Downstream tasks such as **Question Answering (QA)** and **Natural Language Inference (NLI)** depend on reasoning about the relationship between two sentences, which token-level MLM does not directly optimize.

- **Pair construction**: For each pretraining example `(Sentence A, Sentence B)`:
  - **50% of the time**: Sentence B is the true next sentence following Sentence A in the document (labeled **`IsNext`**).
  - **50% of the time**: Sentence B is a random sentence sampled from the corpus (labeled **`NotNext`**).
- **NSP head**: The final hidden state $\mathbf{C} \in \mathbb{R}^H$ of the **`[CLS]`** token passes through the pooler (`Linear(H, H) + tanh`) and a binary classification layer (`Linear(H, 2)`) trained with Cross-Entropy Loss.
- **Joint pretraining objective**: Both heads optimize simultaneously over the shared encoder:

$$\mathcal{L}_{\text{BERT}} = \mathcal{L}_{\text{MLM}} + \mathcal{L}_{\text{NSP}}$$

### 5. RoBERTa and Major BERT Derivatives

**RoBERTa** (Liu et al., 2019) showed that the original BERT model was significantly undertrained and improved downstream accuracy without changing the core encoder block:

- **Removes NSP**: Training on full-length contiguous document sequences without NSP matched or outperformed training with NSP.
- **Dynamic masking**: Generates a fresh random 15% masking pattern every time a sequence is fed to the model, rather than static masking fixed once during offline preprocessing.
- **Larger scale and longer training**: Trains for more steps with much larger mini-batches (up to 8K sequences) and roughly **10x more text** (~160 GB: BooksCorpus, English Wikipedia, **CC-News**, **OpenWebText**, and **Stories**).
- **Vocabulary**: Uses a 50K byte-level BPE vocabulary (~125M parameters for `RoBERTa-base`, ~355M for `RoBERTa-large`).

Other notable BERT derivatives:

- **ALBERT and DistilBERT**: Compact architectures using factorized embedding parameterization and cross-layer parameter sharing (ALBERT) or knowledge distillation (DistilBERT) for lower memory and faster inference.
- **XLNet**: Replaces `[MASK]`-based MLM with **Permutation Language Modeling** (autoregressive factorization over random token permutations) to eliminate pretraining-to-fine-tuning token mismatch.
- **SpanBERT**: Masks contiguous spans of tokens rather than isolated random tokens, improving span-boundary tasks like extractive QA and coreference resolution.
- **BioBERT, ClinicalBERT, and SciBERT**: Continual domain-specific pretraining on biomedical, clinical, and scientific literature.
- **mBERT, XLM, and XLM-R**: Multilingual pretraining across 100+ languages for cross-lingual transfer.

### 6. Standard Downstream Evaluation Benchmarks

- **GLUE (General Language Understanding Evaluation)**: A suite of 9 sentence-level and sentence-pair NLU tasks, including sentiment analysis, paraphrase detection, and textual entailment (NLI).
- **SQuAD v1.1 and v2.0 (Stanford Question Answering Dataset)**: Extractive reading comprehension benchmarks requiring prediction of start and end answer spans within a Wikipedia passage.
- **RACE (ReAding Comprehension from Examinations)**: Multiple-choice reading comprehension benchmark collected from middle- and high-school English exams in China.

### Common Pitfalls

- **Confusing summation with concatenation in input embeddings**: `BERT-base` sums token, segment, and position embeddings element-wise to preserve hidden dimension `768`. It does not concatenate them into a `2304`-dimensional vector.
- **Computing MLM loss over all tokens**: MLM Cross-Entropy Loss applies strictly to the 15% selected target positions (including the 10% random and 10% unchanged subsets of that 15%), not to the other 85% of tokens.
- **Confusing the 80% conditional rate with the 12% overall rate**: 80% is the replacement rate *given* that a token was selected in the 15% MLM subset. Across the whole sequence, only $0.15 \times 0.80 = 12\%$ of tokens become `[MASK]`.
- **Using `[SEP]` instead of `[CLS]` for NSP or sequence classification**: `[SEP]` marks segment boundaries; `[CLS]` at index `0` feeds the pooler and NSP classification head.
- **Assuming RoBERTa adds a stronger sentence-order loss**: RoBERTa drops NSP completely (it is ALBERT that introduces Sentence Order Prediction, SOP).

### ELI5

Think of **MLM** as a fill-in-the-blank worksheet where 15% of the words are chosen as quiz targets, and the reader uses words both before and after each blank to infer the missing word. Of the chosen targets, 80% become a blank (`[MASK]`), 10% are swapped with a decoy word, and 10% are left unchanged but still graded, so the reader cannot assume that only blanks matter. **NSP** is a header checkbox (`[CLS]`) asking: "Did sentence B actually follow sentence A in the book, or was it pasted from a random page?"

## Worked Examples

### Example 1: Counting Parameters in `BertEmbeddings` (`bert-base-uncased`)

For `bert-base-uncased` with `vocab_size = 30522`, `max_position_embeddings = 512`, `type_vocab_size = 2`, and `hidden_size = 768`:

- `word_embeddings`: `nn.Embedding(30522, 768)` gives $30{,}522 \times 768 = 23{,}440{,}896$ parameters.
- `position_embeddings`: `nn.Embedding(512, 768)` gives $512 \times 768 = 393{,}216$ parameters.
- `token_type_embeddings`: `nn.Embedding(2, 768)` gives $2 \times 768 = 1{,}536$ parameters.
- `LayerNorm`: scale $\gamma \in \mathbb{R}^{768}$ and shift $\beta \in \mathbb{R}^{768}$ give $2 \times 768 = 1{,}536$ parameters.

Summing all four components:

$$23{,}440{,}896 + 393{,}216 + 1{,}536 + 1{,}536 = 23{,}837{,}184$$

The embedding layer alone accounts for roughly **23.8M** of `BERT-base`'s 110M parameters (about 21.7%).

### Example 2: Tracing MLM Target Selection on a 20-Token Sequence

Consider a sequence containing 20 content tokens (excluding `[CLS]` and `[SEP]`):

1. **Select 15% as MLM targets**: $20 \times 0.15 = 3$ positions keep their original ground-truth token IDs in `labels`. The other 17 content positions (plus `[CLS]` and `[SEP]`) are assigned `label = -100` so `CrossEntropyLoss` ignores them.
2. **Apply the 80/10/10 rule independently to each of the 3 targets**:
   - With probability $0.80$, replace the input token ID with `[MASK]` (`103` in `bert-base-uncased`).
   - With probability $0.10$, replace the input token ID with a uniform random token ID from the vocabulary.
   - With probability $0.10$, keep the input token ID unchanged.
3. **Compute loss**: All 3 selected positions contribute to the Cross-Entropy Loss against their original uncorrupted token IDs.

## Practice Questions

**Q1.** What are the three embeddings summed to form BERT's input representation, and what are their shapes for a batch of $B$ sequences of length $n$ in `BERT-base`?
> **Answer:** BERT sums (1) **Token Embeddings** (from the 30,522-entry WordPiece table), (2) **Segment Embeddings** (`token_type_embeddings`, distinguishing Sentence A `0` from Sentence B `1`), and (3) **Learned Position Embeddings** (for positions `0` through `511`). Each lookup produces a tensor of shape `(B, n, 768)`, and their element-wise sum (followed by `LayerNorm` and `Dropout`) retains shape `(B, n, 768)`.

**Q2.** Explain the 15% / 80-10-10 rule in Masked Language Modeling (MLM) and why BERT does not replace 100% of selected tokens with `[MASK]`.
> **Answer:** MLM selects 15% of tokens per sequence for prediction. Within that 15%, 80% are replaced with `[MASK]`, 10% are replaced with a random token, and 10% are kept unchanged. Replacing all 15% with `[MASK]` creates a pretraining-to-fine-tuning mismatch because `[MASK]` never appears during downstream fine-tuning, and it reduces the encoder's incentive to maintain informative contextual representations at unmasked positions.

**Q3.** How is the Next Sentence Prediction (NSP) task constructed during BERT pretraining, which token's representation feeds the NSP head, and what downstream need motivated it?
> **Answer:** For each sentence pair `(Sentence A, Sentence B)`, 50% of examples use the actual following sentence (`IsNext`) and 50% use a random sentence sampled from the corpus (`NotNext`). The final hidden state $\mathbf{C} \in \mathbb{R}^H$ of the **`[CLS]`** token passes through the pooler and a binary classifier to predict `IsNext` versus `NotNext`. NSP was introduced to encourage sentence-pair relational representations needed by downstream tasks such as Question Answering (QA) and Natural Language Inference (NLI).

**Q4.** Contrast `BERT-base` and `BERT-large` in terms of encoder layers ($L $), hidden size ($H $), attention heads ($A $), per-head dimension ($d_k $), and total parameter count.
> **Answer:** `BERT-base` has $L = 12$ layers, $H = 768$ hidden size, $A = 12$ heads ($d_k = 768 / 12 = 64 $), and **110M** parameters. `BERT-large` has $L = 24$ layers, $H = 1024$ hidden size, $A = 16$ heads ($d_k = 1024 / 16 = 64 $), and **340M** parameters.

**Q5.** What changes did RoBERTa introduce to BERT's pretraining recipe and corpus?
> **Answer:** RoBERTa kept the core Transformer Encoder block unchanged (using a 50K byte-level BPE vocabulary for ~125M base and ~355M large parameters) while modifying pretraining in four ways: (1) removing the Next Sentence Prediction (NSP) objective, (2) replacing static preprocessing masks with dynamic masking, (3) training longer with larger mini-batches over full-length contiguous sequences, and (4) scaling the training corpus roughly 10x to ~160 GB by adding CC-News, OpenWebText, and Stories to BooksCorpus and English Wikipedia.

---

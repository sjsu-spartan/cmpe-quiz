# BERT Fine-Tuning (Token/Sequence Classification) and Extractive Question Answering

> **Final exam weight:** Module 2, Encoder-Only Models, Tokenization, Sentence Embeddings and RAG: **15% of the exam** (post-midterm), the instructor's figure. Topic: BERT and RoBERTa, about **5.0% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M2 | phase=post | topic="BERT and RoBERTa" | weight=15.0% -->

## Overview

A single pretrained BERT encoder adapts to diverse downstream NLP tasks by attaching a lightweight task-specific output head and fine-tuning all weights end-to-end on labeled data. This note covers the three primary fine-tuning paradigms:

- **Token-Level Classification** (such as Named Entity Recognition and Part-of-Speech tagging) via `BertForTokenClassification`.
- **Sequence-Level Classification** (such as Sentiment Analysis and 3-class Natural Language Inference) via `BertForSequenceClassification`.
- **Extractive Question Answering (Reading Comprehension)** on SQuAD v1.1 and v2.0 via `BertForQuestionAnswering`, including Exact Match (EM), token-level F1, and overlapping chunking (`truncation="only_second"` and `stride`) for long passages.

## Key Concepts

### 1. Pretraining vs. Fine-Tuning and `BertModel` Outputs

- **Pretraining (once, compute-intensive)**: Train the 12-layer (`BERT-base`, 110M) or 24-layer (`BERT-large`, 340M) Encoder on unlabeled corpora via self-supervised MLM + NSP.
- **Fine-Tuning (fast, task-specific)**: Initialize from the pretrained checkpoint, attach a small linear head (`nn.Linear`), and update **all parameters end-to-end** on labeled downstream data for a few epochs (typically 2 to 4 epochs with a small learning rate such as $2 \times 10^{-5}$ to $5 \times 10^{-5}$).
- **Two primary outputs of `BertModel`**:
  - `last_hidden_state` (`outputs[0]`): Shape `(batch_size, seq_len, 768)`, holding contextualized vectors for every token position (including `[CLS]` at index `0` and `[SEP]` at index `-1`).
  - `pooler_output` (`outputs[1]`): Shape `(batch_size, 768)`, computed by `BertPooler` by slicing `hidden_states[:, 0]` (`[CLS]`), applying `nn.Linear(768, 768)`, and passing through `nn.Tanh()`.
- **Internal `BertEncoder` and `BertLayer` structure**: `BertEncoder` stores all 12 `BertLayer` blocks in an `nn.ModuleList` and runs them sequentially. Each `BertLayer` contains `self.attention` (multi-head self-attention plus projection, residual, and `LayerNorm`), `self.intermediate` (`768 -> 3072` with GELU), and `self.output` (`3072 -> 768` with dropout, residual, and `LayerNorm`).

### 2. Token-Level Classification (`BertForTokenClassification`)

Used for **Named Entity Recognition (NER)** (e.g., `B-PER`, `I-PER`, `B-LOC`, `O`), **Part-of-Speech (POS) tagging**, and slot filling.

- **Head architecture**: `Dropout` followed by `nn.Linear(768, num_labels)` applied independently to every token vector in `last_hidden_state` `(batch_size, seq_len, 768)`, yielding `logits` of shape `(batch_size, seq_len, num_labels)`.
- **Special-token handling (`[CLS]`, `[SEP]`, `[PAD]`)**:
  - `BertForTokenClassification` does **not** strip `[CLS]` or `[SEP]` from `logits`.
  - **Training**: Assign label **`-100`** to `[CLS]`, `[SEP]`, `[PAD]` (and optionally non-initial subword pieces) so PyTorch's `nn.CrossEntropyLoss(ignore_index=-100)` ignores them in the loss and gradients.
  - **Inference**: Slice out the boundary tokens (`logits[:, 1:-1, :]`) to align predictions with the input tokens.

### 3. Sequence-Level Classification (`BertForSequenceClassification`)

Used for single-sentence classification (**Sentiment Analysis**) and sentence-pair classification (**Natural Language Inference (NLI)**).

- **NLI label space**: 3 classes, namely **`Entailment` (0)**, **`Neutral` (1)**, and **`Contradiction` (2)**.
- **Standard NLI datasets**:
  - **SNLI**: ~570k `(Premise, Hypothesis)` pairs drawn primarily from a single genre (image captions).
  - **MNLI (Multi-Genre NLI)**: ~433k pairs spanning multiple spoken and written genres.
  - **XNLI (Cross-Lingual NLI)**: Evaluation benchmark extending MNLI across 15 languages.
- **Input formatting**:
  - Single sentence: `[CLS] Sentence A [SEP]`
  - Sentence pair: `[CLS] Premise [SEP] Hypothesis [SEP]` via `tokenizer(premise, hypothesis, return_tensors="pt")`, enabling full cross-attention between Premise and Hypothesis across all layers.
- **Head architecture**: `pooler_output` `(batch_size, 768)` $\to$ `Dropout` $\to$ `nn.Linear(768, num_labels)` $\to$ `logits` of shape `(batch_size, num_labels)`.

### 4. Extractive Question Answering (`BertForQuestionAnswering`)

In **Extractive Reading Comprehension** (SQuAD v1.1 and v2.0), the model receives a **Question $Q$** and a **Context Passage $P$**, and extracts a contiguous substring of $P$ as the answer.

- **Why `[CLS]` sequence classification is insufficient**: The output is a variable-length substring whose start and end boundaries depend on the passage, not a fixed categorical class label.
- **Input packing**:

$$\text{[CLS]} \underbrace{q_1, q_2, \dots, q_m}_{\text{Question (Segment } 0\text{)}} \text{[SEP]} \underbrace{p_1, p_2, \dots, p_k}_{\text{Context Passage (Segment } 1\text{)}} \text{[SEP]}$$

- **Span prediction head (`qa_outputs`)**:
  - A single linear layer `self.qa_outputs = nn.Linear(768, 2)` ($1{,}536$ weights plus $2$ biases) projects `sequence_output` `(batch_size, seq_len, 768)` to `(batch_size, seq_len, 2)`.
  - Splitting on the last dimension yields `start_logits` and `end_logits`, each of shape `(batch_size, seq_len)`.
  - Softmax over sequence positions gives start and end probabilities $P_{\text{start}}(i) = \text{softmax}(\mathbf{S} \cdot \mathbf{T}_i)$ and $P_{\text{end}}(j) = \text{softmax}(\mathbf{E} \cdot \mathbf{T}_j)$.
- **Training loss**: Clamps out-of-range ground-truth positions to `ignored_index = start_logits.size(1)` and averages two `CrossEntropyLoss` terms:

```python
ignored_index = start_logits.size(1)
start_positions = start_positions.clamp(0, ignored_index)
end_positions = end_positions.clamp(0, ignored_index)
loss_fct = CrossEntropyLoss(ignore_index=ignored_index)
start_loss = loss_fct(start_logits, start_positions)
end_loss = loss_fct(end_logits, end_positions)
total_loss = (start_loss + end_loss) / 2
```

- **Inference span extraction**: Simple greedy decoding takes $\text{start\_idx} = \arg\max_i(\text{start\_logits}[i])$ and $\text{end\_idx} = \arg\max_j(\text{end\_logits}[j])$, while valid decoding restricts candidates to passage indices $i \le j$ maximizing $\text{start\_logits}[i] + \text{end\_logits}[j]$. The decoded slice is `input_ids[start_idx : end_idx + 1]` because Python upper slice bounds are exclusive.
- **Fundamental limitation**: Extractive QA can only return a contiguous verbatim span from the context; it cannot paraphrase, synthesize facts from separate sentences, or generate words absent from the passage.

### 5. SQuAD v1.1 vs. v2.0 and Evaluation Metrics

- **SQuAD v1.1**: 100k+ crowdsourced `(question, passage, answer_span)` triples from Wikipedia where every question has an answer in the passage (human benchmark: **82.3% EM**, **91.2% F1**).
- **SQuAD v2.0**: Adds **50,000+ unanswerable questions** crafted adversarially to resemble answerable ones. Unanswerable questions use **`[CLS]` (index `0`)** as the target span (`start_position = 0`, `end_position = 0`).
- **Evaluation metrics** (after lowercasing and stripping punctuation and English articles `"a"`, `"an"`, `"the"`):
  1. **Exact Match (EM)**: Binary (`1` or `0`) check for character-for-character equality with at least one normalized reference answer.
  2. **Token-Level F1**: Treats normalized prediction and gold answer as bags of tokens:

$$\text{Precision} = \frac{\lvert \text{pred} \cap \text{gold} \rvert}{\lvert \text{pred} \rvert}, \quad \text{Recall} = \frac{\lvert \text{pred} \cap \text{gold} \rvert}{\lvert \text{gold} \rvert}, \quad F_1 = \frac{2 \cdot \text{Precision} \cdot \text{Recall}}{\text{Precision} + \text{Recall}}$$

### 6. Handling Long Passages in QA (`truncation="only_second"` and `stride`)

Because `BERT` has `max_position_embeddings = 512`, long `(question, context)` inputs must be chunked without losing the question or splitting an answer across a boundary:

- Use **`truncation="only_second"`** so the question (first sequence) stays intact in every chunk while only the context passage (second sequence) is split.
- Enable **`return_overflowing_tokens=True`** and **`stride=50`** (overlapping sliding windows) so any answer near a 512-token boundary appears intact inside at least one window.

### Common Pitfalls

- **Assuming `pooler_output` is mean-pooled**: `BertPooler` applies `Linear(768, 768) + Tanh` strictly to `last_hidden_state[:, 0]` (`[CLS]`), not an average over all tokens.
- **Forgetting `-100` masking in token classification**: Passing class label `0` for `[CLS]` or `[SEP]` corrupts gradients and trains the model to predict a real entity label on special tokens.
- **Off-by-one slicing in QA decoding**: `input_ids[start_idx : end_idx]` drops the final answer token; always slice `input_ids[start_idx : end_idx + 1]`.
- **Using `truncation="only_first"` in QA**: In `tokenizer(question, context, ...)`, the question is sequence 1 and the context is sequence 2. Truncating the first sequence cuts off the question instead of the passage.
- **Ignoring invalid spans ($j < i $) at QA inference**: Independent `argmax` over `start_logits` and `end_logits` can occasionally yield `end_idx < start_idx`; production decoding constrains $i \le j$ within the context segment.

### ELI5

- **Sequence Classification** checks the front cover summary note (`[CLS]`) to stamp the whole text as Positive or Negative (or Entailment/Neutral/Contradiction).
- **Token Classification** puts a category sticker on every individual word (Person, Location, Other) while skipping the bookends (`[CLS]` and `[SEP]`).
- **Extractive QA** gives the model two highlighters: a green pen (`start_logits`) for the first word of the answer and a red pen (`end_logits`) for the last word. Everything between the two marks is read out as the answer.

## Worked Examples

### Example 1: Computing Exact Match (EM) and Token-Level F1 on SQuAD

Suppose the gold answers for *"Where is the final tomorrow?"* are `["in Gates", "Gates", "Gates building"]`, and the model predicts `"in Gates building"`.

1. **Normalize** (lowercase, strip punctuation and articles `"a"`, `"an"`, `"the"`):
   - Predicted tokens: `{"in", "gates", "building"}` (3 tokens)
   - Gold 1 (`"in Gates"`): `{"in", "gates"}` (2 tokens)
   - Gold 2 (`"Gates"`): `{"gates"}` (1 token)
   - Gold 3 (`"Gates building"`): `{"gates", "building"}` (2 tokens)
2. **Exact Match (EM)**: `"in gates building"` does not exactly match any of the 3 gold strings, so $\text{EM} = 0$.
3. **Token-Level F1**:
   - Against Gold 1 (`{"in", "gates"}`): overlap $= 2$, $\text{Precision} = 2/3$, $\text{Recall} = 2/2 = 1.0$:

$$F_1 = \frac{2 \times (2/3) \times 1.0}{(2/3) + 1.0} = \frac{4/3}{5/3} = 0.80$$

   - Against Gold 2 (`{"gates"}`): overlap $= 1$, $\text{Precision} = 1/3$, $\text{Recall} = 1.0$, giving $F_1 = 0.50$.
   - Against Gold 3 (`{"gates", "building"}`): overlap $= 2$, $\text{Precision} = 2/3$, $\text{Recall} = 1.0$, giving $F_1 = 0.80$.
   - Taking the maximum across the human references yields **$\text{F1} = 0.80$ (80%)**.

### Example 2: Tracing `BertForQuestionAnswering` Tensor Shapes

Given `batch_size = 4`, packed input `[CLS] question [SEP] context [SEP]` of length `seq_len = 120`, and `BERT-base` (`hidden_size = 768`):

1. `outputs = self.bert(input_ids, ...)` yields `sequence_output = outputs[0]` with shape `(4, 120, 768)`.
2. `logits = self.qa_outputs(sequence_output)` applies `nn.Linear(768, 2)` to produce shape `(4, 120, 2)`.
3. `start_logits, end_logits = logits.split(1, dim=-1)` produces two tensors of shape `(4, 120, 1)`.
4. `.squeeze(-1).contiguous()` yields `start_logits` of shape `(4, 120)` and `end_logits` of shape `(4, 120)`.
5. `CrossEntropyLoss` compares `start_logits` `(4, 120)` against `start_positions` `(4,)` (indices in `[0, 119]`) and `end_logits` `(4, 120)` against `end_positions` `(4,)`, then averages `(start_loss + end_loss) / 2`.

## Practice Questions

**Q1.** What are the two primary outputs of `BertModel`, what are their shapes for input `(batch_size, seq_len)`, and which downstream tasks use each output?
> **Answer:**
> 1. `last_hidden_state` (`outputs[0]`): Shape `(batch_size, seq_len, 768)`, containing the contextualized vector for every token position. Used by **Token Classification** (`BertForTokenClassification`) and **Extractive Question Answering** (`BertForQuestionAnswering`).
> 2. `pooler_output` (`outputs[1]`): Shape `(batch_size, 768)`, computed by passing the `[CLS]` vector (`last_hidden_state[:, 0]`) through `nn.Linear(768, 768)` and `Tanh()`. Used by **Sequence Classification** (`BertForSequenceClassification`, such as sentiment analysis and NLI).

**Q2.** How should `[CLS]` and `[SEP]` tokens be handled during training and inference in `BertForTokenClassification`?
> **Answer:** Because `BertForTokenClassification` outputs logits for every position in `input_ids` (including `[CLS]` and `[SEP]`), during **training** you must assign label **`-100`** to `[CLS]`, `[SEP]`, and `[PAD]` positions so `nn.CrossEntropyLoss(ignore_index=-100)` skips them. During **inference**, slice `logits[:, 1:-1, :]` to exclude the leading `[CLS]` and trailing `[SEP]` positions.

**Q3.** How does `BertForQuestionAnswering` predict a variable-length answer span without evaluating a separate classifier for every candidate span?
> **Answer:** It attaches a single `nn.Linear(768, 2)` layer (`qa_outputs`) to `last_hidden_state` `(batch_size, seq_len, 768)`, producing a start logit and an end logit at every token position. Two softmax distributions over the `seq_len` positions score start and end indices directly, adding only $768 \times 2 = 1{,}536$ weights (plus 2 biases) on top of `BERT-base`.

**Q4.** How do `truncation="only_second"` and `stride=50` work together when tokenizing a long `(question, context)` pair for BERT Question Answering?
> **Answer:** `truncation="only_second"` ensures that when `[CLS] question [SEP] context [SEP]` exceeds `max_length=512`, only the context (second sequence) is truncated while the full question stays intact in every window. Combining this with `return_overflowing_tokens=True` and `stride=50` splits the context into overlapping 512-token chunks so answers near a chunk boundary remain intact in at least one chunk.

**Q5.** Compare Natural Language Inference (NLI) on MNLI/SNLI with Next Sentence Prediction (NSP) during BERT pretraining.
> **Answer:** Both pack a sentence pair as `[CLS] Sentence A [SEP] Sentence B [SEP]` and classify the `[CLS]` `pooler_output`. However, **NSP** is a self-supervised 2-class pretraining objective (`IsNext` vs. `NotNext`) judging whether Sentence B follows Sentence A in a document, whereas **NLI** is a supervised 3-class fine-tuning task (**`Entailment`**, **`Neutral`**, **`Contradiction`**) judging the logical relationship between a Premise and a Hypothesis.

---

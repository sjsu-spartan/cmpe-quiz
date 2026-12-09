# BART and T5: Text-to-Text Encoder-Decoder Pretraining

> **Final exam weight:** Module 3, Encoder-Decoder vs. Decoder-Only LLMs, Evaluation, Scaling Laws and Decoding: **15% of the exam** (post-midterm), the instructor's figure. Topic: Encoder-decoder vs decoder-only models, about **3.8% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M3 | phase=post | topic="Encoder-decoder vs decoder-only models" | weight=15.0% -->

## Overview

A central goal in modern NLP is training a single pretrained model that handles many diverse tasks without maintaining separate task-specific architectures. **BART** (Lewis et al., 2019, Facebook AI) and **T5** (Raffel et al., 2020, Google) are two foundational **Encoder-Decoder** Transformer models that pursue this goal through different self-supervised pretraining objectives. **BART** pretrains as a **denoising autoencoder**: it corrupts an input document using several noising transformations and trains an autoregressive decoder to reconstruct the full original text. **T5** casts every NLP problem into a unified **text-to-text** format selected by natural-language task prefixes and pretrains with **span corruption**, decoding only the removed spans delimited by unique sentinel tokens. Both architectures bridge encoder-only models (BERT-style bidirectional representation) and decoder-only models (GPT-style autoregressive generation).

## Key Concepts

- **Encoder-Decoder Transformer Architecture:**
  - The **encoder** reads the full input sequence bidirectionally (as in BERT) to build rich contextual representations.
  - The **decoder** generates output tokens autoregressively with causal masking (as in GPT) while conditioning on the encoder representations via **cross-attention**.

- **BART (Bidirectional and Auto-Regressive Transformers):**
  - Pretrained as a **denoising autoencoder**: given a corrupted document $\tilde{x}$ fed to the bidirectional encoder, the decoder minimizes negative log-likelihood to reconstruct the full original document $x = (x_1, \dots, x_T)$:

    $$L_{\text{BART}} = -\sum_{t=1}^{T} \log P_\theta(x_t \mid x_{<t}, \tilde{x})$$

  - **Five Corruption Strategies:**
    - **Token masking:** Random tokens are replaced by a `<mask>` token (as in BERT).
    - **Token deletion:** Random tokens are deleted with no mask placeholder, forcing the model to infer *which positions* are missing as well as the missing tokens.
    - **Text infilling:** Contiguous spans of tokens (lengths drawn from a Poisson distribution, including length-0 insertions) are each replaced by a *single* `<mask>` token, forcing the model to infer both span length and content.
    - **Sentence permutation:** The document is split into sentences and shuffled into random order.
    - **Document rotation:** A random token is chosen as the new start and the document is rotated around it, teaching the model to locate the true beginning of a document.
  - **BART Variants and Downstream Use:**
    - **BART-Large:** $406\text{M}$ parameters; strong general-purpose backbone for summarization, dialogue generation, abstractive QA, and rewriting. Its encoder can also be used alone for classification and understanding tasks.
    - **DistilBART:** Knowledge-distilled smaller and faster variant for latency-sensitive summarization.
    - **mBART:** Multilingual denoising variant pretrained across many languages for multilingual machine translation and generation.

- **T5 (Text-to-Text Transfer Transformer):**
  - **Unified Text-to-Text Framing:** Every NLP task is formatted as text input and text output with no task-specific classification or regression heads. A **task prefix** tells the single shared model which task to perform (for example, `translate English to German:`, `cola sentence:`, `stsb sentence1: ... sentence2:`, `summarize:`). Classification labels (`positive`, `not acceptable`) and regression values (`3.8`) are generated as text tokens.
  - **Span Corruption Pretraining:** Multiple contiguous spans of varying lengths are removed from the input and each removed span is replaced in the encoder input by a **unique sentinel token** (`<X>`, `<Y>`, ... or `<extra_id_0>`, `<extra_id_1>`, ...). The decoder target $y = (y_1, \dots, y_M)$ contains *only* the removed spans preceded by their matching sentinels, ending with a terminal sentinel:

    $$L_{\text{T5}} = -\sum_{t=1}^{M} \log P_\theta(y_t \mid y_{<t}, \tilde{x})$$

    Because $M \ll T$ (typically corrupting about $15\%$ of input tokens), T5's decoder processes far fewer target tokens per pretraining step than full-document reconstruction.
  - **Flan-T5 (Chung et al., 2022, arXiv:2210.11416):** Instruction-finetuned T5 models trained across roughly $1.8\text{K}$ additional tasks with natural-language instructions and chain-of-thought prompts, substantially improving zero-shot and few-shot generalization to unseen tasks.

- **BART vs. T5 Comparison:**

| Dimension | BART | T5 |
| :--- | :--- | :--- |
| **Pretraining Objective** | Denoising autoencoder (reconstruct full original text from 5 corruption types) | Span corruption (decode only removed spans marked by unique sentinels) |
| **Decoder Target Length** | Full document length $T$ | Short target length $M \ll T$ (removed spans plus sentinels) |
| **Multi-Task Interface** | Standard task finetuning (full seq2seq for generation, encoder-only option for classification) | Unified text-to-text with natural-language task prefixes |
| **Key Downstream Strengths** | Strong on reconstruction-style tasks (summarization, infilling, dialogue) and tolerant of noisy inputs | Broad multi-task generality across classification, regression, QA, and generation (extended by Flan-T5) |

### Common Pitfalls

- **Treating BART and T5 pretraining targets as identical.** Although both use encoder-decoder architectures and mask spans, BART reconstructs the *entire* uncorrupted document, whereas T5 decodes *only* the missing spans delimited by unique sentinel placeholders.
- **Treating T5's task prefix as optional formatting.** Because a single T5 checkpoint shares one output vocabulary across all tasks, the prefix is the primary conditioning signal selecting the task; omitting or altering it degrades output accuracy.
- **Confusing token deletion with text infilling in BART.** Token deletion leaves no placeholder so the model must detect missing positions; text infilling replaces a multi-token span with a single `<mask>` token so the model knows *where* text is missing but must infer *how many* tokens to generate.
- **Assuming every public BART checkpoint is zero-shot pretrained only.** Checkpoints such as `facebook/bart-large-cnn` are already finetuned for abstractive news summarization on the CNN/Daily Mail dataset rather than raw denoising checkpoints.

### ELI5

BART is a student who practices by repairing damaged articles: words are erased, spans are collapsed into single blanks, sentences are shuffled, and the student rewrites the full clean article from start to finish. T5 is a student who practices by reading a paragraph with numbered blanks (`<X>`, `<Y>`) and writing down *only* the missing phrases on a separate answer sheet, and then uses the same "read prompt, write text answer" format for every homework subject from translation to grading.

## Worked Examples

### Example 1: T5 Span Corruption Trace

Original text: `Thank you for inviting me to your party last week.`

Suppose two spans are selected for corruption: `for inviting` (2 words) and `to your party` (3 words). Each span is replaced by a unique sentinel token:

- **Encoder input ($\tilde{x} $):** `Thank you <X> me <Y> last week.`
- **Decoder target ($y $):** `<X> for inviting <Y> to your party <Z>`

Notice two properties:
1. The unique sentinels `<X>` and `<Y>` align each generated span unambiguously to its slot in the input, while `<Z>` signals the end of the corrupted-span target.
2. The decoder predicts only 8 target elements instead of reconstructing the entire 10-word sentence; on long passages (512 tokens with $15\%$ corruption), this cuts decoder target length dramatically during pretraining.

### Example 2: Unified Text-to-Text Formatting in T5

A single T5 model processes three distinct task families using only text prefixes:

- **Machine translation:**
  - Input: `translate English to German: That is good.`
  - Target: `Das ist gut.`
- **Grammatical acceptability (CoLA):**
  - Input: `cola sentence: The course is jumping well.`
  - Target: `not acceptable`
- **Semantic textual similarity (STS-B regression):**
  - Input: `stsb sentence1: The rhino grazed on the grass. sentence2: A rhino is grazing in a field.`
  - Target: `3.8`

No task-specific classification or regression head is attached; even the numerical STS-B score `3.8` is generated as text tokens.

### Example 3: BART Summarization Inference Configuration

When running abstractive summarization with Hugging Face's `BartForConditionalGeneration` and `BartTokenizer` using the `facebook/bart-large-cnn` checkpoint:

- Input tokenization sets `truncation=True, max_length=1024`, enforcing BART-Large's $1024$-token encoder context cap.
- Decoding calls `model.generate(..., max_length=130)` (often paired with beam search and `min_length`), capping the generated summary at $130$ tokens.
- Post-processing uses `skip_special_tokens=True` to strip sequence boundary markers (`<s>`, `</s>`).

Because `facebook/bart-large-cnn` is finetuned on CNN/Daily Mail news articles, it produces concise news-style summaries out of the box without needing a task prefix.

## Practice Questions

**Q1.** Both BART and T5 use an Encoder-Decoder Transformer architecture. Describe the key difference in their pretraining objectives and explain how this difference affects pretraining efficiency and downstream strengths.

> **Answer:** BART is pretrained as a denoising autoencoder across five corruption types (token masking, token deletion, text infilling, sentence permutation, and document rotation) and trains the decoder to reconstruct the *entire* original text. This multi-corruption objective makes BART strong on reconstruction-style tasks (summarization, infilling, dialogue) and tolerant of noisy inputs. T5 is pretrained with span corruption, replacing variable-length spans with unique sentinel tokens and decoding *only* the removed spans delimited by those sentinels. Because the target is much shorter than the full document, T5 pretraining is computationally faster per step, and combining it with text-to-text task prefixes makes T5 broadly general-purpose across classification, regression, QA, and generation.

**Q2.** Explain how T5's text-to-text framework enables one set of model weights to handle sentiment classification, machine translation, and STS-B similarity regression simultaneously, and identify what selects the active task.

> **Answer:** T5 reformulates every task as mapping an input text sequence to an output text sequence, generating class labels (such as `positive` or `not acceptable`), translations, and continuous scores (such as `3.8`) from the same shared token vocabulary with no task-specific output heads. The **task prefix** prepended to the input (such as `translate English to German:` or `stsb sentence1:`) is the conditioning signal that tells the encoder-decoder which task to perform, so prefixes must remain consistent between training and inference.

**Q3.** In T5 span corruption, why does each corrupted span receive a *unique* sentinel token (`<X>`, `<Y>`, ...) rather than reusing a single shared `<mask>` token, and what is the role of the final sentinel (`<Z>`)?

> **Answer:** Unique sentinel tokens unambiguously bind each generated span in the decoder output back to its exact gap in the encoder input when multiple spans are removed. Repeating the sentinels in the target creates an ordered sequence of `(sentinel, missing span)` pairs. The final sentinel (`<Z>`) marks the boundary where generation of the last removed span ends, which is essential because span lengths vary.

**Q4.** Both token deletion and text infilling remove tokens from the input during BART pretraining. What distinct inference challenge does each corruption force the model to learn?

> **Answer:** Under token deletion, tokens are removed with *no* placeholder, so the model must infer which positions in the sequence are missing tokens as well as what content belongs there. Under text infilling, an entire span of zero or more tokens is collapsed into a *single* `<mask>` token, so the model knows where a gap occurs but must predict both the missing span's length (how many tokens to insert) and its content.

**Q5.** What does instruction finetuning in Flan-T5 add on top of standard T5, and how does it advance zero-shot generalization?

> **Answer:** Standard T5 is trained on fixed task prefixes and requires task-specific finetuning or seen prefixes to perform well. Flan-T5 finetunes T5 across roughly $1.8\text{K}$ diverse tasks framed with natural-language instructions and chain-of-thought prompts. Exposure to thousands of varied task instructions teaches the model to follow novel task descriptions at inference time, substantially improving zero-shot and few-shot performance on tasks it was never explicitly trained on.

---

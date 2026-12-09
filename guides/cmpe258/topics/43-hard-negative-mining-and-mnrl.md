# Hard Negative Mining and Multiple Negatives Ranking Loss (MNRL)

> **Final exam weight:** Module 2, Encoder-Only Models, Tokenization, Sentence Embeddings and RAG: **15% of the exam** (post-midterm), the instructor's figure. Topic: SBERT and RAG metrics, about **5.0% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M2 | phase=post | topic="SBERT and RAG metrics" | weight=15.0% -->

## Overview

Although Triplet Loss enforces relative margin constraints and provides simultaneous pull-and-push gradients, it suffers from a major training bottleneck known as the **Easy Negative Problem**. Once an encoder becomes moderately competent, almost any randomly sampled negative sentence $N$ already lies far from the Anchor $A$, satisfying $d(A, P) + \alpha < d(A, N)$. Whenever that inequality holds, $L_{\text{triplet}} = 0$, zero gradients are backpropagated, and training stalls. Keeping Triplet Loss informative requires **Hard Negative Mining** (actively searching the corpus for negatives that still fool the model by lying close to $A$), which is computationally expensive and difficult to maintain.

Modern sentence-embedding pipelines (as well as multimodal models such as OpenAI's CLIP) therefore replace standalone Triplet Loss with **Multiple Negatives Ranking Loss (MNRL)**, which is mathematically equivalent to **InfoNCE**. Instead of requiring pre-mined triplets, MNRL takes a mini-batch of $B$ positive pairs $(a_i, p_i)$ and uses **In-Batch Negatives**: for anchor $a_i$, its matched $p_i$ serves as the positive target while the other $B - 1$ positives $p_j$ ($j \ne i $) in the same mini-batch act as free negatives. MNRL frames this as a $B$-way softmax cross-entropy classification problem over temperature-scaled cosine similarities. When $(A, P, HN)$ triplets with explicit hard negatives are available, those hard negatives can also be concatenated into the MNRL candidate pool for state-of-the-art retrieval accuracy.

## Key Concepts

- **The Easy Negative Problem (Triplet Vanishing Gradient):**
  - Condition: $d(A, P) + \alpha < d(A, N) \implies L_{\text{triplet}} = \max(d(A, P) - d(A, N) + \alpha, 0) = 0$.
  - Once the loss clamps to $0$, backpropagated gradients vanish and the encoder stops improving even though fine-grained semantic boundaries remain rough.

- **Hard Negative Mining:**
  - **Definition:** Actively selecting negative samples that currently fool the encoder, specifically negatives that lie closer to the Anchor than the Positive does ($d(A, N) < d(A, P) $) or violate the margin ($d(A, N) < d(A, P) + \alpha $).
  - **Limitation:** Explicit offline or online hard negative mining across a large corpus requires repeated nearest-neighbor searches or cross-encoder scoring, adding substantial compute and engineering overhead.

- **Multiple Negatives Ranking Loss (MNRL / InfoNCE):**
  - **Core Mechanism (In-Batch Negatives):** Given a mini-batch of $B$ positive pairs $(a_1, p_1), (a_2, p_2), \dots, (a_B, p_B)$, for any anchor $a_i$, $p_i$ is the single positive target and the remaining $B - 1$ positives $\{p_j\}_{j \ne i}$ in the same batch serve as automatic, zero-cost negatives.
  - **Pairwise Similarity Matrix:** For batch size $B$, the model computes a $B \times B$ pairwise cosine-similarity matrix between all anchors and all positives, treating each row as a $B$-class softmax cross-entropy classification problem whose true class is the diagonal entry $i$.
  - **Formula:**

    $$L_{\text{MNRL}}(a_i) = -\log \frac{\exp(\text{sim}(a_i, p_i) / \tau)}{\sum_{j=1}^{B} \exp(\text{sim}(a_i, p_j) / \tau)}$$

    averaged across all anchors $i = 1, \dots, B$ in the mini-batch (using the natural logarithm).
  - **$\text{sim}(a, p)$:** Cosine similarity between anchor $a$ and candidate $p$.
  - **$\tau$ (Temperature Hyperparameter):** Divides the similarity logits before softmax (often written equivalently as a scale factor $s = 1/\tau$, e.g., $s = 20$ for $\tau = 0.05$). Lower $\tau$ sharpens the softmax distribution and penalizes hard negatives in the denominator more strongly.

- **MNRL vs. Triplet Loss Comparison:**

| Feature | Triplet Loss | MNRL (InfoNCE) |
| :--- | :--- | :--- |
| **Negatives per Anchor Update** | $1$ explicit negative | $B - 1$ in-batch negatives simultaneously |
| **Negative Mining** | Requires costly offline or online Hard Negative Mining | Zero mining needed for standard $(A, P)$ training |
| **Minimum Data Format** | $(A, P, N)$ triplets | $(A, P)$ positive pairs |
| **Batch-Size / GPU Dependency** | Low; works well on small batches | High; needs large batches so spontaneous hard negatives appear |

- **The Batch-Size Catch of MNRL:**
  - Because MNRL draws its negatives from the other items in the mini-batch, **batch size directly controls task difficulty**:
    - **Small Batch (e.g., $B = 8$):** Each anchor sees only $B - 1 = 7$ random negatives. Distinguishing the true positive from 7 unrelated sentences is trivial, so the gradient signal is weak.
    - **Large Batch (e.g., $B = 2048+$):** Each anchor sees $B - 1 = 2047$ negatives. By sheer sample volume, several of those 2047 sentences will be semantically close to the anchor, acting as **spontaneous hard negatives** that sharpen the embedding space.

- **Combining Explicit Hard Negatives with MNRL:**
  - When a dataset supplies $(A_i, P_i, HN_i)$ triplets (where $HN_i$ is a known hard negative), MNRL encodes all three texts per example.
  - For anchor $A_1$, the negative pool contains its explicit hard negative $HN_1$ **plus** all other positives $P_j$ ($j \ne 1 $) **and** all other hard negatives $HN_j$ ($j \ne 1 $) across the batch, yielding $2B - 1$ negatives per anchor (a $B \times 2B$ similarity matrix).
  - This combines the broad coverage of In-Batch Negatives with the precision of explicit Hard Negative Mining.

- **SBERT Training Playbook (Four Decision Rules):**
  1. **Only $(A, P)$ positive pairs available:** Use **MNRL** with the largest batch size GPU memory allows (using techniques like gradient caching or multi-GPU gathers when needed).
  2. **$(A, P, N)$ triplets with hard negatives available:** Use **MNRL with Hard Negatives** (state-of-the-art for dense retrieval).
  3. **Tiny dataset where batch sizes must stay small:** Fall back to **Triplet Loss** or **Contrastive Loss**, which do not rely on large batches for negatives.
  4. **Continuous human similarity scores in $[0.0, 1.0]$:** Use **Cosine Similarity + MSE Loss**.

### Common Pitfalls

- **Training MNRL with tiny batches (e.g., $B = 8$ or $16$).** A small batch supplies too few in-batch negatives, making the $B$-way classification trivially easy and yielding poor retrieval geometry.
- **Including duplicate anchors or near-duplicate positives in the same mini-batch (false negatives).** If two identical or semantically equivalent pairs land in the same batch, MNRL treats the second pair's positive as a negative for the first anchor and pushes true synonyms apart. Deduplicating or batch-filtering prevents false-negative collisions.
- **Ignoring temperature scaling ($\tau = 1.0$ on cosine similarity).** Because cosine similarity is bounded in $[-1, 1]$, leaving $\tau = 1.0$ caps the maximum logit difference at $2.0$, making the softmax flat even for a perfect encoder. Setting a small temperature (such as $\tau = 0.05$, scale $20$) is essential for sharp convergence.
- **Assuming explicit hard negatives replace in-batch negatives.** In MNRL with triplets, each anchor compares against its own $HN_i$ *and* all other $P_j$ and $HN_j$ in the batch ($2B - 1$ negatives total), not just $HN_i$ alone.

### ELI5

Imagine a multiple-choice vocabulary quiz where you are given a word ($A_1 $) and must pick its synonym ($P_1 $). If the page only lists $B = 8$ words (1 correct synonym and 7 random words from a dictionary), the 7 distractors are almost certainly unrelated, so you score 100% without learning fine distinctions. If the page instead lists $B = 2048$ words (1 correct synonym and 2047 distractors), pure chance ensures several of those 2047 words will be tricky near-synonyms ("spontaneous hard negatives"). Picking the single best match out of 2048 candidates forces you to learn subtle semantic boundaries.

## Worked Examples

### Example 1: Counting Negatives in Standard MNRL vs. MNRL with Hard Negatives

Suppose a mini-batch has size $B = 64$:

1. **Standard MNRL with $(A_i, P_i)$ pairs:**
   - Candidate pool size: $64$ positive vectors.
   - Pairwise similarity matrix shape: $64 \times 64$.
   - For each anchor $A_i$: $1$ positive ($P_i $) and $B - 1 = 63$ in-batch negatives.
2. **MNRL with 1 explicit hard negative per pair $(A_i, P_i, HN_i)$:**
   - Candidate pool size: $64$ positives $+ 64$ hard negatives $= 128$ candidate vectors.
   - Pairwise similarity matrix shape: $64 \times 128$.
   - For each anchor $A_i$: $1$ positive ($P_i $) and $(64 - 1) + 64 = 127$ negatives ($63$ other positives $+ 1$ own explicit hard negative $+ 63$ other anchors' hard negatives), matching $2B - 1 = 127$.

### Example 2: Computing MNRL for a Mini-Batch of Two Pairs

Suppose $B = 2$, temperature $\tau = 1.0$, and for anchor $a_1$ the cosine similarities are $\text{sim}(a_1, p_1) = 0.8$ and $\text{sim}(a_1, p_2) = 0.2$:

1. Compute the temperature-scaled exponentials:
   - $\exp(0.8 / 1.0) = e^{0.8} \approx 2.2255$
   - $\exp(0.2 / 1.0) = e^{0.2} \approx 1.2214$
2. Compute the softmax probability assigned to the true positive $p_1$:

   $$P(p_1 \mid a_1) = \frac{2.2255}{2.2255 + 1.2214} = \frac{2.2255}{3.4469} \approx 0.6457$$

3. Compute the MNRL loss (natural log) for anchor $a_1$:

   $$L_{\text{MNRL}}(a_1) = -\ln(0.6457) \approx 0.4375$$

If temperature is reduced to $\tau = 0.1$, the scaled logits become $8.0$ and $2.0$, yielding $P(p_1 \mid a_1) = \frac{e^8}{e^8 + e^2} = \frac{1}{1 + e^{-6}} \approx 0.9975$ and $L_{\text{MNRL}}(a_1) \approx 0.0025$ for an easy negative, while magnifying the penalty whenever a hard negative has similarity close to or above $\text{sim}(a_1, p_1)$.

## Practice Questions

**Q1.** What is the Easy Negative problem in Triplet Loss, and why does it stall training?

> **Answer:** Once an encoder becomes moderately accurate, most randomly sampled negatives $N$ already satisfy $d(A, P) + \alpha < d(A, N)$. Because $L_{\text{triplet}} = \max(d(A, P) - d(A, N) + \alpha, 0)$, satisfying the margin clamps the loss to exactly $0$. Zero loss produces zero backpropagated gradients, so the encoder stops learning from those triplets even when fine-grained semantic boundaries still need refinement.

**Q2.** Explain how Multiple Negatives Ranking Loss (MNRL) constructs negatives from a dataset containing only positive pairs $(A_i, P_i)$, and state how many negatives each anchor sees in a mini-batch of size $B$.

> **Answer:** MNRL uses **In-Batch Negatives**: given a mini-batch of $B$ positive pairs $(A_1, P_1), \dots, (A_B, P_B)$, for each anchor $A_i$, its paired $P_i$ is the positive target while the other $B - 1$ positives $\{P_j\}_{j \ne i}$ in the same batch serve as automatic negatives. Each anchor therefore evaluates $B - 1$ negatives simultaneously in a single update with no separate negative-mining pass.

**Q3.** Why does MNRL underperform with a small batch size (such as $B = 8$) and excel with a large batch size (such as $B = 2048$), whereas Triplet Loss still works on small batches?

> **Answer:** MNRL draws its negatives from the other $B - 1$ items in the mini-batch. At $B = 8$, each anchor compares against only $7$ random sentences, which is an easy classification problem that generates weak gradients. At $B = 2048$, each anchor compares against $2047$ sentences; statistically, several of them are semantically close to the anchor and act as spontaneous hard negatives that sharpen the embedding geometry. Triplet Loss works on small batches because its negatives are explicitly supplied in each $(A, P, N)$ triplet rather than drawn from the batch.

**Q4.** How are explicit Hard Negatives incorporated into MNRL when $(A_i, P_i, HN_i)$ triplets are available, and what forms the negative pool for anchor $A_1$?

> **Answer:** All three sentences in each triplet $(A_i, P_i, HN_i)$ are encoded in the batch, forming a $B \times 2B$ similarity matrix between all $B$ anchors and all $2B$ candidates ($B$ positives plus $B$ hard negatives). For anchor $A_1$, the negative pool consists of its own explicit hard negative $HN_1$, all other positives $P_2, \dots, P_B$, and all other hard negatives $HN_2, \dots, HN_B$ ($2B - 1$ negatives total). This combines the scale of in-batch negatives with the precision of explicit hard negatives.

**Q5.** According to the SBERT Training Playbook, which loss function should you select for each of four scenarios: (a) only $(A, P)$ pairs with ample GPU memory, (b) $(A, P, N)$ triplets with hard negatives, (c) a tiny dataset requiring small batches, and (d) continuous human similarity scores in $[0.0, 1.0]$?

> **Answer:** (a) Use **MNRL** with the largest batch size GPU memory supports. (b) Use **MNRL with Hard Negatives** (state-of-the-art). (c) Fall back to **Triplet Loss** or **Contrastive Loss**, since they do not depend on large batch sizes for negatives. (d) Use **Cosine Similarity + MSE Loss**.

---

# SBERT Training Loss Functions and High-Dimensional Cosine Similarity

> **Final exam weight:** Module 2, Encoder-Only Models, Tokenization, Sentence Embeddings and RAG: **15% of the exam** (post-midterm), the instructor's figure. Topic: SBERT and RAG metrics, about **5.0% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M2 | phase=post | topic="SBERT and RAG metrics" | weight=15.0% -->

## Overview

Training a Sentence-BERT (SBERT) bi-encoder to produce useful semantic vectors requires matching the loss function to the structure of the supervision signal. Four classic training objectives cover the main supervision regimes:

1. **Softmax Classification Loss (NLI-Style):** Used as an initial warm-up pretraining stage on 3-class Natural Language Inference datasets (SNLI and MultiNLI: `entailment`, `neutral`, `contradiction`).
2. **Cosine Similarity + MSE Loss:** Used for regression tasks with continuous similarity labels (such as the STS Benchmark, where human scores in $[0, 5]$ are normalized to $y \in [0, 1]$).
3. **Contrastive Loss:** Used for binary text-matching or duplicate-detection pairs ($y \in \{0, 1\} $) with a fixed Euclidean distance margin $m$.
4. **Triplet Loss:** Used for triplets `(Anchor, Positive, Negative)` to enforce a relative margin $\alpha$ between the anchor-positive distance and the anchor-negative distance.

Alongside these objectives, high-dimensional NLP embedding spaces ($d = 384$ to $1000+$) rely on **Cosine Similarity** rather than raw Euclidean distance for k-Nearest Neighbors (KNN) retrieval. As dimensionality $d \to \infty$, the relative gap between the farthest and nearest Euclidean distances collapses toward zero (the Curse of Dimensionality), making Euclidean proximity unreliable. Cosine similarity ignores vector magnitude across the hyper-volume and measures the directional angle between rays from the origin, preserving neighbor discrimination in high dimensions.

## Key Concepts

- **1. Softmax Classification Loss (NLI-Style Warm-Up):**
  - Cross-entropy formula over the three NLI classes:

    $$L_{\text{softmax}} = -\sum_{i} y_i \log(\hat{y}_i)$$

  - Here $y$ is the one-hot encoding of the true label in $\{\text{entailment}, \text{neutral}, \text{contradiction}\}$, and $\hat{y}$ is the predicted probability distribution computed from the concatenated pair features $[u, v, \lvert u - v \rvert]$.
  - **Role:** Serves as initial warm-up pretraining so the Siamese encoder learns to arrange sentences with logical inference relationships in vector space before fine-tuning on similarity regression or retrieval tasks.

- **2. Cosine Similarity + MSE Loss (Regression):**
  - Squared-error formula on cosine similarity:

    $$L_{\text{MSE}} = (\cos(e_1, e_2) - y)^2$$

  - Here $e_1, e_2$ are the pooled sentence embeddings, $\cos(e_1, e_2)$ is their cosine similarity, and $y \in [0, 1]$ is the normalized human-annotated similarity score (scaled from $[0, 5]$ in the STS Benchmark).
  - **Role:** Aligns the geometric angle between $e_1$ and $e_2$ directly with continuous human similarity ratings.

- **High-Dimensional Distance Concentration vs. Cosine Similarity:**
  - Under standard high-dimensional distributions, pairwise Euclidean distances concentrate around a narrow shell:

    $$\lim_{d \to \infty} \frac{\text{dist}_{\max} - \text{dist}_{\min}}{\text{dist}_{\min}} \to 0$$

  - When the nearest neighbor sits at $99.9$ units and the farthest point in the dataset sits at $100.1$ units, Euclidean proximity loses discriminative power and KNN degenerates toward random selection.
  - Cosine similarity normalizes out vector magnitude and measures directional alignment:

    $$\cos(\theta) = \frac{A \cdot B}{\|A\|_2 \|B\|_2}$$

  - Because two vectors pointing in the same semantic direction remain close in angle regardless of norm differences across high-dimensional space, cosine similarity keeps KNN retrieval effective in $384$- to $1000+$-dimensional embedding spaces.

- **3. Contrastive Loss (Binary Text Matching):**
  - Pairwise margin objective for binary labels $y \in \{0, 1\}$ ($1$ for similar or duplicate, $0$ for dissimilar) and preset margin $m > 0$:

    $$L_{\text{contrastive}} = y \cdot \|e_1 - e_2\|_2^2 + (1 - y) \cdot \max\left(0, m - \|e_1 - e_2\|_2\right)^2$$

  - **Case $y = 1$ (similar pair):** The $(1 - y)$ term vanishes, leaving $\|e_1 - e_2\|_2^2$, which pulls $e_1$ and $e_2$ toward zero Euclidean distance.
  - **Case $y = 0$ (dissimilar pair):** The $y$ term vanishes, leaving $\max(0, m - \|e_1 - e_2\|_2)^2$. If $\|e_1 - e_2\|_2 \ge m$, the loss is $0$ (no over-penalization); if $\|e_1 - e_2\|_2 < m$, the loss pushes the pair apart until they are at least $m$ units apart.

- **4. Triplet Loss (Relative Metric Learning):**
  - Operates on three sentences per training example: Anchor ($e_a $), Positive ($e_p$, semantically similar to the Anchor), and Negative ($e_n$, semantically unrelated to the Anchor).
  - Margin ranking formula:

    $$L_{\text{triplet}} = \max\left(\|e_a - e_p\|_2^2 - \|e_a - e_n\|_2^2 + \alpha, 0\right)$$

  - Enforces the relative constraint that the squared distance from Anchor to Positive is at least margin $\alpha$ smaller than the squared distance from Anchor to Negative ($\|e_a - e_p\|_2^2 + \alpha \le \|e_a - e_n\|_2^2 $).

- **Two Advantages of Triplet Loss over Contrastive Loss:**
  - **Preserving Intra-Class Variance:** Contrastive Loss is rigid because for every positive pair ($y = 1 $) it tries to drive $\|e_1 - e_2\|_2^2 \to 0$, forcing related yet distinct items (such as `"iPhone 13"` and `"iPhone 15"`) to collapse onto the exact same coordinate. Triplet Loss only requires the anchor-positive distance to stay smaller than the anchor-negative distance by margin $\alpha$, allowing a category to form a natural cluster or cloud while preserving intra-class diversity.
  - **Simultaneous Pull and Push Gradients:** Contrastive Loss observes only two points per update, so a single step either pulls $(A, P)$ together or pushes $(A, N)$ apart in isolation. Triplet Loss observes $(A, P, N)$ simultaneously in one update, giving the encoder joint gradient guidance that identifies which features separate the Positive from the Negative relative to the Anchor.

- **Loss Selection Summary:**

| Loss Function | Supervision Format | Distance / Similarity Geometry | Primary Use Case |
| :--- | :--- | :--- | :--- |
| Softmax Classification | 3-class NLI labels (`entailment`, `neutral`, `contradiction`) | Classification over $[u, v, \lvert u - v \rvert]$ | Initial warm-up pretraining (SNLI, MultiNLI) |
| Cosine Similarity + MSE | Continuous scores $y \in [0, 1]$ | Cosine angle $\cos(e_1, e_2)$ | Semantic textual similarity regression (STS-B) |
| Contrastive Loss | Binary pairs $y \in \{0, 1\}$ | Absolute Euclidean distance with margin $m$ | Duplicate detection and binary text matching |
| Triplet Loss | Triplets $(e_a, e_p, e_n)$ | Relative squared distance with margin $\alpha$ | Fine-grained ranking preserving intra-class variance |

### Common Pitfalls

- **Forgetting to normalize STS labels before MSE regression.** Raw STS Benchmark scores span $[0, 5]$, whereas cosine similarity lies in $[-1, 1]$. Training $(\cos(e_1, e_2) - y)^2$ on unnormalized labels in $[0, 5]$ produces an unattainable target for every score above $1.0$.
- **Swapping the signs in Triplet Loss.** Writing $\max(\|e_a - e_n\|_2^2 - \|e_a - e_p\|_2^2 + \alpha, 0)$ pushes the positive away and pulls the negative closer. The positive distance must carry the plus sign and the negative distance must carry the minus sign.
- **Confusing absolute and relative margins.** Contrastive Loss enforces an absolute threshold $\|e_1 - e_2\|_2 \ge m$ on dissimilar pairs while collapsing positive pairs to distance $0$. Triplet Loss enforces a relative gap $\|e_a - e_p\|_2^2 + \alpha \le \|e_a - e_n\|_2^2$ without forcing positive pairs to zero distance.
- **Assuming unit-normalized Euclidean distance differs in ranking from cosine similarity.** For vectors with $\|A\|_2 = \|B\|_2 = 1$, $\|A - B\|_2^2 = 2 - 2\cos(\theta)$, so Euclidean ranking matches cosine ranking only after L2 normalization. Unnormalized raw embeddings still suffer from magnitude variation.

### ELI5

Contrastive Loss is like a strict teacher who insists that two items from the same category (such as `"iPhone 13"` and `"iPhone 15"`) must stand on the exact same square inch of the floor (distance $0$). That erases all useful differences between iPhone models. Triplet Loss instead tells the class: `"iPhone 13"` and `"iPhone 15"` do not need to occupy the exact same spot; they just need to stand at least $\alpha$ steps closer to each other than either one stands to `"Samsung Refrigerator"`. That lets all iPhones form a natural neighborhood cloud while staying cleanly separated from unrelated products.

## Worked Examples

### Example 1: Cosine Similarity and MSE Loss Calculation

Suppose two sentences have a human STS similarity score of $4.0$ out of $5.0$, and the SBERT encoder produces embeddings with $\cos(e_1, e_2) = 0.65$.

1. Normalize the STS score to $[0, 1]$:

   $$y = \frac{4.0}{5.0} = 0.80$$

2. Compute $L_{\text{MSE}}$:

   $$L_{\text{MSE}} = (\cos(e_1, e_2) - y)^2 = (0.65 - 0.80)^2 = (-0.15)^2 = 0.0225$$

### Example 2: Contrastive Loss Evaluation for Similar and Dissimilar Pairs

Let the preset margin be $m = 1.0$.

- **Case A (Similar pair, $y = 1$, $\|e_1 - e_2\|_2 = 0.4$):**

  $$L_{\text{contrastive}} = 1 \cdot (0.4)^2 + 0 \cdot \max(0, 1.0 - 0.4)^2 = 0.16$$

- **Case B (Dissimilar pair inside margin, $y = 0$, $\|e_1 - e_2\|_2 = 0.4 < m$):**

  $$L_{\text{contrastive}} = 0 \cdot (0.4)^2 + 1 \cdot \max(0, 1.0 - 0.4)^2 = (0.6)^2 = 0.36$$

- **Case C (Dissimilar pair beyond margin, $y = 0$, $\|e_1 - e_2\|_2 = 1.3 \ge m$):**

  $$L_{\text{contrastive}} = 0 + 1 \cdot \max(0, 1.0 - 1.3)^2 = \max(0, -0.3)^2 = 0$$

### Example 3: Triplet Loss Evaluation

Let margin $\alpha = 0.5$, squared anchor-positive distance $\|e_a - e_p\|_2^2 = 0.3$, and squared anchor-negative distance $\|e_a - e_n\|_2^2 = 0.6$:

$$L_{\text{triplet}} = \max(0.3 - 0.6 + 0.5, 0) = \max(0.2, 0) = 0.2 > 0$$

Because $\|e_a - e_n\|_2^2 = 0.6$ exceeds $\|e_a - e_p\|_2^2 = 0.3$ by only $0.3$ (less than $\alpha = 0.5$), the triplet violates the margin and incurs a loss of $0.2$. If training pushes the negative farther away so $\|e_a - e_n\|_2^2 = 0.9$, then:

$$L_{\text{triplet}} = \max(0.3 - 0.9 + 0.5, 0) = \max(-0.1, 0) = 0$$

## Practice Questions

**Q1.** Why does Euclidean distance fail for k-Nearest Neighbors (KNN) search in high-dimensional embedding spaces, and how does Cosine Similarity resolve this failure?

> **Answer:** As dimension $d \to \infty$, distance concentration drives $\frac{\text{dist}_{\max} - \text{dist}_{\min}}{\text{dist}_{\min}} \to 0$, so the Euclidean distance to the nearest neighbor (for example, $99.9$ units) and the farthest point in the dataset (for example, $100.1$ units) become nearly indistinguishable. Because KNN relies on distance separation to rank neighbors, Euclidean KNN degenerates toward random selection. Cosine similarity ($\cos(\theta) = \frac{A \cdot B}{\|A\|_2 \|B\|_2} $) resolves this by normalizing out vector magnitude and measuring directional alignment (the angle between rays from the origin), preserving meaningful neighbor ranking in high-dimensional spaces.

**Q2.** State the formula for Contrastive Loss and explain how the margin $m$ prevents over-penalization on dissimilar sentence pairs ($y = 0 $).

> **Answer:** The formula is $L_{\text{contrastive}} = y \cdot \|e_1 - e_2\|_2^2 + (1 - y) \cdot \max(0, m - \|e_1 - e_2\|_2)^2$. When $y = 0$ (dissimilar sentences), only the second term is active: $\max(0, m - \|e_1 - e_2\|_2)^2$. Once the Euclidean distance $\|e_1 - e_2\|_2$ reaches or exceeds the margin $m$, $m - \|e_1 - e_2\|_2 \le 0$, so $\max(0, \cdot)$ clamps the loss to $0$ and stops wasting gradient updates pushing already-separated pairs further apart.

**Q3.** Why does Contrastive Loss harm intra-class variance on related items (such as `"iPhone 13"` and `"iPhone 15"`), and how does Triplet Loss preserve it?

> **Answer:** For any positive pair ($y = 1 $), Contrastive Loss minimizes $\|e_1 - e_2\|_2^2$, which is minimized only when $e_1 = e_2$. It therefore pushes all similar items toward the exact same coordinate, collapsing fine-grained intra-class differences. Triplet Loss instead enforces $\|e_a - e_p\|_2^2 + \alpha \le \|e_a - e_n\|_2^2$, which is satisfied whenever the positive is at least margin $\alpha$ closer to the anchor than the negative is. Related items can therefore form a neighborhood cluster that preserves intra-class diversity while staying separated from unrelated items.

**Q4.** What gradient advantage does Triplet Loss provide over Contrastive Loss during a single parameter update?

> **Answer:** Contrastive Loss processes only two sentences per update, so each step either pulls a positive pair $(A, P)$ closer together or pushes a negative pair $(A, N)$ farther apart in isolation. Triplet Loss processes the Anchor ($A $), Positive ($P $), and Negative ($N $) simultaneously in one update, giving joint pull-and-push gradient guidance that directly identifies which features distinguish the Positive from the Negative relative to the Anchor.

**Q5.** Which loss function is used for initial SBERT warm-up pretraining on SNLI/MultiNLI, and which loss function is used afterward for continuous STS similarity regression? Give both formulas.

> **Answer:** Initial warm-up pretraining on SNLI/MultiNLI uses **Softmax Classification Loss**, $L_{\text{softmax}} = -\sum_i y_i \log(\hat{y}_i)$, over the three NLI classes (`entailment`, `neutral`, `contradiction`). Subsequent fine-tuning on continuous STS similarity scores normalized to $y \in [0, 1]$ uses **Cosine Similarity + MSE Loss**, $L_{\text{MSE}} = (\cos(e_1, e_2) - y)^2$.

---

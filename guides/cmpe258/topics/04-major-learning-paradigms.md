# Major Learning Paradigms

> **Final exam weight:** this topic is not named in the instructor's final-exam outline, so it carries no stated weight. It is kept for cumulative review.

<!-- tags: module=unmapped | phase=pre | topic="Cumulative Review" | weight=0% -->

## Overview

Machine learning systems are categorized into major learning paradigms based on the nature of the supervision signal available during training. Understanding the exact boundaries between Supervised, Unsupervised, Semi-Supervised, Self-Supervised, and Reinforcement Learning is essential, especially because modern frontier systems (such as Large Language Models) combine multiple paradigms in a sequential multi-stage pipeline. Equally important is separating a paradigm's definition (what supervision signal it uses) from its optimization implementation (whether it uses gradient descent).

## Key Concepts

### 1. Supervised Learning as Inductive Learning

- **Definition:** The model is trained on a finite dataset of input-target pairs $\mathcal{D} = \{(x_i, y_i)\}_{i=1}^N$ where labels $y_i$ are provided by an external supervisor (usually human annotation).
- **Why it is "Inductive Learning":** From a finite set of specific labeled examples, the model infers a general function $f: \mathcal{X} \to \mathcal{Y}$ that should generalize to new, unseen inputs. Inferring a general rule from finite specific observations is the exact philosophical definition of **inductive inference**.
- **Common Tasks:** Regression (continuous target $y \in \mathbb{R}$) and Classification (categorical target $y \in \{1, \dots, K\}$).

### 2. Self-Supervised Learning (SSL)

- **Key Idea:** Labels are generated **automatically from the raw unlabeled data itself** without any human annotation. SSL constructs a **"pretext task"** where part of the data is withheld or transformed, and the model is trained to predict or recover it.
- **Three Common SSL Objective Styles:**
  1. **Predict Missing Parts:** Masked language modeling (e.g., BERT predicting masked tokens) or autoregressive next-token prediction (e.g., GPT predicting token $w_t$ given $w_{<t}$).
  2. **Contrastive Learning:** Pulling representations of **"positive pairs"** (e.g., two augmented views of the same image) close together in embedding space while pushing **"negative pairs"** (different images) apart.
  3. **Reconstruction / Denoising:** Corrupting an input (adding noise or masking patches) and training an autoencoder or denoising network to reconstruct the clean original.

### 3. Semi-Supervised vs. Self-Supervised vs. Unsupervised Learning

| Paradigm | Data & Supervision Signal | Key Distinction |
| :--- | :--- | :--- |
| **Supervised** | $100\%$ human-labeled pairs $(x_i, y_i)$ | High annotation cost; direct task supervision. |
| **Semi-Supervised** | **Small amount of human-labeled data** $+$ **large amount of unlabeled data** | Uses the small labeled set to guide representation learning or pseudo-labeling on the large unlabeled pool. |
| **Self-Supervised (SSL)** | **Raw unlabeled data only** (for the pretext task); generates its own automatic supervision signal | Requires **zero** human-labeled examples during pretext training; turns unlabeled data into input-target pairs automatically. |
| **Unsupervised** | Unlabeled data $\{x_i\}$ with no target labels | Discovers latent structure directly (e.g., $k$-means clustering, PCA dimensionality reduction, density estimation). |
| **Reinforcement Learning (RL)** | Agent interacts with an environment: State $s_t \to$ Action $a_t \to$ Scalar Reward $r_t$ | Learns a policy $\pi(a \mid s)$ to maximize cumulative reward via trial and error rather than static dataset labels. |

### 4. The Modern 3-Stage LLM Training Pipeline

Modern foundation models and LLMs do not rely on a single paradigm; they execute a sequential 3-stage pipeline that combines three distinct paradigms:

$$
\begin{aligned}
\text{Stage 1: Self-Supervised Pre-Training} &\longrightarrow \text{Next-token prediction on massive unlabeled web text (learns general representations)} \\
\text{Stage 2: Supervised Fine-Tuning (SFT)} &\longrightarrow \text{Trained on curated human instruction-response pairs (task-specific behavior)} \\
\text{Stage 3: Preference Alignment / RLHF} &\longrightarrow \text{Reinforcement Learning from Human Feedback aligns outputs with human preferences/safety}
\end{aligned}
$$

### 5. Gradients Are a Training Choice, Not a Paradigm Property

- **Crucial Conceptual Rule:** Using gradient-based optimization (backpropagation + SGD/Adam) is a **training implementation choice** common in deep learning, **not** a defining property of any learning paradigm.
- **Why:** Every learning paradigm (supervised, unsupervised, reinforcement learning) has classical, non-gradient implementations:
  - *Supervised without gradients:* Decision trees (ID3/CART), $k$-Nearest Neighbors ($k$-NN), closed-form Normal Equation.
  - *Unsupervised without gradients:* $k$-means clustering, hierarchical clustering, eigendecomposition PCA.
  - *Reinforcement Learning without gradients:* Tabular Q-learning, value iteration, Monte Carlo tree search.

### ELI5

Imagine four ways to learn Spanish:

- **Supervised Learning** is studying with a 10,000-card flashcard set made by a human teacher where every card has the English sentence on front and the exact Spanish translation on back.
- **Semi-Supervised Learning** is when the teacher only translates 100 flashcards for you, and then hands you 10,000 untranslated Spanish newspaper pages to help you figure out the rest.
- **Self-Supervised Learning** is having **zero** teacher flashcards, taking those Spanish newspapers yourself, covering up every fifth word with your thumb, and guessing the hidden word before lifting your thumb. The newspaper itself provides the answer key automatically.
- **Modern LLM Pipeline** does all three in order: first it plays the thumb-covering game on the whole internet (**Self-Supervised Pre-training**), then it studies a few thousand teacher flashcards (**Supervised Fine-Tuning**), and finally a human coach gives it thumbs-up or thumbs-down points on its essays (**RLHF**).

## Worked Examples

### Trace 1: Constructing Pretext Supervision Signals from Raw Unlabeled Data

Suppose we have a single raw, unlabeled sentence $x$:

$$
\text{"Deep neural networks learn hierarchical features"}
$$

and a single unlabeled image $I$. How do different paradigms construct training targets without a human labeler?

1. **Autoregressive Self-Supervised Pretext Task (GPT style):**
   - Automatically split the sequence at every position $t$ into context $w_{<t}$ and target $w_t$:
     - Input $x^{(1)} = \text{"Deep"}$ $\longrightarrow$ Target $y^{(1)} = \text{"neural"}$
     - Input $x^{(2)} = \text{"Deep neural"}$ $\longrightarrow$ Target $y^{(2)} = \text{"networks"}$
   - Zero human labels were used, yet a sequence of $T$ tokens yields $T - 1$ supervised-style cross-entropy targets automatically.

2. **Contrastive Self-Supervised Pretext Task (SimCLR / Vision SSL style):**
   - Apply two random data augmentations (random crop + color jitter) to image $I$ to produce views $(\tilde{I}_a, \tilde{I}_b)$.
   - Target: Maximize cosine similarity $\text{sim}(f_\theta(\tilde{I}_a), f_\theta(\tilde{I}_b))$ (positive pair) while minimizing similarity to views $\tilde{I}_c$ from other images in the batch (negative pairs).

## Practice Questions

**Q1.** Why is supervised learning described as "inductive learning"?

> **Answer:** In supervised learning, the model is given a finite set of specific input-output examples $(x_i, y_i)$ and must infer a general function $f$ that works on new, unseen inputs. Inferring a general rule from finite specific examples is the exact definition of inductive inference.

**Q2.** What is the key idea of Self-Supervised Learning (SSL), and what are three common SSL objective styles?

> **Answer:** The key idea of SSL is to create a **pretext task** where the supervision signal (labels) is generated automatically from the raw data itself, requiring no human annotation. Three common SSL objective styles are: (1) **predicting missing parts** (masked modeling or next-token prediction), (2) **contrastive learning** (pulling positive pairs together and pushing negative pairs apart), and (3) **reconstruction / denoising**.

**Q3.** How does semi-supervised learning differ from self-supervised learning?

> **Answer:** **Semi-supervised learning** combines a small amount of human-labeled data with a large amount of unlabeled data. **Self-supervised learning** requires no human-labeled data at all for its pretext task; instead, it automatically generates its own supervision targets directly from the structure of the raw unlabeled data.

**Q4.** State the exact 3-stage training pipeline used to build modern LLMs and identify the learning paradigm used at each stage.

> **Answer:**
> 1. **Self-supervised pre-training:** Predicts masked or next tokens on massive unlabeled text corpora to learn general language representations.
> 2. **Supervised fine-tuning (SFT):** Trains on curated, human-labeled task or instruction-response examples.
> 3. **Preference alignment / RLHF (Reinforcement Learning from Human Feedback):** Uses reinforcement learning or preference optimization to align the model's outputs with human helpfulness and safety preferences.

**Q5.** Is gradient-based optimization a defining property of supervised or reinforcement learning? Justify your answer with examples.

> **Answer:** No. Gradients are a **training choice** (standard in deep learning implementations), not a defining property of any learning paradigm. A learning paradigm is defined by the structure of its supervision signal (labeled pairs, unlabeled structure, or environment rewards). Classical ML implementations across all paradigms, such as decision trees or $k$-NN in supervised learning, $k$-means in unsupervised learning, and tabular Q-learning in reinforcement learning, do not use gradients at all.

---

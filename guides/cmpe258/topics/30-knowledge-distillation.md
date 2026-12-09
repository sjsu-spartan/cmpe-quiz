# Knowledge Distillation (Teacher/Student, Soft Labels, KD Loss)

> **Final exam weight:** this topic is not named in the instructor's final-exam outline, so it carries no stated weight. It is kept for cumulative review.

<!-- tags: module=unmapped | phase=pre | topic="Cumulative Review" | weight=0% -->

## Overview

Modern deep learning achieves state-of-the-art accuracy with massive models or ensembles containing hundreds of millions or billions of parameters. However, deploying such giant models in latency-sensitive or memory-constrained production environments is often infeasible. **Knowledge Distillation (KD)** (Hinton et al., 2015) addresses this gap by training a smaller, faster **student** network to mimic the behavior of a larger, pre-trained **teacher** network, allowing the compact student to approach the teacher's accuracy at a fraction of the computational cost.

Knowledge Distillation also connects directly to semi-supervised self-training paradigms that exploit abundant unlabeled data: **Pseudo-Labeling**, **Noisy Student** (Xie et al., 2020), **Meta Pseudo Labels** (Pham et al., 2021), and large-scale supervised transfer via **Big Transfer (BiT)**.

---

## Key Concepts

### 1. Teacher-Student Framework and Dark Knowledge

In standard supervised classification, a model is trained only on **hard labels** (one-hot ground-truth vectors $y \in \{0, 1\}^K$, such as $[1, 0, 0]$ for "cat", "dog", "car"). Hard labels treat all incorrect classes as equally improbable ($0$ probability).

A trained **teacher** model produces a full softmax probability distribution over classes, called **soft labels** (e.g., $[0.85\text{ cat}, 0.14\text{ dog}, 0.01\text{ car}]$):

- **Dark Knowledge:** The relative probabilities assigned to non-target classes encode the teacher's learned **inter-class similarity structure** (for example, that a specific image of a cat shares visual features with a dog much more than with a car). Transferring this rich similarity structure helps the student generalize far better than training on one-hot labels alone.

### 2. Temperature-Scaled Softmax

When a high-capacity teacher is well-trained, its standard softmax output ($T = 1 $) is often very peaked (near one-hot), hiding the relative ratios among the smaller class probabilities. To expose this "dark knowledge", Hinton et al. divide the logits $z_i$ by a **temperature** parameter $T > 0$:

$$q_i = \frac{\exp(z_i / T)}{\sum_{j} \exp(z_j / T)}$$

- **$T = 1$:** Standard softmax distribution.
- **Increasing $T$ ($T > 1 $):** Makes the probability distribution **smoother (less peaked)**, raising the relative weight of smaller logits and revealing the teacher's class-similarity structure.
- **$T \to \infty$:** Approaches a uniform distribution across all classes.
- **$T \to 0^+$:** Approaches a hard one-hot `argmax` distribution.

### 3. Combined Knowledge Distillation Loss and the T-Squared Factor

During distillation, the student is trained using a weighted combination of two objectives:

$$\mathcal{L}_{\text{KD}} = (1 - \alpha)\, \mathcal{L}_{\text{hard}}\!\left(y, p_{\text{student}}^{(T=1)}\right) + \alpha \, T^2 \, \mathcal{L}_{\text{soft}}\!\left(q_{\text{teacher}}^{(T)}, q_{\text{student}}^{(T)}\right)$$

1. **Hard Loss ($\mathcal{L}_{\text{hard}} $):** Standard Cross-Entropy loss between the true ground-truth hard labels $y$ and the student's unscaled ($T=1 $) softmax predictions. Forces the student to respect true labels.
2. **Soft Loss ($\mathcal{L}_{\text{soft}} $):** Kullback-Leibler (KL) divergence $\text{KL}\!\left(q_{\text{teacher}}^{(T)} \parallel q_{\text{student}}^{(T)}\right)$ between the teacher's softened distribution at temperature $T$ and the student's softened distribution at the same temperature $T$. Preserves dark knowledge.
3. **Why multiply by $T^2$?** Dividing logits by $T$ inside the softmax scales the gradients of the soft loss with respect to the logits by a factor of $1/T^2$ (since $\frac{\partial \mathcal{L}_{\text{soft}}}{\partial z_i} \propto \frac{1}{T^2} (q_{\text{student}, i} - q_{\text{teacher}, i})$ for large $T$). Multiplying the soft loss term by $T^2$ **compensates for this gradient scaling**, ensuring that the relative gradient contribution of the soft targets remains balanced with the hard loss when $T$ is changed.

### 4. Pseudo-Labeling, Confirmation Bias, Noisy Student, and Meta Pseudo Labels

When unlabeled data is abundant, teacher-student distillation extends naturally to semi-supervised learning:

| Method | Teacher Behavior | Student Training | Key Advantage / Limitation |
| :--- | :--- | :--- | :--- |
| **Basic Pseudo-Labels (Self-Training)** | Fixed pre-trained teacher generates pseudo-labels on unlabeled images. | Trains on union of labeled data and pseudo-labeled data (often with data augmentation). | Simple, but suffers from **confirmation bias**: if the fixed teacher makes errors on unlabeled data, the student learns those errors and fails to improve significantly. |
| **Noisy Student** | Teacher generates pseudo-labels **without noise** (clean inference for highest accuracy). | Student (equal or larger size) trains with **heavy injected noise**: Dropout, Stochastic Depth, and RandAugment. Student then becomes the next teacher iteratively. | Noise forces the student to learn harder, more invariant representations than the teacher, surpassing the teacher's accuracy. |
| **Meta Pseudo Labels (MPL)** | Teacher is **not fixed**; it is dynamically updated via meta-learning feedback. | Student trains on pseudo-labels from teacher, then is evaluated on **labeled** data. | The student's validation loss on the labeled set produces a gradient signal that backpropagates into the **teacher**, adapting the teacher to generate better pseudo-labels and overcoming confirmation bias. |

### ELI5

Imagine learning to identify dog breeds from a master veterinarian (the **Teacher**):

- A **hard label** flashcard just says: *"Golden Retriever."*
- A **soft label** from the veterinarian says: *"85% Golden Retriever, 12% Yellow Labrador, 2.9% Irish Setter, 0.1% Bulldozer."* That extra nuance (**dark knowledge**) teaches you what visually makes a Retriever look like a Lab rather than a Bulldozer. Turning up the **temperature $T$** is like asking the vet to speak up about those second- and third-place similarities so you can hear them clearly, and the **$T^2$ multiplier** turns the microphone volume back up so the lesson does not get too quiet.
- In **Noisy Student**, the teacher writes the study guide in a quiet room (no noise), while the student has to study it in a loud, distracting room (RandAugment, Dropout, Stochastic Depth), making the student even tougher and smarter than the teacher.
- In **Meta Pseudo Labels**, every time the student takes a real quiz on labeled data, the teacher looks at the student's quiz score and adjusts *how* it writes the practice questions.

---

## Worked Examples

### Example 1: Effect of Temperature T on Softmax Probabilities

**Given:**
A 3-class teacher model produces raw logits $z = [4.0, 2.0, 0.0]$ for classes (Cat, Dog, Car).

**Case 1: Standard Softmax ($T = 1 $)**

$$\begin{aligned}
z / 1 &= [4.0, 2.0, 0.0] \\
\exp(z/1) &= [e^4, e^2, e^0] \approx [54.60, 7.39, 1.00], \quad \sum \approx 62.99 \\
q^{(T=1)} &= \left[\frac{54.60}{62.99}, \frac{7.39}{62.99}, \frac{1.00}{62.99}\right] \approx [0.867, 0.117, 0.016]
\end{aligned}$$

Here, class 3 ("Car") receives only $1.6\%$ probability, and the distribution is strongly peaked on class 1.

**Case 2: Softened Softmax ($T = 2 $)**

$$\begin{aligned}
z / 2 &= [2.0, 1.0, 0.0] \\
\exp(z/2) &= [e^2, e^1, e^0] \approx [7.39, 2.72, 1.00], \quad \sum \approx 11.11 \\
q^{(T=2)} &= \left[\frac{7.39}{11.11}, \frac{2.72}{11.11}, \frac{1.00}{11.11}\right] \approx [0.665, 0.245, 0.090]
\end{aligned}$$

Notice that increasing $T$ from $1 \to 2$ makes the distribution **smoother (less peaked)**, increasing the visibility of the relative probability ratio between Dog ($0.245 $) and Car ($0.090 $).

---

### Example 2: Computing Combined Knowledge Distillation Loss

**Given:**

- Ground-truth hard cross-entropy loss: $\mathcal{L}_{\text{CE}} = 0.50$
- Soft KL-divergence loss at temperature $T = 4$: $\text{KL}(q_{\text{teacher}}^{(4)} \parallel q_{\text{student}}^{(4)}) = 0.08$
- Balancing weight: $\alpha = 0.7$

**Calculation:**

$$\begin{aligned}
\mathcal{L}_{\text{KD}} &= (1 - \alpha)\,\mathcal{L}_{\text{CE}} + \alpha \, T^2 \, \text{KL}\!\left(q_{\text{teacher}}^{(T)} \parallel q_{\text{student}}^{(T)}\right) \\
&= (1 - 0.7)(0.50) + (0.7)(4^2)(0.08) \\
&= 0.3 \times 0.50 + 0.7 \times 16 \times 0.08 \\
&= 0.15 + 0.896 = 1.046
\end{aligned}$$

Without the $T^2 = 16$ scaling factor, the soft loss term would contribute only $0.7 \times 0.08 = 0.056$, allowing the hard loss to dominate the gradients.

---

## Practice Questions

**Q1.** Define Knowledge Distillation and explain what "dark knowledge" means in the teacher's output distribution.

> **Answer:**
> Knowledge Distillation is a model compression and transfer technique where a smaller, faster "student" model is trained to mimic the output distribution of a larger, more accurate "teacher" model, achieving comparable performance at much lower computational cost. "Dark knowledge" refers to the implicit **inter-class similarity structure** encoded in the relative probabilities the teacher assigns to non-target (incorrect) classes (for example, assigning a higher probability to visually similar wrong classes than to unrelated wrong classes).

**Q2.** Write the formula for the combined Knowledge Distillation loss and explain the specific roles of (a) the hard loss, (b) the soft loss, (c) the temperature $T$, and (d) the $T^2$ factor.

> **Answer:**
>
> $$\mathcal{L}_{\text{KD}} = (1 - \alpha)\, \mathcal{L}_{\text{CE}}(y, p_{\text{student}}) + \alpha \, T^2 \, \text{KL}\!\left(q_{\text{teacher}}^{(T)} \parallel q_{\text{student}}^{(T)}\right)$$
>
> - **Hard loss ($\mathcal{L}_{\text{CE}} $):** Cross-entropy against the ground-truth labels $y$, forcing the student to match true target classes.
> - **Soft loss ($\text{KL}$ divergence):** Forces the student to match the teacher's softened probability distribution, preserving dark knowledge.
> - **Temperature $T$:** Increasing $T$ divides the logits before softmax ($\exp(z_i/T) $), making the probability distribution smoother (less peaked) to expose relative class similarities.
> - **$T^2$ factor:** Dividing logits by $T$ scales the soft-loss gradients down by $1/T^2$; multiplying the soft loss by $T^2$ compensates for this gradient scaling so the soft-target gradients maintain their proper magnitude relative to the hard loss.

**Q3.** What is "confirmation bias" in basic pseudo-labeling (self-training), and why does it limit student accuracy?

> **Answer:**
> In basic pseudo-labeling, a fixed teacher network generates pseudo-labels on unlabeled data that the student then treats as training targets. **Confirmation bias** is the failure mode wherein any inaccurate pseudo-labels predicted by the teacher are learned directly by the student, reinforcing the teacher's existing mistakes and preventing the student from improving significantly beyond the teacher's error rate.

**Q4.** How does the **Noisy Student** method modify basic pseudo-labeling, and where is noise injected (and NOT injected) during training?

> **Answer:**
> In Noisy Student, the teacher generates pseudo-labels on unlabeled data **without any noise** so its predictions are as accurate as possible. Then, an equal-or-larger student network is trained on the combined labeled and pseudo-labeled data **with heavy noise injected into the student**: data augmentation (**RandAugment**) and model noise (**Dropout** and **Stochastic Depth**). Because the student must reproduce the teacher's clean targets under heavy perturbation, it generalizes better than the teacher; the trained student then becomes the new teacher for the next iteration.

**Q5.** What is the central architectural difference between **Meta Pseudo Labels (MPL)** and basic fixed-teacher Pseudo Labels?

> **Answer:**
> In basic Pseudo Labels, the teacher network is fixed while the student trains. In **Meta Pseudo Labels**, the teacher is **constantly adapted** in a bi-level loop using feedback from the student's performance on the **labeled** dataset. Specifically, after the student updates its weights on a batch of teacher-generated pseudo-labels, the student's loss on a labeled batch is used to compute gradients that backpropagate into the teacher network, training the teacher to produce pseudo-labels that maximize the student's labeled performance.

---

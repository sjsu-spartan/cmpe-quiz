# InfoNCE and the Symmetric Contrastive Loss

> **Final exam weight:** Module 6, Multimodal Deep Learning and Vision-Language Models: **10% of the exam** (post-midterm), the instructor's figure. Topic: CLIP and contrastive learning, about **3.3% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M6 | phase=post | topic="CLIP and contrastive learning" | weight=10.0% -->

## Overview

CLIP is trained with a single loss, InfoNCE, applied in both directions. Lecture 26 derives it from mutual information, shows that it is just a cross-entropy over a batch, and gives the temperature its role. Understanding this loss explains why batches of negatives, normalized embeddings, and a temperature are all needed. The same loss appears in BLIP and BLIP-2 as the image-text contrastive (ITC) term. This topic follows Part 76 and precedes BLIP (Part 78).

## Key Concepts

- **Name.** InfoNCE comes from van den Oord et al. (2018), Contrastive Predictive Coding. "Info" refers to mutual information, and "NCE" is Noise-Contrastive Estimation, a technique that learns to tell true samples from noise.
- **Goal.** Maximize the mutual information between two modalities $X$ and $Y$. Computing it directly is intractable.
- **The contrastive task.** Given a positive pair $(x_i, y_i)$ from the joint distribution $p(x, y)$ and $N-1$ negative pairs $(x_i, y_j)$ with $j \neq i$ from the product of marginals $p(x)p(y)$, train a model to identify which $y$ matches $x$ among $N$ candidates.
- **Loss for one direction** (images as queries, texts as targets):

$$
\mathcal{L}_{I \to T} = -\frac{1}{N}\sum_{i=1}^{N} \log \frac{\exp(s_{ii}/\tau)}{\sum_{j=1}^{N} \exp(s_{ij}/\tau)}
$$

  - $s_{ii}$ is the similarity of the matching image-text pair, $s_{ij}$ is the similarity with all captions including negatives, and $\tau$ is the temperature that controls sharpness.
  - It is a cross-entropy in which the correct class for image $I_i$ is text $T_i$. The log term is that cross-entropy and each row defines a categorical distribution over the $N$ candidate texts.
- **Symmetrization.** CLIP applies the loss in both directions: image to text (images predict their captions) and text to image (texts predict their images), and averages them: $\mathcal{L} = \tfrac12(\mathcal{L}_{I\to T} + \mathcal{L}_{T\to I})$.
- **Role of the temperature.** A small $\tau$ makes the softmax sharper and focuses the loss on the hardest negatives. A large $\tau$ flattens it. In CLIP's pseudocode the logits are multiplied by $\exp(t)$ with $t$ learned, which is the inverse temperature.
- **Why batch size matters** (my note, not on the slide). The loss compares each positive against $N-1$ negatives, so a larger batch supplies more negatives. The loss for a random model is $\ln N$.

### ELI5

You have a stack of $N$ photos and $N$ captions, shuffled. For each photo, the model must say which caption is its own, like a matching game with a score for each guess. The loss is small when the model puts a lot of confidence on the right caption and little on the wrong ones. The temperature controls how confident the guesses are allowed to be. Doing the game from both sides, photo to caption and caption to photo, makes the model learn both directions.

## Worked Examples

**Random-guess loss.** If the similarities carry no information, each caption gets probability $1/N$, so the loss is $-\log(1/N) = \ln N$. For $N = 3$ it is $1.099$, for $N = 32$ it is $3.466$, and for a batch of $32{,}768$ it is $10.40$.

**A $3 \times 3$ example.** Take the cosine similarity matrix

$$
S = \begin{pmatrix} 0.9 & 0.1 & 0.2 \\ 0.2 & 0.8 & 0.1 \\ 0.1 & 0.3 & 0.7 \end{pmatrix}
$$

with the correct pairs on the diagonal. With $\tau = 1$ the image-to-text loss is $\frac13\sum_i[\ln\sum_j e^{s_{ij}} - s_{ii}] \approx 0.726$. With $\tau = 0.1$ (scale 10) it falls to about $0.008$ in the image-to-text direction and about $0.006$ in the text-to-image direction, so the symmetric loss is about $0.007$. Sharpening the softmax makes a correct diagonal very cheap.

**Symmetric average.** The loss is $\tfrac12(\mathcal{L}_{I \to T} + \mathcal{L}_{T \to I}) = \tfrac12(0.0084 + 0.0060) \approx 0.0072$ for $\tau = 0.1$ on the matrix above.

**Axis detail from the pseudocode.** `logits[i][j]` compares image $i$ with text $j$. Cross-entropy along `axis=1` normalizes over texts for each image (image to text), and along `axis=0` normalizes over images for each text (text to image).

## Practice Questions

**Q1.** Write the one-direction InfoNCE loss and say what each symbol means.

> **Answer:** $\mathcal{L}_{I\to T} = -\frac1N\sum_i \log\frac{\exp(s_{ii}/\tau)}{\sum_j\exp(s_{ij}/\tau)}$. $s_{ii}$ is the similarity of the matching pair, $s_{ij}$ is the similarity with each caption including negatives, $N$ is the batch size, and $\tau$ is the temperature controlling sharpness.

**Q2.** Why is InfoNCE a cross-entropy, and why does CLIP symmetrize it?

> **Answer:** Each row of similarities defines a distribution over the $N$ candidate captions, and the correct class for image $I_i$ is caption $T_i$, so the log term is a cross-entropy. CLIP applies it in both directions so images predict captions and captions predict images, then averages.

**Q3.** Why does an uninformative model have loss $\ln N$, and what does that baseline show?

> **Answer:** Every caption gets probability $1/N$, so the loss is $-\log(1/N) = \ln N$, which grows with the batch size. It is the baseline: a trained model should score far below it.

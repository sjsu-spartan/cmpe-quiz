# RT-DETR: Real-Time DETR and Its Successors

> **Final exam weight:** Module 1, Modern 2D Object Detection and Transformer Detectors: **20% of the exam** (pre-midterm), the instructor's figure. Topic: Detection transformer (DETR) family and Real-Time Detection Transformer (RT-DETR), about **6.7% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

## Overview

DETR made detection a set-prediction problem with Hungarian matching and no non-maximum suppression (NMS), but it trained slowly and ran too slowly for real-time use. Deformable DETR and DINO fixed convergence (Part 55 and Part 56). RT-DETR (Zhao et al., CVPR 2024, "DETRs Beat You Only Look Onces (YOLOs) on Real-time Object Detection") fixes speed, so end-to-end detection becomes competitive with real-time YOLO-style detectors. This topic covers its three design moves (a hybrid encoder, uncertainty-minimal query selection, and a tunable decoder depth), its IoU-aware loss, how denoising groups stabilize training, and the family that followed (RT-DETRv2, D-FINE, DEIM, RF-DETR). It builds on Parts 53 to 56 and links to the DINOv2 foundation backbone used in Part 66.

## Key Concepts

- **Three moves** (deck):
  1. **Efficient hybrid encoder.** Attention only where it pays (the coarsest scale), with convolutions for multi-scale fusion.
  2. **Better initial queries.** Pick the 300 encoder features whose class score and box quality agree.
  3. **Tunable at inference.** Drop decoder layers to trade accuracy for speed without retraining.
  - Headline from the deck: R50 reaches $53.1$ average precision (AP) at $108$ frames per second (FPS) on a T4 (TensorRT FP16), and there is no NMS step to tune.
- **Why decouple intra-scale interaction from cross-scale fusion.** Original DETR applies transformer attention over a large set of image tokens, which is expensive. RT-DETR separates:
  - *Intra-scale interaction:* features at the same resolution communicate.
  - *Cross-scale fusion:* information is combined across resolutions.
- **Architecture** (deck): backbone, then hybrid encoder (Attention-based Intra-scale Feature Interaction (AIFI) plus CNN-based cross-scale feature fusion (CCFF)), then query selection, then a deformable decoder.
  - **AIFI:** one transformer layer on the $S_5$ feature map only (stride 32). Attention on lower-level maps adds cost but little accuracy.
  - **CCFF:** PAN-style top-down and bottom-up fusion of $\{S_3, S_4, F_5\}$ using convolutional fusion blocks. Decoupling cuts encoder cost by about 35 percent.
  - **Query selection:** the top $K = 300$ encoder tokens become the initial queries (positions and content), chosen by uncertainty.
  - **Decoder:** 6 deformable layers with 4 sampling points each, plus about 200 denoising queries at training time.
- **Why better initial queries matter.** In vanilla DETR, object queries are learned embeddings with no spatial meaning at the start of training. They do not know where to look, which makes Hungarian matching unstable and convergence slow. Selecting initial queries from encoder features gives them spatial and semantic content from the first step.
- **IoU-aware classification with varifocal loss.** The class score is trained to predict box quality, so selection and ranking agree. With predicted score $p$ and target $q$:

$$
\text{VFL}(p, q) =
\begin{cases}
-q\,[\,q\log p + (1-q)\log(1-p)\,] & q > 0 \\
-\alpha\, p^{\gamma}\log(1-p) & q = 0
\end{cases}
\qquad \alpha = 0.75,\ \gamma = 2.0
$$

  - The target $q$ is the intersection over union (IoU) between the predicted box and the ground truth for the true class, and $q = 0$ elsewhere.
  - Positives are weighted by $q$, so good boxes matter most. Negatives get the $\alpha p^{\gamma}$ weight, so easy background is almost silent.
  - Payoff: the score approximates the IoU, so top-$K$ selection and the final ranking prefer well-placed boxes.
  - Total loss per matched query (deck): $L = \text{VFL} + 5\,L_1 + 2\,L_{\text{GIoU}}$, with the same one-to-one Hungarian matching as DETR and deep supervision on the encoder top-$K$ outputs and after each decoder layer.
- **Uncertainty-minimal selection.** The uncertainty $U(\hat X) = \lVert P(\hat X) - C(\hat X)\rVert$ is the gap between box quality $P$ and class score $C$. Choosing tokens with high score and low $U$ gave $+138$ percent more high-quality initial queries than score-only selection (deck figure).
- **Denoising groups.** Extra training-only queries with known answers, isolated by an attention mask.
  - Ground-truth boxes and labels are jittered (boxes noised, about 50 percent of labels flipped), producing about 200 denoising queries, each trained with a reconstruction loss against its own ground truth.
  - Masking: matching queries must not see the denoising queries, because those carry the answers and would leak them. Groups are also masked from each other so each is an independent noisy view of the same ground-truth set.
  - Why it helps: fixed targets while Hungarian assignments still flip, giving faster and more stable training. Denoising queries are dropped at inference, so the cost at test time is zero.
- **Training recipe** (deck): COCO train2017 (about 118 thousand images, 80 classes), optional Objects365 pre-training (365 classes), a $6\times$ schedule of 72 epochs, AdamW with base learning rate $1\times 10^{-4}$ and batch 16 on $4 \times$ V100, and standard color, expand, crop, flip, and multi-scale augmentation. Inference uses no NMS, and the decoder depth is adjustable from 1 to 6 layers.
  - Reported results: R50 $53.1$ AP at $108$ FPS, R101 $54.3$ AP at $74$ FPS, R50 with Objects365 $55.3$ AP, R101 with Objects365 $56.2$ AP. Objects365 pre-training is worth about 2 AP, so data scale still matters even for a real-time model.
- **The family since** (deck): same skeleton, better box regression, faster convergence, and stronger backbones.
  - **RT-DETRv2** (2024): per-scale sampling points and a discrete sampling operator that deploys without custom ops.
  - **D-FINE** (2025): box edges as distributions refined per layer, with self-distillation from the last layer.
  - **DEIM** (2025): dense one-to-one matching for more positives and a matchability-aware loss, so far fewer epochs.
  - **RF-DETR** (2025): a DINOv2 backbone (windowed and global attention) with a weight-sharing architecture search over 6,468 configurations. Deck results on COCO (T4): N $48.0$ AP at $2.3$ ms, S $52.9$ AP at $3.5$ ms, M $54.7$ AP at $4.4$ ms, 2XL $60.1$ AP at $17.2$ ms.
  - Trend named in the deck: YOLO-style training tricks, DETR-style NMS-free heads, and foundation-model backbones.
- **DINOv2 inside RF-DETR.** Self-supervised Vision Transformer (ViT) features that work frozen across domains. The student CLS output matches an exponential moving average (EMA) teacher's distribution over prototypes (DINO loss), masked patches predict the teacher's patch features (iBOT), the data is LVD-142M (142 million curated and de-duplicated images), and ViT-g/14 with 1.1 billion parameters is trained first, with ViT-S, B, and L distilled from it. No labels are used, so the features are not tied to COCO's 80 classes, which is why they transfer.

### ELI5

DETR asks a team of 100 blank-minded detectives to find objects and takes forever to train. RT-DETR makes three fixes. First, it only lets the detectives talk to each other at the coarsest zoom level, which is cheap, and uses fast convolutions to blend zoom levels. Second, instead of blank detectives, it starts the 300 best-looking spots from the image as the detectives' first guesses, picking spots where "this looks like a car" and "the box is well placed" agree. Third, you can send home some of the later review rounds to save time, without retraining.

## Worked Examples

**Latency from FPS.** RT-DETR-R50 runs at $108$ FPS and R101 at $74$ FPS on a T4:

$$
\frac{1000}{108} \approx 9.26\text{ ms per frame}, \qquad \frac{1000}{74} \approx 13.5\text{ ms per frame}
$$

**Value of Objects365 pre-training.** R50 rises from $53.1$ to $55.3$ AP, a gain of $2.2$ AP, and R101 from $54.3$ to $56.2$ AP, a gain of $1.9$ AP.

**Encoder cost reduction.** If a full-attention encoder took $100\text{ ms}$, a $35$ percent reduction leaves about $65\text{ ms}$. This is an illustration of the deck's "about 35 percent" claim, not a measured value.

**Varifocal loss values** with $\alpha = 0.75$, $\gamma = 2$:

| $p$ | $q$ | Case | $\text{VFL}$ |
| :--- | :--- | :--- | :--- |
| $0.8$ | $0.9$ | positive, high quality | $\approx 0.326$ |
| $0.8$ | $0.5$ | positive, lower quality | $\approx 0.458$ |
| $0.9$ | $0$ | negative, confident false alarm | $\approx 1.399$ |
| $0.1$ | $0$ | negative, easy background | $\approx 0.0008$ |

An easy background term is nearly silent, and a confident false alarm is penalized heavily, which is the $\alpha p^{\gamma}$ weighting at work.

**Total loss for one matched query.** With $\text{VFL} = 0.3$, $L_1 = 0.1$, and $L_{\text{GIoU}} = 0.2$:

$$
L = 0.3 + 5(0.1) + 2(0.2) = 1.2
$$

**Token count.** For a $640 \times 640$ input, the strides $8$, $16$, and $32$ give $80 \times 80 = 6400$, $40 \times 40 = 1600$, and $20 \times 20 = 400$ tokens. AIFI runs attention over only the $400$ tokens of $S_5$, against $8400$ across all three scales.

## Practice Questions

**Q1.** List RT-DETR's three design moves and say which problem of DETR each one targets.

> **Answer:** The hybrid encoder (attention only on the coarsest scale, convolutions for fusion) cuts the encoder's compute cost. Uncertainty-minimal query selection gives better initial queries, which fixes slow, unstable early training. Adjustable decoder depth lets a deployment trade accuracy for speed without retraining.

**Q2.** Explain why decoupling intra-scale interaction from cross-scale fusion saves compute, and name the two modules that implement it.

> **Answer:** Attention over all tokens at all scales is expensive. AIFI applies one transformer layer on the stride-32 map only, where the tokens are few, and CCFF fuses scales with convolution blocks. This reduces encoder cost by about 35 percent with little accuracy loss, because attention on low-level maps adds cost but little accuracy.

**Q3.** Write the varifocal loss and explain how it makes top-$K$ query selection work.

> **Answer:** For $q > 0$, $\text{VFL} = -q[q\log p + (1-q)\log(1-p)]$, and for $q = 0$, $\text{VFL} = -\alpha p^{\gamma}\log(1-p)$ with $\alpha = 0.75$ and $\gamma = 2$. The target $q$ is the IoU of the predicted box, so the class score is trained to approximate box quality. Ranking by score then ranks by quality, so the top-300 tokens are well-placed boxes and make good initial queries.

**Q4.** Describe denoising groups: what is added, why masks are needed, and why there is no test-time cost.

> **Answer:** About 200 noised copies of the ground-truth boxes and labels are added as extra training queries, each reconstructing its own ground truth. An attention mask hides them from the matching queries, because they carry the answers and would leak them, and separates groups from each other so each is an independent noisy view. They give fixed targets while Hungarian assignments still flip, which speeds and stabilizes training. They are dropped at inference.

**Q5.** Name the four successors in the RT-DETR family and give the main idea of each.

> **Answer:** RT-DETRv2 adds per-scale sampling points and a discrete sampling operator that deploys without custom ops. D-FINE treats box edges as distributions refined per layer, with self-distillation. DEIM uses dense one-to-one matching and a matchability-aware loss for far fewer epochs. RF-DETR puts a DINOv2 foundation backbone and a weight-sharing architecture search on a real-time DETR.

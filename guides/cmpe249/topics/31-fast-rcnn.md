# Fast R-CNN: Sharing Computation and End-to-End Training

> **Final exam weight:** this topic is not named in the instructor's final-exam outline, so it carries no stated weight. It is kept for cumulative review.

## Overview

Fast Regions with Convolutional Neural Networks (R-CNN) (Girshick, ICCV 2015) resolves two core flaws of the original R-CNN: redundant per-proposal convolutional neural network (CNN) computation and disjoint offline training stages. Sitting between SPP-Net (which introduced shared feature extraction but could not fine-tune convolutional layers easily) and Faster R-CNN (which replaced external region proposals with a learned network), Fast R-CNN runs the CNN backbone once per full image, pools fixed-size per-region features with **region of interest (RoI) Pooling**, and trains classification and bounding-box regression jointly under a single differentiable multi-task loss.

**SPP-Net's intermediate step:** Because R-CNN's $\approx 2{,}000$ proposals overlap heavily across the same pixels, running a full CNN pass per crop wastes compute. SPP-Net (He et al., 2014) runs the CNN once on the full image to produce a shared convolutional feature map, projects each proposal onto that map, and applies Spatial Pyramid Pooling (SPP) across multiple grid scales (such as $4 \times 4$, $2 \times 2$, and $1 \times 1 $) to output a fixed-length vector for downstream fully connected layers. While SPP-Net sped up inference substantially, fine-tuning convolutional layers beneath the multi-scale SPP layer across proposals drawn from many images was impractical, leaving backbone features partially frozen.

**Fast R-CNN's three key innovations:**
1. **Shared full-image CNN pass plus RoI Pooling:** The entire image passes through the CNN backbone once. Each external proposal (from Selective Search) is projected onto the shared feature map and divided into a single fixed $H \times W$ grid (commonly $7 \times 7 $), max-pooling within each cell to produce a fixed-size tensor regardless of original proposal dimensions.
2. **Unified multi-task loss:** Offline per-class support vector machines (SVMs) and separate ridge regressors are replaced by two sibling fully connected heads trained jointly: a softmax classifier over $K + 1$ classes (including background) using log loss (cross-entropy) and a bounding-box regressor using **Smooth L1** loss.
3. **Single-stage end-to-end training:** Using hierarchical mini-batch sampling (sampling many RoIs from just $2$ images per batch), gradients flow cleanly through RoI Pooling all the way back into the CNN backbone weights.

On VGG-16 (PASCAL VOC 2007), Fast R-CNN cut training time by $8.8\times$ ($9.5\text{ h}$ vs. $84\text{ h} $) and test time excluding proposals by $146\times$ ($0.32\text{ s}$ vs. $47.0\text{ s}$ per image, and about $213\times$ with truncated singular value decomposition (SVD)), while slightly improving detection accuracy ($66.9\%$ vs. $66.0\%$ mean average precision (mAP)).

**Remaining bottleneck:** Once Fast R-CNN reduces neural inference to roughly $0.3\text{ s}$ per frame, external CPU region-proposal generation (Selective Search at $\approx 1.5$ to $2.0\text{ s}$ per frame) dominates total runtime. Eliminating this external proposal bottleneck directly motivated Faster R-CNN's Region Proposal Network.

## Key Concepts

- **Shared feature map:** Running the CNN backbone once per image instead of $\approx 2{,}000$ times eliminates redundant convolutions over overlapping proposals.
- **RoI Pooling:** Maps each variable-sized proposal onto the shared convolutional feature map, divides it into a fixed $H \times W$ grid (e.g., $7 \times 7 $), and max-pools within each bin so downstream fully connected layers receive fixed-size inputs.
- **Differentiable RoI Pooling vs. SPP:** Using a single fixed grid instead of multi-scale pyramid bins simplifies backpropagation, allowing gradients to update all shared backbone layers during end-to-end training.
- **Multi-task loss formula:**

$$
L(p, u, t^u, v) = L_{\text{cls}}(p, u) + \lambda \, [u \ge 1] \, L_{\text{loc}}(t^u, v)
$$

where $L_{\text{cls}}(p, u) = -\log p_u$ is log loss (cross-entropy) over $K + 1$ classes, $u = 0$ denotes background, and the Iverson indicator $[u \ge 1]$ activates bounding-box regression loss $L_{\text{loc}}$ exclusively for foreground proposals.

- **Smooth L1 regression loss:**

$$
\text{smooth}_{L_1}(x) =
\begin{cases}
0.5 x^2 & \text{if } \lvert x \rvert < 1 \\
\lvert x \rvert - 0.5 & \text{otherwise}
\end{cases}
$$

Unlike plain L2 loss, whose gradient $2x$ grows without bound on large coordinate errors, Smooth L1 clamps its gradient magnitude to $1$ for $\lvert x \rvert \ge 1$, preventing outlier proposals from causing exploding gradients.

- **Two limitations of Smooth L1 motivating IoU-family losses:**
  1. **Not scale-invariant:** Smooth L1 measures raw pixel-coordinate error with no normalization by the target box size. A $5$-pixel error on a $15$-pixel box is roughly a $33\%$ distortion, whereas the same $5$-pixel error on a $500$-pixel box is $1\%$ (compare YOLOv1's $\sqrt{w}$ trick in Part 34).
  2. **Coordinate independence:** Smooth L1 regresses $(x, y, w, h)$ as four independent scalar targets without coupling them as one geometric box, so low per-coordinate error can still produce poor box overlap or an implausible aspect ratio.

- **Benchmark speed and accuracy (VGG-16, VOC 2007):** Roughly $8.8\times$ faster training ($9.5\text{ h}$ vs. $84\text{ h} $), $146\times$ faster test time excluding proposals ($0.32\text{ s}$ vs. $47.0\text{ s} $), and slightly higher mAP ($66.9\%$ vs. $66.0\% $).
- **Remaining bottleneck:** External CPU region proposals (Selective Search) still take $\approx 2\text{ s}$ per frame, dominating end-to-end latency and motivating Faster R-CNN.

### ELI5: What RoI Pooling does and why it beats SPP

Picture a shared $64 \times 64$ convolutional feature map. A region proposal might span columns $10$ to $30$ and rows $15$ to $50$, an arbitrary rectangle that cannot plug directly into a fixed-size linear layer. RoI Pooling splits that projected rectangle into a $7 \times 7$ grid ($49$ bins) and takes the maximum activation inside each bin. Whether the original proposal spans $15$ pixels or $500$ pixels, the pooled output is always $7 \times 7 \times C$, and gradients route backward cleanly to whichever feature-map cell supplied each bin's maximum.

## Worked Examples

**SPP vs. RoI Pooling output sizing.** Consider a region spanning $63 \times 63$ feature cells with $C$ channels:

- **SPP ($4 \times 4$, $2 \times 2$, $1 \times 1$ pyramid):** Produces $16 + 4 + 1 = 21$ spatial bins per channel, yielding a $21 C$-dimensional concatenated vector.
- **RoI Pooling ($7 \times 7$ single grid):** Divides $63 \times 63$ into $49$ bins of size $9 \times 9$ each, max-pooling every bin to produce a single $7 \times 7 \times C$ ($49 C $) tensor ready for the sibling fully connected heads.

**Smooth L1 vs. L2 gradient on a poorly aligned proposal.** Suppose a bounding-box residual error is $x = 10$:

- **Plain L2 loss:** $L_2(10) = 10^2 = 100$, with derivative $\frac{d L_2}{dx} = 2x = 20$ (grows linearly without bound).
- **Smooth L1 loss:** Since $\lvert 10 \rvert \ge 1$, $\text{smooth}_{L_1}(10) = 10 - 0.5 = 9.5$, with derivative $\frac{d}{dx}\text{smooth}_{L_1}(10) = +1$ (clamped).

Clamping gradients to $\pm 1$ for $\lvert x \rvert \ge 1$ keeps training stable even when coarse Selective Search proposals produce large coordinate residuals, while retaining smooth quadratic behavior ($0.5 x^2$, derivative $x $) near $x = 0$ for precise fine localization.

**Why external proposals dominate total Fast R-CNN runtime.** With VGG-16 Fast R-CNN taking $0.32\text{ s}$ on graphics processing unit (GPU) and Selective Search taking $2.0\text{ s}$ on CPU:

$$
T_{\text{total}} = 2.0\text{ s} + 0.32\text{ s} = 2.32\text{ s}, \qquad \frac{2.0}{2.32} \approx 86.2\%
$$

Over $86\%$ of wall-clock latency sits in Selective Search rather than the neural network itself.

## Practice Questions

**Q1.** What bottleneck did SPP-Net solve relative to R-CNN, and why could SPP-Net not easily fine-tune the CNN backbone?

> **Answer:** SPP-Net eliminated R-CNN's redundant per-region CNN forward passes by running the CNN once per full image and pooling region features from a shared map. However, because its training batches mixed regions from many different images, backpropagating through the multi-scale SPP layer into convolutional weights was inefficient and left the backbone largely frozen.

**Q2.** Write Fast R-CNN's multi-task loss function and explain the purpose of the indicator term $[u \ge 1]$.

> **Answer:** $L(p, u, t^u, v) = L_{\text{cls}}(p, u) + \lambda [u \ge 1] L_{\text{loc}}(t^u, v)$, where $L_{\text{cls}}$ is cross-entropy (log loss) and $L_{\text{loc}}$ is Smooth L1 loss. Because $u = 0$ denotes background, $[u \ge 1]$ zeroes out localization loss on background proposals so the regressor does not receive meaningless gradients for non-objects.

**Q3.** Why does Fast R-CNN use Smooth L1 loss instead of plain L2 loss for bounding-box regression?

> **Answer:** For large coordinate errors ($\lvert x \rvert \ge 1 $), L2's gradient ($2x $) grows unbounded and causes exploding gradients from noisy proposals, whereas Smooth L1 becomes linear ($\lvert x \rvert - 0.5 $) with gradient clamped to $\pm 1$. Near zero ($\lvert x \rvert < 1 $), Smooth L1 remains quadratic ($0.5 x^2 $), giving smooth convergence for nearly accurate boxes.

**Q4.** How do Fast R-CNN's training speed, test speed (excluding proposals), and accuracy compare to R-CNN on VGG-16?

> **Answer:** Fast R-CNN speeds up training by roughly $8.8\times$ ($9.5\text{ h}$ vs. $84\text{ h} $) and test time excluding proposals by roughly $146\times$ ($0.32\text{ s}$ vs. $47.0\text{ s}$ per image) while slightly improving PASCAL VOC 2007 mAP ($66.9\%$ vs. $66.0\% $).

**Q5.** After Fast R-CNN accelerates neural detection to $0.32\text{ s}$ per image, what becomes the dominant runtime bottleneck and what architecture addresses it?

> **Answer:** External CPU region-proposal generation (Selective Search at $\approx 2.0\text{ s}$ per image) consumes over $85\%$ of total runtime. Eliminating external proposals by introducing a learned, shared-feature Region Proposal Network (RPN) directly motivated Faster R-CNN.

---

# Normalization Layers - BatchNorm vs. LayerNorm vs. InstanceNorm vs. GroupNorm

> **Final exam weight:** Module 1, Pre-Midterm Deep Learning Foundations: **25% of the exam** (pre-midterm), the instructor's figure. Topic: Activations and CNN architectures, about **8.3% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M1 | phase=pre | topic="Activations and CNN architectures" | weight=25.0% -->

## Overview

Training deep neural networks is significantly accelerated and stabilized by normalizing intermediate activation tensors to have zero mean ($\mu = 0 $) and unit variance ($\sigma^2 = 1 $), followed by a learnable affine transformation ($\gamma \hat{x} + \beta $). However, for a 4D convolutional activation tensor of shape $[N, C, H, W]$ (where $N$ is batch size, $C$ is channels, $H$ is height, and $W$ is width), there are four fundamentally different ways to choose **which axes to average over** when computing $\mu$ and $\sigma^2$: **Batch Normalization (BN)**, **Layer Normalization (LN)**, **Instance Normalization (IN)**, and **Group Normalization (GN)**.

Understanding the exact normalization axes, batch-size dependencies, test-time behavior, and domain-specific extensions (**Synchronized BatchNorm** for multi-GPU training and **Adaptive Instance Normalization / AdaIN** for style transfer) is one of the highest-yield topics in deep learning system design.

## Key Concepts

### 1. The Unified Normalization Framework

Every standard normalization layer applies the same two-stage transformation to an input activation $x$:

$$\hat{x}_i = \frac{x_i - \mu_{S_i}}{\sqrt{\sigma_{S_i}^2 + \epsilon}}, \qquad y_i = \gamma \hat{x}_i + \beta$$

where $S_i$ is the **subset of tensor indices** over which the mean $\mu_{S_i}$ and variance $\sigma_{S_i}^2$ are computed, and $\gamma, \beta$ are learnable per-channel scale and shift parameters. The four core normalization methods differ strictly in how they define the index subset $S_i$ for a 4D tensor $x \in \mathbb{R}^{N \times C \times H \times W}$:

| Normalization Method | Computes $(\mu, \sigma^2)$ Across Axes | Number of $(\mu, \sigma^2)$ Pairs per Batch | Depends on Batch Size $N$? | Primary Domain / Use Case |
| :--- | :--- | :--- | :--- | :--- |
| **BatchNorm (BN)** | $(N, H, W)$ independently for each channel $C$ | $C$ | **Yes** (noisy/fails for small $N \le 4$) | Large-batch CNN image classification |
| **LayerNorm (LN)** | $(C, H, W)$ independently for each sample $N$ | $N$ | **No** (batch-independent) | Transformers, NLP, RNNs / sequence vectors |
| **InstanceNorm (IN)** | $(H, W)$ independently for each $(N, C)$ pair | $N \times C$ | **No** (batch-independent) | Neural Style Transfer, Image Generation / GANs |
| **GroupNorm (GN)** | $(C/G, H, W)$ independently for each $(N, \text{group } g)$ | $N \times G$ | **No** (batch-independent) | Small-batch vision (Faster/Mask R-CNN detection) |

---

### 2. Batch Normalization (BN) and Synchronized BatchNorm

- **Computation Scope:** For each channel $c \in \{1, \dots, C\}$, BN averages over all samples $n=1\dots N$ and all spatial locations $h=1\dots H, w=1\dots W$:

  $$\mu_c = \frac{1}{N H W} \sum_{n=1}^N \sum_{h=1}^H \sum_{w=1}^W x_{n,c,h,w}, \qquad \sigma_c^2 = \frac{1}{N H W} \sum_{n=1}^N \sum_{h=1}^H \sum_{w=1}^W (x_{n,c,h,w} - \mu_c)^2$$

- **Train vs. Test Time:** During training, BN uses the current mini-batch's $(\mu_c, \sigma_c^2)$ and updates a running exponential moving average (EMA). At **test time**, BN freezes and uses those **running averages** so single-sample inference ($N=1 $) is deterministic.
- **Small-Batch Failure Mode:** Because BN estimates population statistics from the current mini-batch, when the batch size $N$ is very small (e.g., $N = 1, 2, 4$ in memory-heavy object detection or segmentation), the batch mean and variance become noisy, inaccurate estimates, severely degrading training stability and test accuracy.
- **Synchronized Batch Normalization (SyncBN):** In large-scale multi-GPU distributed training, standard BN computes $(\mu_c, \sigma_c^2)$ separately on each GPU's local mini-batch shard (which may be only 2 images per GPU). **Synchronized BN** communicates and aggregates the mean and standard deviation **across all GPU workers** at every step, increasing the effective statistical batch size back to the global batch size.

### 3. Layer Normalization (LN)

- **Computation Scope:** For each individual sample $n \in \{1, \dots, N\}$, LN computes $\mu_n$ and $\sigma_n^2$ across **all channels $C$ and spatial dimensions $(H, W)$** (or across the feature dimension $D$ for sequence vectors $[N, L, D]$):

  $$\mu_n = \frac{1}{C H W} \sum_{c=1}^C \sum_{h=1}^H \sum_{w=1}^W x_{n,c,h,w}$$

- **Key Properties:** Statistics are **completely independent of the batch size $N$** (no cross-sample dependency), and the exact same formula is used at both training and test time without needing running averages.
- **Historical Context:** Originally introduced to handle vector-shaped outputs in **RNNs**, LN became ubiquitous when the **Transformer** paper (*Attention Is All You Need*) made it the standard normalization layer for NLP and sequence models.

### 4. Instance Normalization (IN) and Adaptive Instance Normalization (AdaIN)

- **Computation Scope:** For each sample $n$ and each channel $c$ independently, IN computes $\mu_{n,c}$ and $\sigma_{n,c}^2$ **only across the spatial dimensions $(H, W)$**:

  $$\mu_{n,c} = \frac{1}{H W} \sum_{h=1}^H \sum_{w=1}^W x_{n,c,h,w}$$

- **Why IN Excels at Style Transfer (and Not ImageNet Classification):** In natural images, the per-channel spatial mean and variance encode the visual **style / contrast / color tone** of an individual image. By normalizing each image and channel independently, IN strips away instance-specific contrast and allows its affine parameters $(\gamma, \beta)$ to shift the output image to a target style (*"The Missing Ingredient for Fast Stylization"*). Conversely, for standard ImageNet classification, IN performs worse than BN because discarding cross-sample batch statistics removes shared dataset-wide feature distribution cues that help class discrimination.
- **Adaptive Instance Normalization (AdaIN):** Instead of learning fixed affine parameters $(\gamma, \beta)$ for a single style, **AdaIN** takes a content feature map $x$ and an arbitrary style feature map $y$, normalizes $x$ across space, and scales/shifts it using the channel-wise spatial standard deviation $\sigma(y)$ and mean $\mu(y)$ of the style image $y$:

  $$\text{AdaIN}(x, y) = \sigma(y) \left( \frac{x - \mu(x)}{\sigma(x)} \right) + \mu(y)$$

  This aligns the channel-wise mean and variance of content $x$ to match style $y$ on the fly, enabling arbitrary real-time neural style transfer with a single network.

### 5. Group Normalization (GN) (Wu and He, 2018)

- **Computation Scope:** Divides the $C$ channels of each individual sample $n$ into $G$ groups (where $G$ is a user-defined hyperparameter, typically $G=32$), and computes $\mu_{n,g}$ and $\sigma_{n,g}^2$ across $(C/G, H, W)$ within each group $g$:
  - **Extreme Case $G = 1$:** All $C$ channels are in a single group $\implies$ **GN reduces to LayerNorm (LN)**.
  - **Extreme Case $G = C$:** Every individual channel is its own group of size $1 \implies$ **GN reduces to InstanceNorm (IN)**.
- **Why GN is Ideal for Small-Batch Vision:** Because GN computes statistics strictly within each individual sample (independent of batch size $N$), its accuracy remains completely stable across a wide range of batch sizes (e.g., $N=2$ per GPU in Faster R-CNN / Mask R-CNN object detection and video classification) where BatchNorm collapses.

### ELI5

Imagine you have a classroom of $N$ students (samples in a batch), and each student takes $C$ different subject exams (channels), where each exam has $H \times W$ questions (spatial pixels):

- **BatchNorm:** Grades each subject exam **on a curve across the whole class** ($N, H, W$ per subject $C$). Great when you have 64 students in the room, but unreliable if only 1 or 2 students show up.
- **LayerNorm:** Grades **each student against their own personal average** across all of their subjects ($C, H, W$ per student $N$). Works identically whether there is 1 student or 100 students in the room.
- **InstanceNorm:** Grades **each student's single subject exam in isolation** ($H, W$ per student $N$ and subject $C$), erasing whether a student wrote dark or light on that page (removing image style/contrast).
- **GroupNorm:** Splits a student's $C$ subjects into $G$ subject departments (e.g., STEM vs. Humanities) and normalizes within each department for that single student ($C/G, H, W$ per student $N$ and group $g$). No other students are needed.

## Worked Examples

### Example 1: Numerical Comparison of BatchNorm vs. LayerNorm on a 2D Batch

Suppose a mini-batch of $N = 2$ samples with $D = 4$ features ($[N=2, D=4] $) has activation matrix $X$ (assume $\gamma = 1, \beta = 0, \epsilon = 0$):

$$X = \begin{bmatrix}
2 & 4 & 6 & 8 \\
6 & 4 & 2 & 0
\end{bmatrix} \begin{array}{l}
\leftarrow \text{Sample 1} \\
\leftarrow \text{Sample 2}
\end{array}$$

#### Part A: Layer Normalization (Per Sample Across D = 4 Features, Row-Wise)

- **Sample 1 ($[2, 4, 6, 8] $):**

  $$\mu_1 = \frac{2 + 4 + 6 + 8}{4} = 5, \qquad \sigma_1^2 = \frac{(-3)^2 + (-1)^2 + 1^2 + 3^2}{4} = \frac{20}{4} = 5, \qquad \sigma_1 = \sqrt{5} \approx 2.236$$

  $$\text{LN}(X_{1,:}) = \left[\frac{-3}{\sqrt{5}}, \frac{-1}{\sqrt{5}}, \frac{1}{\sqrt{5}}, \frac{3}{\sqrt{5}}\right] \approx [-1.342, -0.447, 0.447, 1.342]$$

- **Sample 2 ($[6, 4, 2, 0] $):**

  $$\mu_2 = \frac{6 + 4 + 2 + 0}{4} = 3, \qquad \sigma_2^2 = \frac{3^2 + 1^2 + (-1)^2 + (-3)^2}{4} = 5, \qquad \sigma_2 = \sqrt{5} \approx 2.236$$

  $$\text{LN}(X_{2,:}) = \left[\frac{3}{\sqrt{5}}, \frac{1}{\sqrt{5}}, \frac{-1}{\sqrt{5}}, \frac{-3}{\sqrt{5}}\right] \approx [1.342, 0.447, -0.447, -1.342]$$

#### Part B: Batch Normalization (Per Feature Across N = 2 Samples, Column-Wise)

- **Feature 1 ($\text{col } 1 = [2, 6]^T $):** $\mu_{\text{col }1} = 4, \sigma_{\text{col }1} = 2 \implies \hat{X}_{:,1} = [-1, +1]^T$
- **Feature 2 ($\text{col } 2 = [4, 4]^T $):** $\mu_{\text{col }2} = 4, \sigma_{\text{col }2} = 0 \implies \hat{X}_{:,2} = [0, 0]^T$
- **Feature 3 ($\text{col } 3 = [6, 2]^T $):** $\mu_{\text{col }3} = 4, \sigma_{\text{col }3} = 2 \implies \hat{X}_{:,3} = [+1, -1]^T$
- **Feature 4 ($\text{col } 4 = [8, 0]^T $):** $\mu_{\text{col }4} = 4, \sigma_{\text{col }4} = 4 \implies \hat{X}_{:,4} = [+1, -1]^T$

Notice how completely different the normalized outputs are: LN normalizes each row independently of other rows, whereas BN normalizes each column across the rows.

### Example 2: Shape of Mean and Variance Statistics for a 4D Tensor

Given an activation tensor of shape $[N=8, C=64, H=32, W=32]$:

1. **BatchNorm:** Computes 1 mean and 1 variance per channel across $8 \times 32 \times 32 = 8{,}192$ elements $\implies \mu, \sigma^2$ have shape **$[64]$** (64 pairs).
2. **LayerNorm:** Computes 1 mean and 1 variance per sample across $64 \times 32 \times 32 = 65{,}536$ elements $\implies \mu, \sigma^2$ have shape **$[8]$** (8 pairs).
3. **InstanceNorm:** Computes 1 mean and 1 variance per $(n, c)$ pair across $32 \times 32 = 1{,}024$ elements $\implies \mu, \sigma^2$ have shape **$[8, 64]$** (512 pairs).
4. **GroupNorm (with $G = 16$ groups of $C/G = 4$ channels each):** Computes 1 mean and 1 variance per $(n, g)$ pair across $4 \times 32 \times 32 = 4{,}096$ elements $\implies \mu, \sigma^2$ have shape **$[8, 16]$** (128 pairs).

## Practice Questions

**Q1.** For a 4D convolutional feature tensor of shape $[N, C, H, W]$, state the exact axes across which BatchNorm, LayerNorm, InstanceNorm, and GroupNorm compute their mean and variance statistics.

> **Answer:**
>
> - **BatchNorm (BN):** Across $(N, H, W)$ independently for each channel $C$.
> - **LayerNorm (LN):** Across $(C, H, W)$ independently for each sample $N$.
> - **InstanceNorm (IN):** Across $(H, W)$ independently for each sample $N$ and channel $C$.
> - **GroupNorm (GN):** Across $(C/G, H, W)$ independently for each sample $N$ and channel group $g \in \{1, \dots, G\}$.

**Q2.** Why does Batch Normalization fail when the training batch size $N$ is very small (e.g., $N = 2$), and how do Synchronized BatchNorm and GroupNorm each address this problem under different hardware constraints?

> **Answer:** BatchNorm estimates the mean and variance of each channel directly from the current mini-batch; when $N = 2$, the sample size is too small to accurately represent the true population distribution, introducing severe statistical noise that destabilizes training and corrupts running averages.
>
> - **If multiple GPUs are available:** **Synchronized BatchNorm (SyncBN)** communicates and averages the mean and variance across all GPU workers at each step, restoring a large effective statistical batch size across the cluster.
> - **If only a single GPU with small batch size is available:** **GroupNorm (GN)** computes statistics within groups of channels inside each individual sample independently of the batch dimension $N$, so its accuracy remains stable even at $N = 1$ or $N = 2$.

**Q3.** Explain what Adaptive Instance Normalization (AdaIN) computes, write its formula for content activation $x$ and style activation $y$, and explain why InstanceNorm/AdaIN are well-suited for style transfer but poorly suited for ImageNet classification.

> **Answer:** AdaIN transfers visual style by normalizing the spatial statistics of a content image's feature map $x$ and scaling/shifting it to match the channel-wise spatial mean $\mu(y)$ and standard deviation $\sigma(y)$ of a style image's feature map $y$:
>
> $$\text{AdaIN}(x, y) = \sigma(y) \left( \frac{x - \mu(x)}{\sigma(x)} \right) + \mu(y)$$
>
> Because per-channel spatial mean and variance capture the contrast and texture "style" of an individual image, normalizing per-sample per-channel (IN/AdaIN) makes it easy to erase or swap image styles. However, in ImageNet classification, normalizing each image/channel in isolation discards global cross-sample activation magnitudes that help distinguish object classes across the dataset, making BN or GN superior for classification.

**Q4.** Show how Group Normalization (GN) mathematically bridges Layer Normalization (LN) and Instance Normalization (IN) as its group count hyperparameter $G$ varies.

> **Answer:** Group Normalization partitions the $C$ channels of a sample into $G$ groups of $C/G$ channels each and normalizes over $(C/G, H, W)$:
>
> - When **$G = 1$**, all $C$ channels belong to a single group ($C/1 = C $), so GN normalizes across $(C, H, W)$ per sample, which is identical to **Layer Normalization (LN)**.
> - When **$G = C$**, each group contains only $C/C = 1$ channel, so GN normalizes across $(H, W)$ per channel per sample, which is identical to **Instance Normalization (IN)**.

**Q5.** Why is Layer Normalization preferred over Batch Normalization in Recurrent Neural Networks (RNNs) and Transformers?

> **Answer:** Sequence models (RNNs and Transformers) process variable-length sequences and frequently run autoregressive inference or fine-tuning with small batch sizes (including $N = 1$). BatchNorm struggles with variable sequence lengths, requires separate per-step running statistics in RNNs, and degrades at small batch sizes. LayerNorm normalizes across the feature/channel dimension independently for each individual token/sample, making it completely invariant to batch size and identical between training and test time.

---

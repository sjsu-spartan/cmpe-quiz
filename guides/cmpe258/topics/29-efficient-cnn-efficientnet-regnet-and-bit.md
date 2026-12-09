# Efficient-CNN Architecture Zoo - EfficientNet, RegNet, and BiT

> **Final exam weight:** Module 1, Pre-Midterm Deep Learning Foundations: **25% of the exam** (pre-midterm), the instructor's figure. Topic: Activations and CNN architectures, about **8.3% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M1 | phase=pre | topic="Activations and CNN architectures" | weight=25.0% -->

## Overview

As convolutional neural networks matured beyond hand-crafted single architectures, three complementary paradigms emerged for scaling and transferring visual representations:

1. **EfficientNet** (Tan and Le, 2019) asks how to systematically scale up a baseline mobile-sized CNN. Instead of arbitrarily increasing only network depth, only channel width, or only input image resolution, EfficientNet introduces **compound scaling**, which uniformly scales all three dimensions using a single compound coefficient $\phi$.
2. **RegNet** (Radosavovic et al., 2020, *"Designing Network Design Spaces"*) shifts the research focus from finding a single optimal network via neural architecture search (NAS) to designing parameterized **populations of networks** (design spaces). By progressively simplifying the design space, the authors discover that the widths and depths of effective networks follow a **quantized linear function**, producing simple, regular networks that outperform EfficientNet while running up to $5\times$ faster on GPUs.
3. **BiT / Big Transfer** (Kolesnikov et al., 2020) revisits large-scale supervised pre-training followed by downstream fine-tuning, showing that a clean pre-training and transfer recipe achieves strong performance across diverse target tasks even with as little as 1 labeled example per class.

---

## Key Concepts

### 1. EfficientNet and Compound Scaling

When scaling up a baseline ConvNet to use more compute, prior work typically scaled only a single dimension:

- **Depth scaling ($d $):** Deeper networks capture richer, more complex features across larger receptive fields, but very deep networks become harder to train due to vanishing gradients.
- **Width scaling ($w $):** Wider networks capture more fine-grained features and are easier to train, but extremely wide, shallow networks struggle to capture high-level semantics.
- **Resolution scaling ($r $):** Higher-resolution input images provide finer spatial detail, but accuracy gains saturate unless network depth and width also increase to process the larger receptive fields and additional pixels.

**Premise of Compound Scaling:** Depth, width, and resolution are not independent. Higher resolution requires greater depth (to increase the receptive field proportionally to the object size in pixels) and greater width (to capture more fine-grained patterns). EfficientNet couples all three dimensions using a single user-specified **compound coefficient** $\phi$:

$$\begin{aligned}
\text{depth: } d &= \alpha^\phi \\
\text{width: } w &= \beta^\phi \\
\text{resolution: } r &= \gamma^\phi \\
\text{subject to } \alpha \cdot \beta^2 \cdot \gamma^2 &\approx 2, \quad \alpha \ge 1, \beta \ge 1, \gamma \ge 1
\end{aligned}$$

Because doubling network depth doubles FLOPs ($\propto d $), while doubling width or resolution quadruples FLOPs ($\propto w^2, r^2 $), the constraint $\alpha \cdot \beta^2 \cdot \gamma^2 \approx 2$ ensures that total FLOPs scale by approximately $2^\phi$.

**EfficientNet-B0 Baseline Architecture:**

- Built from the **inverted bottleneck residual blocks (MBConv)** of MobileNetV2, augmented with **Squeeze-and-Excitation (SE)** channel-attention blocks.
- Fixed constants $(\alpha, \beta, \gamma)$ are found via a small grid search on B0, then $\phi$ is scaled up to produce EfficientNet-B1 through B7.

### 2. RegNet: Designing Network Design Spaces

Instead of searching for one single hand-tuned or NAS-discovered network instance, RegNet explores **design spaces** (parameterized populations of model configurations) to uncover general design principles that hold across compute regimes:

- **Quantized Linear Parameterization:** The core structural discovery of RegNet is that the stage widths and depths of effective networks can be explained by a **quantized linear function** (starting from an initial width $w_0$ with linear slope $w_a$, then quantizing widths into discrete stage steps).
- **The RegNet X Block:** Based on the standard residual bottleneck block with **group convolution**. Each X block consists of:
  1. $1 \times 1$ convolution (+ BatchNorm + ReLU)
  2. $3 \times 3$ **group convolution** (+ BatchNorm + ReLU)
  3. Final $1 \times 1$ convolution (+ BatchNorm), added to the residual shortcut followed by ReLU.
  (When stride $= 1$, the identity shortcut is used; when stride $= 2$, a $1 \times 1$ stride-2 projection shortcut downsamples spatially.)
- **RegNet Naming Convention (`regnet_{x|y}_{flops}`):**
  - `x` $\to$ **RegNetX**: uses the standard X block (residual bottleneck with $3 \times 3$ group convolution).
  - `y` $\to$ **RegNetY**: adds **Squeeze-and-Excitation (SE)** blocks for channel attention on top of the X block.
  - `{flops}` $\to$ approximate compute budget in GFLOPs (e.g., `400mf` $\approx 0.4$ GFLOPs, `8gf` $\approx 8$ GFLOPs, `16gf` $\approx 16$ GFLOPs).
- **Performance and Real-World Deployment:** RegNet models outperform comparable EfficientNet models while running up to **$5\times$ faster on GPUs** (because depthwise separable convolutions in EfficientNet have low arithmetic intensity on GPU hardware compared to regular group convolutions). Tesla's Autopilot team adopted RegNet backbones for self-driving perception networks.

### 3. BiT (Big Transfer)

**Big Transfer (BiT)** revisits the classical paradigm of supervised pre-training on massive datasets followed by lightweight fine-tuning on downstream target tasks:

- **Model / Dataset Variants:**
  - **BiT-S:** Pre-trained on standard ILSVRC-2012 (ImageNet-1k, $1.28\text{M}$ images).
  - **BiT-M:** Pre-trained on the public **ImageNet-21k** dataset ($14\text{M}$ images, $21\text{k}$ classes), attaining marked improvements over ILSVRC-2012 pre-training.
  - **BiT-L:** Pre-trained on a larger-scale dataset (JFT-300M), achieving state-of-the-art performance across many downstream benchmarks.
- **Few-Shot Transfer Effectiveness:** BiT transfers effectively across datasets ranging from $1\text{M}$ total examples down to **1 example per class**, demonstrating that scaling up supervised pre-training with a clean transfer recipe eliminates the need for complex task-specific hyperparameter tuning.

### 4. Cross-Architecture Zoo Summary

| Architecture | Defining Mechanism (One-Line Idea) |
| :--- | :--- |
| **ResNeXt** | Introduces **cardinality** (parallel uniform convolutional branches / grouped convolutions) as a third dimension alongside depth and width. |
| **SqueezeNet** | Uses **Fire modules** ($1 \times 1$ squeeze layer + mixed $1 \times 1$ and $3 \times 3$ expand layer) to achieve AlexNet-level accuracy with $50\times$ fewer parameters ($<0.5\text{ MB} $). |
| **DenseNet** | Connects each layer to every subsequent layer via **feature concatenation** (rather than addition), maximizing feature reuse. |
| **SE-Net** | Adaptively reweights channel-wise feature responses via a **Squeeze-and-Excitation** global-pooling and gating block. |
| **MobileNetV1** | Replaces standard convolutions with **Depthwise Separable Convolutions** (depthwise $3 \times 3$ + pointwise $1 \times 1$) to cut parameters ($\sim 3.3\text{M} $). |
| **MobileNetV2** | Introduces **inverted residuals** (narrow $\to$ wide $\to$ narrow), **linear bottlenecks**, and **ReLU6** for mobile fixed-point inference. |
| **EfficientNet** | Uniformly scales **depth, width, and resolution** together via a single **compound coefficient** on top of MBConv + SE blocks. |
| **RegNet** | Parameterizes network design spaces via a **quantized linear function** of widths/depths using group-convolutional bottleneck blocks (X/Y), running up to $5\times$ faster than EfficientNet on GPUs. |
| **BiT** | Scales up **supervised pre-training** (e.g., ImageNet-21k in BiT-M) with a simple fine-tuning recipe that excels even at 1 example per class. |

### ELI5

Imagine building a camera system to spot tiny birds in a forest:

- **Single-dimension scaling** is like buying a 100-megapixel sensor (resolution) while keeping a tiny, weak lens (depth) and a slow processor (width). One bottleneck ruins the whole upgrade. **EfficientNet** upgrades the sensor, lens, and processor in balanced lockstep (**compound scaling**).
- **RegNet** says: instead of spending thousands of hours custom-building one exotic race car that is hard to manufacture on an assembly line (like NAS models on GPUs), write a simple mathematical rulebook (**design space** with a quantized linear curve) that stamps out clean, regular engines (`RegNetX` and `RegNetY`) that run $5\times$ faster on standard GPU hardware.
- **Big Transfer (BiT)** says: instead of teaching a student from scratch every time a new subject comes up, give a huge model a massive general education first (ImageNet-21k or JFT-300M); then it can master a brand-new visual task after seeing just **one single example per class**.

---

## Worked Examples

### Example 1: EfficientNet Compound Scaling FLOP Budget Calculation

**Given:**

- Baseline network (EfficientNet-B0) costs $0.39\text{ GFLOPs}$.
- Compound scaling constants found via grid search: $\alpha = 1.2$ (depth), $\beta = 1.1$ (width), $\gamma = 1.15$ (resolution).
- User chooses compound coefficient $\phi = 2$.

**Step 1: Verify the single-step FLOP multiplier ($\phi = 1 $)**

$$\alpha \cdot \beta^2 \cdot \gamma^2 = 1.2 \times (1.1)^2 \times (1.15)^2 = 1.2 \times 1.21 \times 1.3225 \approx 1.92 \approx 2$$

**Step 2: Compute Depth, Width, and Resolution multipliers for $\phi = 2$**

- Depth multiplier: $d = \alpha^2 = 1.2^2 = 1.44$ ($44\%$ more layers)
- Width multiplier: $w = \beta^2 = 1.1^2 = 1.21$ ($21\%$ more channels per layer)
- Resolution multiplier: $r = \gamma^2 = 1.15^2 \approx 1.32$ (input resolution scales from $224 \times 224$ to $\approx 296 \times 296$)

**Step 3: Estimate total FLOPs at $\phi = 2$**

$$\text{FLOPs}(\phi=2) \approx 0.39 \times (\alpha \cdot \beta^2 \cdot \gamma^2)^2 = 0.39 \times (1.92)^2 \approx 0.39 \times 3.69 \approx 1.44\text{ GFLOPs}$$

---

### Example 2: Decoding RegNet Model Identifiers

**Task:** Decode the architecture and compute targets for `regnet_x_400mf`, `regnet_y_8gf`, and `regnet_y_16gf`.

| Model Name | Variant (`X` vs. `Y`) | Block Structure | Approximate FLOP Budget |
| :--- | :--- | :--- | :--- |
| `regnet_x_400mf` | **RegNetX** (no SE) | $1 \times 1$ conv $\to$ $3 \times 3$ group conv $\to$ $1 \times 1$ conv | $400\text{ MFLOPs} = 0.4\text{ GFLOPs}$ (mobile/edge regime) |
| `regnet_y_8gf` | **RegNetY** (adds SE channel attention) | RegNetX block + Squeeze-and-Excitation block | $\approx 8\text{ GFLOPs}$ (standard server regime) |
| `regnet_y_16gf` | **RegNetY** (adds SE channel attention) | RegNetX block + Squeeze-and-Excitation block | $\approx 16\text{ GFLOPs}$ (high-accuracy server regime) |

---

## Practice Questions

**Q1.** What is the central premise of EfficientNet's compound scaling method, and what are the base building blocks of EfficientNet-B0?

> **Answer:**
> EfficientNet's compound scaling method is built on the premise that network depth, channel width, and input image resolution interact with one another, so scaling all three dimensions uniformly in fixed proportions using a single compound coefficient achieves a much better accuracy-efficiency tradeoff than scaling only one dimension in isolation. The baseline EfficientNet-B0 architecture uses the **inverted bottleneck residual blocks** of MobileNetV2 combined with **Squeeze-and-Excitation (SE)** blocks.

**Q2.** How does the research objective of RegNet (*"Designing Network Design Spaces"*) differ from traditional manual architecture design or single-instance Neural Architecture Search (NAS), and what pattern did the authors discover for effective network widths and depths?

> **Answer:**
> Instead of hand-designing or searching for a single optimal network instance for one specific hardware setting, RegNet defines and explores entire parameterized **design spaces** (populations of simple, regular networks) to extract general design principles that generalize across settings. The authors discovered that the widths and depths of effective networks can be explained by a **quantized linear function**.

**Q3.** Describe the internal structure of a RegNet "X block," explain how `RegNetY` differs from `RegNetX`, and interpret the model name `regnet_y_16gf`.

> **Answer:**
> The RegNet **X block** is a residual bottleneck block that applies a $1 \times 1$ convolution, followed by a **$3 \times 3$ group convolution**, followed by a final $1 \times 1$ convolution (each with BatchNorm and ReLU), summed with a residual shortcut connection. **RegNetY** extends RegNetX by adding **Squeeze-and-Excitation (SE)** blocks for channel attention. In `regnet_y_16gf`, `y` denotes the RegNetY variant (with SE blocks) and `16gf` specifies an approximate computational budget of $16\text{ GFLOPs}$.

**Q4.** How does RegNet compare to EfficientNet in terms of GPU speed and accuracy, and what real-world autonomous system adopted RegNet?

> **Answer:**
> RegNet models have been shown to outperform comparable EfficientNet models while running up to **$5\times$ faster on GPUs**. In real-world production, **Tesla's Autopilot team** incorporated RegNet architectures to improve the performance and efficiency of their self-driving neural networks.

**Q5.** Summarize the Big Transfer (BiT) recipe, distinguish between BiT-M and BiT-L, and state how little downstream labeled data BiT needs to remain effective.

> **Answer:**
> Big Transfer (BiT) revisits and scales up the paradigm of supervised pre-training on large datasets followed by fine-tuning on a downstream target task using a clean, simple transfer recipe. **BiT-M** is pre-trained on the public **ImageNet-21k** dataset (significantly outperforming standard ILSVRC-2012 pre-training), while **BiT-L** is trained on an even larger dataset to achieve state-of-the-art performance across diverse benchmarks. BiT is surprisingly effective even when downstream training sets contain as little as **1 labeled example per class**.

---

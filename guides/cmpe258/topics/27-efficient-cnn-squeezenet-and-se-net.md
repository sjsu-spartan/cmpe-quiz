# Efficient-CNN Architecture Zoo - SqueezeNet and Squeeze-and-Excitation (SE-Net)

> **Final exam weight:** Module 1, Pre-Midterm Deep Learning Foundations: **25% of the exam** (pre-midterm), the instructor's figure. Topic: Activations and CNN architectures, about **8.3% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M1 | phase=pre | topic="Activations and CNN architectures" | weight=25.0% -->

## Overview

As Convolutional Neural Networks moved from academic benchmarks into resource-constrained mobile, embedded, and high-precision production systems, two distinct efficiency questions emerged:

1. **Model Compression (SqueezeNet, Iandola et al., 2016):** Can we achieve AlexNet-level ImageNet accuracy with **$\mathbf{50\times}$ fewer parameters** and a model size under **$0.5\text{ MB}$**?
2. **Channel-Wise Attention (Squeeze-and-Excitation Networks / SE-Net, Hu et al., 2017):** Standard convolutions treat all output channels equally when aggregating spatial features. Can we add a lightweight, content-aware module that **adaptively re-weights each channel** based on its global importance, winning the final ILSVRC 2017 classification competition with a record **$2.3\%$ top-5 error**?

Although both architectures include the word "Squeeze" in their names, they operate at different levels: **SqueezeNet** is a standalone ultra-compact CNN built from **Fire Modules** ($1 \times 1$ squeeze convolutions feeding mixed $1 \times 1$ and $3 \times 3$ expand convolutions), whereas **SE-Net** introduces a plug-and-play **Squeeze-and-Excitation block** ($F_{\text{sq}}$ global spatial pooling $\to F_{\text{ex}}$ two-layer bottleneck gating $\to F_{\text{scale}}$ channel scaling) that can be inserted into any backbone (such as ResNet, ResNeXt, or Inception).

## Key Concepts

### 1. SqueezeNet: AlexNet Accuracy with 50x Fewer Parameters (<0.5 MB)

The headline achievement of **SqueezeNet** is matching **AlexNet-level accuracy** on ImageNet while using **$50\times$ fewer parameters** ($\sim 1.2\text{M}$ parameters vs. AlexNet's $\sim 60\text{M}$, and compressible to **$<0.5\text{ MB}$** with deep compression). SqueezeNet achieves this via **Three Core Architectural Design Strategies**:

1. **Strategy 1: Replace $3 \times 3$ filters with $1 \times 1$ filters:**
   Because a $1 \times 1$ filter has **$9\times$ fewer parameters** than a $3 \times 3$ filter ($1 \times 1 \times C = C$ vs. $3 \times 3 \times C = 9C$), replacing the majority of $3 \times 3$ filters with $1 \times 1$ filters directly slashes parameter count.
2. **Strategy 2: Decrease the number of input channels to $3 \times 3$ filters:**
   The total number of parameters in a layer of $3 \times 3$ filters is $(\text{number of input channels}) \times (\text{number of filters}) \times (3 \times 3)$. To keep this product small, SqueezeNet uses **$1 \times 1$ "squeeze" layers** to compress the number of input channels before they reach any $3 \times 3$ filters.
3. **Strategy 3: Downsample late in the network so that convolution layers have large activation maps:**
   While Strategies 1 and 2 reduce parameters, **Strategy 3** preserves **accuracy**: by delaying spatial downsampling (stride $>1$ or pooling) until later in the network, earlier and middle convolutional layers operate on larger spatial activation maps, preserving richer spatial information and improving classification accuracy for a fixed parameter budget.

### 2. The "Fire Module" (Building Block of SqueezeNet)

The basic building block of SqueezeNet is the **Fire Module**, which consists of two consecutive stages:

1. **A "Squeeze" Convolution Layer:** Contains **only $1 \times 1$ convolution filters** (with hyperparameter **$s_{1\times 1}$** specifying the number of $1 \times 1$ squeeze filters), followed by ReLU.
2. **An "Expand" Layer:** Receives the output of the squeeze layer and feeds it into a parallel mix of **$1 \times 1$ convolution filters** (hyperparameter **$e_{1\times 1}$**) and **$3 \times 3$ convolution filters** (hyperparameter **$e_{3\times 3}$**, padded by 1), followed by ReLU and depth-concatenation of the $e_{1\times 1}$ and $e_{3\times 3}$ outputs.

- **Three Tunable Hyperparameters of a Fire Module:** **$s_{1\times 1}$**, **$e_{1\times 1}$**, and **$e_{3\times 3}$**. To satisfy Strategy 2 (fewer input channels to $3 \times 3$ filters), SqueezeNet always sets **$s_{1\times 1} < (e_{1\times 1} + e_{3\times 3})$**.
- **Bypass Connections Inspired by ResNet:** SqueezeNet also defines macroarchitecture variants with **simple bypass** (identity) and **complex bypass** ($1 \times 1$ conv shortcut) connections across Fire modules, directly inspired by **ResNet** skip connections to improve gradient flow and accuracy.

---

### 3. Squeeze-and-Excitation Networks (SE-Net, Hu et al., 2017)

In a standard convolutional layer, every output channel is produced by summing across all input channels with learned spatial filters, but once the $C$-channel output feature map $U \in \mathbb{R}^{H \times W \times C}$ is formed, the network treats all $C$ channels with equal weight when passing them to the next layer.

**SE-Net** introduces a **content-aware channel attention mechanism** that adaptively weights each channel based on global context via three sequential steps:

1. **Squeeze ($F_{\text{sq}}$, Global Information Embedding):**
   To give the module a global understanding of each channel across the entire spatial field, $F_{\text{sq}}(\cdot)$ squeezes each channel's $H \times W$ spatial feature map down to a **single numeric value** via **Global Average Pooling**:

   $$z_c = F_{\text{sq}}(u_c) = \frac{1}{H \times W} \sum_{i=1}^{H} \sum_{j=1}^{W} u_c(i, j), \qquad z \in \mathbb{R}^{1 \times 1 \times C}$$

   This transforms the feature volume from shape $H \times W \times C$ into a global channel descriptor vector of shape **$1 \times 1 \times C$**.

2. **Excitation ($F_{\text{ex}}$, Adaptive Recalibration via Two-Layer Bottleneck MLP):**
   The squeezed descriptor vector $z \in \mathbb{R}^C$ is fed through a small **two-layer neural network** (a bottleneck MLP with reduction ratio $r$, e.g., $C \to C/r$ with ReLU, followed by $C/r \to C$ with a Sigmoid gate $\sigma$) to capture non-linear cross-channel dependencies and output a vector of $C$ per-channel weights $s \in (0, 1)^C$:

   $$s = F_{\text{ex}}(z, W) = \sigma\left(W_2 \, \text{ReLU}(W_1 z)\right), \qquad s \in \mathbb{R}^{1 \times 1 \times C}$$

3. **Scale ($F_{\text{scale}}$, Channel-Wise Feature Re-Weighting):**
   The learned excitation scalars $s_1, s_2, \dots, s_C$ are used as weights on the original feature maps $U$, multiplying each channel $u_c \in \mathbb{R}^{H \times W}$ by its corresponding scalar importance weight $s_c$:

   $$\tilde{x}_c = F_{\text{scale}}(u_c, s_c) = s_c \cdot u_c, \qquad \tilde{X} \in \mathbb{R}^{H \times W \times C}$$

   Channels useful for the current input image are excited ($s_c \approx 1 $), while irrelevant channels are suppressed ($s_c \approx 0 $).

### 4. Historical ILSVRC Top-5 Error Progression (2012 to 2017)

Across the ImageNet ILSVRC classification competitions from 2012 to 2017, top-5 error dropped steadily:

- **AlexNet (2012, 8 layers):** $15.3\%$ (or $16.4\%$ single-model) top-5 error
- **VGG (2014, 19 layers):** $7.3\%$ top-5 error
- **GoogLeNet (2014, 22 layers):** $6.7\%$ top-5 error
- **ResNet (2015, 152 layers):** $3.57\%$ ($\approx 3.6\% $) top-5 error
- **SE-Net (Hu et al., 2017):** **$2.3\%$ top-5 error** (winning the final ILSVRC ImageNet classification competition).

### ELI5

- **SqueezeNet Fire Module:** Imagine moving a crowd of people from one wide hall to another. Instead of building 9-lane highways ($3 \times 3$ filters) everywhere, you funnel everyone through a narrow single-file doorway (**$1 \times 1$ Squeeze layer**, $s_{1\times 1}$) and then let them spread out into two rooms: a lightweight $1 \times 1$ room ($e_{1\times 1} $) and a $3 \times 3$ room ($e_{3\times 3} $) (**Expand layer**). You get the same crowd capacity as AlexNet in a building $50\times$ smaller ($<0.5\text{ MB} $).
- **SE-Net (Squeeze-and-Excitation):** Imagine a recording studio mixing desk with $C = 64$ audio tracks (channels). A normal CNN plays all 64 tracks at fixed volume. An **SE block** listens to the average volume of each track across the whole song (**Squeeze** to $1 \times 1 \times C$), runs those 64 summary numbers through a tiny 2-layer brain (**Excitation**) to decide which instruments matter for this specific song (e.g., boost vocals and guitar, mute sleigh bells), and adjusts the 64 volume sliders (**Scale**) accordingly.

## Worked Examples

### Example 1: Parameter Count of a SqueezeNet Fire Module vs. Standard 3x3 Layer

Suppose an input feature map has $C_{\text{in}} = 128$ channels, and we want an output feature map with $C_{\text{out}} = 128$ channels.

1. **Standard $3 \times 3$ Convolutional Layer ($128 \to 128 $):**

   $$N_{\text{std}} = 3 \times 3 \times 128 \times 128 = \mathbf{147{,}456\text{ weights}}$$

2. **SqueezeNet Fire Module with $s_{1\times 1} = 16$, $e_{1\times 1} = 64$, and $e_{3\times 3} = 64$:**
   - **Squeeze layer ($128 \to 16$ via $1 \times 1$ filters):**

     $$N_{\text{squeeze}} = 1 \times 1 \times 128 \times 16 = 2{,}048\text{ weights}$$

   - **Expand $1 \times 1$ branch ($16 \to 64$ via $1 \times 1$ filters):**

     $$N_{e_{1\times 1}} = 1 \times 1 \times 16 \times 64 = 1{,}024\text{ weights}$$

   - **Expand $3 \times 3$ branch ($16 \to 64$ via $3 \times 3$ filters):**

     $$N_{e_{3\times 3}} = 3 \times 3 \times 16 \times 64 = 9{,}216\text{ weights}$$

   - **Total Fire Module Weights (Concatenated output depth $= 64 + 64 = 128$ channels):**

     $$N_{\text{Fire}} = 2{,}048 + 1{,}024 + 9{,}216 = \mathbf{12{,}288\text{ weights}}$$

- **Comparison:** The Fire Module produces the exact same $128$-channel output depth using **$\frac{147{,}456}{12{,}288} = 12\times$ fewer parameters**.

### Example 2: Tracing Tensor Shapes Through an SE-Net Block

Suppose a convolutional residual block produces a feature map $U$ of shape **$[H=32, W=32, C=256]$**, and we attach an **SE block** with bottleneck reduction ratio $r = 16$ (so intermediate hidden size is $C / r = 256 / 16 = 16$):

1. **Input Feature Map $U$:** Shape **$32 \times 32 \times 256$**.
2. **Step 1, Squeeze ($F_{\text{sq}}$, Global Average Pooling across $32 \times 32$):**

   $$z = F_{\text{sq}}(U) \implies \text{Shape: } \mathbf{1 \times 1 \times 256}$$

3. **Step 2, Excitation ($F_{\text{ex}}$, Two-Layer Bottleneck MLP):**
   - First linear / $1 \times 1$ layer $W_1 \in \mathbb{R}^{16 \times 256}$ + ReLU: projects $1 \times 1 \times 256 \to \mathbf{1 \times 1 \times 16}$.
   - Second linear / $1 \times 1$ layer $W_2 \in \mathbb{R}^{256 \times 16}$ + Sigmoid $\sigma$: projects $1 \times 1 \times 16 \to \mathbf{1 \times 1 \times 256}$ (producing channel weights $s \in (0, 1)^{256}$).
   - *Additional parameters added by SE block:* $2 \times (256 \times 16) = 8{,}192$ weights (small overhead).
4. **Step 3, Scale ($F_{\text{scale}}$, Channel-wise multiplication):**

   $$\tilde{X} = F_{\text{scale}}(U, s) = s \odot_C U \implies \text{Shape: } \mathbf{32 \times 32 \times 256}$$

## Practice Questions

**Q1.** State SqueezeNet's headline achievement (compared to AlexNet) and list the three architectural design strategies it uses to achieve that result.

> **Answer:** SqueezeNet achieves **AlexNet-level accuracy** on ImageNet with **$50\times$ fewer parameters** and a model size under **$0.5\text{ MB}$**. Its three design strategies are:
>
> 1. **Strategy 1:** Replace $3 \times 3$ filters with $1 \times 1$ filters wherever possible ($9\times$ fewer parameters per filter).
> 2. **Strategy 2:** Decrease the number of input channels to $3 \times 3$ filters using $1 \times 1$ squeeze layers.
> 3. **Strategy 3:** Downsample **late** in the network so that convolutional layers operate on large spatial activation maps, which preserves spatial information and improves accuracy.

**Q2.** Describe the internal structure of SqueezeNet's "Fire Module," define its three tunable hyperparameters ($s_{1\times 1}, e_{1\times 1}, e_{3\times 3} $), and state the inequality relationship maintained between them.

> **Answer:** A Fire Module consists of a **squeeze** convolutional layer containing only $1 \times 1$ filters, which feeds into an **expand** layer containing a parallel mix of $1 \times 1$ and $3 \times 3$ convolutional filters (whose outputs are concatenated along the channel dimension). Its three tunable hyperparameters are:
>
> - **$s_{1\times 1}$:** Number of $1 \times 1$ filters in the squeeze layer.
> - **$e_{1\times 1}$:** Number of $1 \times 1$ filters in the expand layer.
> - **$e_{3\times 3}$:** Number of $3 \times 3$ filters in the expand layer.
>
> To limit the number of input channels reaching the $3 \times 3$ filters (Strategy 2), SqueezeNet sets $s_{1\times 1} < (e_{1\times 1} + e_{3\times 3})$.

**Q3.** Explain the three sequential operations ($F_{\text{sq}}, F_{\text{ex}}, F_{\text{scale}} $) of a Squeeze-and-Excitation (SE-Net) block on an input feature map $U \in \mathbb{R}^{H \times W \times C}$, including the tensor shape after each operation.

> **Answer:**
>
> 1. **Squeeze ($F_{\text{sq}} $):** Aggregates global spatial information across each channel's $H \times W$ grid into a single scalar per channel via Global Average Pooling, changing the tensor shape from $H \times W \times C$ to **$1 \times 1 \times C$**.
> 2. **Excitation ($F_{\text{ex}} $):** Passes the $1 \times 1 \times C$ descriptor vector through a small two-layer bottleneck neural network ($C \to C/r$ with ReLU $\to C$ with Sigmoid) to learn adaptive per-channel importance weights, outputting a scaling vector of shape **$1 \times 1 \times C$**.
> 3. **Scale ($F_{\text{scale}} $):** Multiplies each channel of the original feature map $U$ ($H \times W \times C $) by its corresponding learned scalar weight from the $1 \times 1 \times C$ excitation vector, producing a re-weighted output feature map of shape **$H \times W \times C$**.

**Q4.** Do not confuse the names: explain the fundamental difference between the "squeeze" in **SqueezeNet** and the "squeeze" in **Squeeze-and-Excitation (SE-Net)**.

> **Answer:**
>
> - In **SqueezeNet**, the "squeeze" layer is a **$1 \times 1$ convolutional layer** inside a Fire Module that reduces the **channel dimension** ($H \times W \times C_{\text{in}} \to H \times W \times s_{1\times 1} $) while preserving spatial dimensions $H \times W$, in order to reduce the parameter count of the subsequent expand layer.
> - In **SE-Net**, the "squeeze" operation ($F_{\text{sq}} $) is a **global spatial pooling operation** that collapses the **spatial dimensions** ($H \times W \times C \to 1 \times 1 \times C $) while preserving the channel count $C$, in order to compute a global per-channel summary statistic for channel-wise attention re-weighting.

**Q5.** How did SE-Net perform in the ILSVRC 2017 ImageNet competition compared to earlier winners (AlexNet, VGG, GoogLeNet, and ResNet), and what inspired the bypass variants of SqueezeNet?

> **Answer:** In ILSVRC 2017, **SE-Net (Hu et al., 2017)** achieved a top-5 error rate of **$2.3\%$**, improving upon ResNet's $3.6\%$ ($3.57\%$ in 2015), GoogLeNet's $6.7\%$ (2014), VGG's $7.3\%$ (2014), and AlexNet's $15.3\%$/$16.4\%$ (2012). Meanwhile, the simple and complex bypass variants of SqueezeNet were directly inspired by **ResNet** skip/shortcut connections.

---

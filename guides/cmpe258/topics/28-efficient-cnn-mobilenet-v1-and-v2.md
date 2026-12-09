# Efficient-CNN Architecture Zoo - MobileNet V1 and V2

> **Final exam weight:** Module 1, Pre-Midterm Deep Learning Foundations: **25% of the exam** (pre-midterm), the instructor's figure. Topic: Activations and CNN architectures, about **8.3% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M1 | phase=pre | topic="Activations and CNN architectures" | weight=25.0% -->

## Overview

As convolutional neural networks grew deeper and more accurate on benchmarks like ImageNet, their parameter counts and multiply-add (MAC) budgets made them impractical for mobile devices, embedded systems, and real-time edge inference. For example, ResNet-152 contains roughly 60 million parameters, whereas mobile applications require models with only a few million parameters and low latency.

**MobileNetV1** (Howard et al., 2017) and **MobileNetV2** (Sandler et al., 2018) redesign the core convolutional building block for resource-constrained environments. MobileNetV1 replaces standard convolutions with **Depthwise Separable Convolutions**, cutting parameters to roughly 3.3 million while preserving competitive accuracy. MobileNetV2 builds on this foundation by introducing **inverted residual blocks**, **linear bottlenecks**, and **ReLU6** activations optimized for fixed-point mobile inference.

---

## Key Concepts

### 1. Standard Convolution vs. Depthwise Separable Convolution (MobileNetV1)

A standard convolution filters spatial neighborhoods and combines channels in a single step. Given an input feature map of spatial size $D_F \times D_F$ with $M$ input channels, producing $N$ output channels using $D_K \times D_K$ kernels:

- **Standard Convolution Parameters:**

  $$\text{Params}_{\text{std}} = D_K \cdot D_K \cdot M \cdot N$$

- **Standard Convolution Multiply-Adds (Cost):**

  $$\text{Cost}_{\text{std}} = D_K \cdot D_K \cdot M \cdot N \cdot D_F \cdot D_F$$

**Depthwise Separable Convolution** factors this single operation into two sequential layers:

1. **Depthwise Convolution (Spatial Filtering):** Applies a single $D_K \times D_K$ spatial filter independently to each of the $M$ input channels (equivalent to a grouped convolution with $G = M$ groups). It does not combine information across channels.
   - Parameters: $D_K \cdot D_K \cdot M$
   - Cost: $D_K \cdot D_K \cdot M \cdot D_F \cdot D_F$
2. **Pointwise Convolution (Channel Projection):** Applies $N$ filters of size $1 \times 1 \times M$ to linearly combine the $M$ depthwise outputs into $N$ output channels.
   - Parameters: $1 \cdot 1 \cdot M \cdot N = M \cdot N$
   - Cost: $M \cdot N \cdot D_F \cdot D_F$

**Total Depthwise Separable Reduction Ratio:**

$$\frac{\text{Cost}_{\text{DWS}}}{\text{Cost}_{\text{std}}} = \frac{D_K^2 \cdot M \cdot D_F^2 + M \cdot N \cdot D_F^2}{D_K^2 \cdot M \cdot N \cdot D_F^2} = \frac{1}{N} + \frac{1}{D_K^2}$$

For $3 \times 3$ kernels ($D_K = 3 $) and large channel counts ($N \gg 9 $), depthwise separable convolution uses approximately $8\times$ to $9\times$ fewer parameters and multiply-adds than a standard convolution.

### 2. MobileNetV2: Inverted Residual Blocks

Standard ResNet bottleneck blocks follow a **wide $\to$ narrow $\to$ wide** channel pattern:

1. Compress channels via $1 \times 1$ conv.
2. Apply standard $3 \times 3$ conv in the low-dimensional bottleneck.
3. Expand channels back via $1 \times 1$ conv and add the skip connection between the wide tensors.

MobileNetV2 reverses this into a **narrow $\to$ wide $\to$ narrow** pattern called an **Inverted Residual Block**:

1. **Expand ($1 \times 1$ conv + BN + ReLU6):** Widen the narrow input channels by an expansion factor $t$ (typically $t = 6$).
2. **Depthwise ($3 \times 3$ depthwise conv + BN + ReLU6):** Filter spatially in the high-dimensional expanded space. Because a $3 \times 3$ depthwise convolution applies only one filter per channel rather than per channel pair, it is already cheap in parameters, allowing MobileNetV2 to widen first to increase representational capacity.
3. **Squeeze / Project ($1 \times 1$ conv + BN, Linear):** Compress the channels back down to the narrow bottleneck dimension and add the shortcut connection between the narrow bottlenecks.

### 3. Linear Bottlenecks and Failure Modes of ReLU in Narrow Layers

A critical failure mode occurs when applying a non-linear activation like ReLU ($\max(0, x) $) to a low-dimensional (narrow/squeezed) tensor:

- ReLU zeroes out all negative values, discarding information.
- In wide layers with many channels, redundant channels can preserve the feature manifold even when negative activations are zeroed out.
- In MobileNetV2, the skip connections link the **squeezed** (narrow) bottleneck layers. Applying ReLU right after the final $1 \times 1$ squeeze convolution destroys useful information in that low-dimensional bottleneck and degrades accuracy.
- **Solution (Linear Bottleneck):** The final $1 \times 1$ projection convolution in a MobileNetV2 residual block uses a **linear output** (BatchNorm with **no activation function**) before adding the identity shortcut.

### 4. ReLU6 for Fixed-Point Inference

Instead of standard unbounded ReLU, MobileNetV2 uses **ReLU6** on the expansion and depthwise layers:

$$\text{ReLU6}(x) = \min(\max(0, x), 6)$$

By capping activations at a maximum value of $6$, the dynamic range left of the binary point is bounded within $[0, 6]$, which requires only $3$ bits ($2^3 = 8 > 6 $). In low-precision fixed-point (e.g., 8-bit integer) inference on mobile hardware, capping the integer part guarantees that the remaining bits remain available for fractional precision right of the decimal point.

### ELI5

Think of a standard convolution as a team of chefs where every chef must simultaneously chop every ingredient (spatial filtering) and blend every flavor combination (channel mixing). That takes a massive kitchen. **MobileNetV1** splits the job in two: first, one specialist per ingredient just chops that single ingredient ($3 \times 3$ depthwise conv), and second, a tasting mixer blends the chopped ingredients together at a single point ($1 \times 1$ pointwise conv). You get almost the same dish with $9\times$ less work.

**MobileNetV2** notices that when you pass ingredients between stations through a tiny narrow tube (the bottleneck), putting a strict filter (ReLU) on that narrow tube throws away half the ingredients. So MobileNetV2 keeps the narrow tube unfiltered (**linear bottleneck**), temporarily unpacks the ingredients into a wide workspace for the cheap chopping step (**inverted residual**), and packs them back into the narrow tube to move on.

---

## Worked Examples

### Example 1: Parameter and FLOP Comparison (Standard vs. Depthwise Separable)

**Given:**

- Input feature map: $D_F \times D_F \times M = 32 \times 32 \times 64$
- Output channels: $N = 128$
- Kernel size: $D_K \times D_K = 3 \times 3$ (stride $1$, same padding, no bias)

**Step 1: Standard $3 \times 3$ Convolution**

$$\begin{aligned}
\text{Params}_{\text{std}} &= 3 \times 3 \times 64 \times 128 = 73{,}728 \\
\text{Multi-Adds}_{\text{std}} &= 73{,}728 \times 32 \times 32 = 75{,}497{,}472
\end{aligned}$$

**Step 2: Depthwise Separable Convolution (MobileNetV1)**

- Depthwise $3 \times 3$ stage ($64$ filters of size $3 \times 3 \times 1$):

  $$\text{Params}_{\text{DW}} = 3 \times 3 \times 64 = 576$$

- Pointwise $1 \times 1$ stage ($128$ filters of size $1 \times 1 \times 64$):

  $$\text{Params}_{\text{PW}} = 1 \times 1 \times 64 \times 128 = 8{,}192$$

- Total Depthwise Separable Parameters:

  $$\text{Params}_{\text{DWS}} = 576 + 8{,}192 = 8{,}768$$

- Total Depthwise Separable Multi-Adds:

  $$\text{Multi-Adds}_{\text{DWS}} = 8{,}768 \times 32 \times 32 = 8{,}978{,}432$$

**Step 3: Reduction Factor**

$$\frac{8{,}768}{73{,}728} = 0.1189 \approx \frac{1}{128} + \frac{1}{9} = 0.0078 + 0.1111 = 0.1189$$

Depthwise separable convolution reduces both parameter count and multiply-adds by $8.41\times$ ($88.1\%$ reduction).

---

### Example 2: Tracing Channel Shapes Through a MobileNetV2 Bottleneck Block

**Given:**

- Input tensor $X$ of shape $[H, W, C_{\text{in}}] = [28, 28, 24]$
- Expansion factor $t = 6$, stride $s = 1$, output channels $C_{\text{out}} = 24$

**Step-by-step trace:**

1. **Expand ($1 \times 1$ conv + BN + ReLU6):**
   - Channels expand from $24 \to 24 \times 6 = 144$.
   - Output shape: $[28, 28, 144]$.
   - Parameters (conv weights only): $1 \times 1 \times 24 \times 144 = 3{,}456$.
2. **Depthwise ($3 \times 3$ depthwise conv + BN + ReLU6):**
   - One $3 \times 3$ filter per channel across $144$ channels.
   - Output shape: $[28, 28, 144]$.
   - Parameters (conv weights only): $3 \times 3 \times 144 = 1{,}296$.
3. **Squeeze / Linear Bottleneck ($1 \times 1$ conv + BN, no activation):**
   - Channels compress from $144 \to 24$ with a linear output.
   - Output shape: $[28, 28, 24]$.
   - Parameters (conv weights only): $1 \times 1 \times 144 \times 24 = 3{,}456$.
4. **Shortcut Addition:**
   - Add original input $X$ ($[28, 28, 24] $) to the linear bottleneck output ($[28, 28, 24] $).
   - Final block output shape: $[28, 28, 24]$.

---

## Practice Questions

**Q1.** Explain how Depthwise Separable Convolution decomposes a standard convolution and state the two main efficiency benefits it provides in MobileNetV1.

> **Answer:**
> Depthwise Separable Convolution factors a standard convolution into two separate stages: (1) a **depthwise convolution** that applies a single spatial filter (e.g., $3 \times 3$) independently to each input channel without mixing channels, and (2) a **pointwise ($1 \times 1 $) convolution** that linearly combines the depthwise outputs across all channels to create new feature maps. The two core benefits are a **smaller model size** (drastically fewer trainable parameters, e.g., $\sim 3.3\text{M}$ in MobileNetV1 vs. $\sim 60\text{M}$ in ResNet-152) and **smaller computational complexity** (fewer Multiplications and Additions / Multi-Adds).

**Q2.** Contrast the channel-width progression of a standard ResNet bottleneck block with that of a MobileNetV2 inverted residual block. Why can MobileNetV2 afford to widen channels before the $3 \times 3$ spatial convolution?

> **Answer:**
> A standard ResNet bottleneck block follows a **wide $\to$ narrow $\to$ wide** progression: it first compresses the channels with a $1 \times 1$ convolution so the expensive standard $3 \times 3$ convolution runs on fewer channels, then expands back out. MobileNetV2 follows a **narrow $\to$ wide $\to$ narrow** progression (an inverted residual): it first widens the narrow input channels with a $1 \times 1$ expansion convolution, applies a $3 \times 3$ depthwise convolution in the wide space, and then squeezes back to a narrow bottleneck via a $1 \times 1$ convolution. It can afford to widen first because a $3 \times 3$ **depthwise** convolution applies only one filter per channel ($3 \times 3 \times C_{\text{exp}}$ parameters) rather than a full $C_{\text{exp}} \times C_{\text{exp}}$ cross-channel filter, so expanding channels adds representational capacity at a small parameter cost.

**Q3.** Why does MobileNetV2 omit the non-linear activation function (using a "linear bottleneck") at the final $1 \times 1$ convolution of each inverted residual block?

> **Answer:**
> ReLU zeroes out all negative values ($\text{ReLU}(x) = 0$ for $x < 0$). When applied to a high-dimensional (wide) feature map, other channels can preserve information, mitigating this loss. However, in MobileNetV2, the final $1 \times 1$ convolution squeezes the representation into a low-dimensional (narrow) bottleneck where the skip connection is attached. Applying ReLU to this squeezed tensor destroys significant information and hurts model accuracy. Using a linear output (no activation after BatchNorm) on the final $1 \times 1$ convolution preserves negative values before adding the identity shortcut.

**Q4.** What is ReLU6, and why is it preferred over standard ReLU in MobileNetV2 for mobile deployment?

> **Answer:**
> ReLU6 is defined as $\text{ReLU6}(x) = \min(\max(0, x), 6)$, which is linear between $0$ and $6$ and clips any activation above $6$. During fixed-point (low-bit integer) inference on mobile devices, bounding the maximum activation value to $6$ restricts the integer magnitude left of the binary decimal point to at most $3$ bits (since $2^3 = 8 > 6$). This guarantees that the remaining bits in a fixed-point representation are preserved for fractional precision right of the decimal point.

**Q5.** Write out the exact sequence of layers, activations, and skip-connection placement inside a single stride-1 MobileNetV2 bottleneck block.

> **Answer:**
> Given a narrow bottleneck input $x$:
>
> 1. **Expansion stage:** $1 \times 1$ convolution (widens channels) $\to$ BatchNorm $\to$ ReLU6.
> 2. **Depthwise stage:** $3 \times 3$ depthwise convolution (spatial filtering per channel) $\to$ BatchNorm $\to$ ReLU6.
> 3. **Squeeze / Projection stage:** $1 \times 1$ convolution (compresses channels back to bottleneck width) $\to$ BatchNorm $\to$ **Linear** (no activation function).
> 4. **Residual connection:** Element-wise addition (`Add()`) of the linear bottleneck output with the original narrow shortcut input $x$.

---

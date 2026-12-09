# Efficient-CNN Architecture Zoo - ResNeXt and DenseNet

> **Final exam weight:** Module 1, Pre-Midterm Deep Learning Foundations: **25% of the exam** (pre-midterm), the instructor's figure. Topic: Activations and CNN architectures, about **8.3% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M1 | phase=pre | topic="Activations and CNN architectures" | weight=25.0% -->

## Overview

Following the breakthroughs of GoogLeNet (Inception) and ResNet, researchers explored how to make deep Convolutional Neural Networks even more parameter-efficient, accurate, and easy to design. Two landmark architectures from 2017, **ResNeXt** (Xie et al.) and **DenseNet** (Huang et al.), reimagined how residual blocks and cross-layer connections are structured.

**ResNeXt** synthesizes the best of Inception and VGG/ResNet: it adopts Inception's **split-transform-merge** paradigm (multiple parallel branches) while enforcing VGG/ResNet's philosophy of repeating blocks and branches with **identical topologies**, introducing a single new hyperparameter called **cardinality** $C$ (the number of parallel paths per residual block). **DenseNet** takes ResNet's skip-connection idea to its logical extreme: instead of adding a block's input to its output, each layer receives the **depth-concatenated** feature maps of **all earlier layers** within a dense block and passes its own output forward to every subsequent layer. Controlled by a small channel **growth rate $k$**, DenseNet maximizes **feature reuse** and achieves strong accuracy with remarkably thin, compact layers.

## Key Concepts

### 1. ResNeXt: Split-Transform-Merge with Uniform Topology

In classic CNNs, model capacity is scaled along two dimensions: **depth** (number of layers, as in VGG/ResNet) and **width** (number of channels per layer). **ResNeXt** introduces a third structural dimension: **Cardinality ($C $)**.

- **Definition of Cardinality:** The number of parallel paths (branches) inside each residual block (for example, $C = 32$ identical parallel branches).
- **Combining Inception and VGG/ResNet Philosophy:**
  - *From Inception:* ResNeXt adopts the **split-transform-merge** strategy by splitting the input into multiple lower-dimensional parallel branches, transforming each branch independently, and merging their outputs.
  - *From VGG / ResNet:* Whereas Inception uses *heterogeneous* parallel branches ($1 \times 1, 3 \times 3, 5 \times 5$, pooling) that require painstakingly tuning separate kernel sizes and filter counts for every path, ResNeXt makes **all parallel branches completely uniform / identical in topology**. Consequently, designers only need to adjust **one hyperparameter** (cardinality $C$) rather than tuning dozens of per-branch filter configurations.

### 2. Inside a ResNeXt Block

For an input tensor of width $256$ channels with cardinality $C = 32$ and bottleneck branch width $d = 4$:

$$\text{output} = x + \sum_{i=1}^{C} \mathcal{T}_i(x)$$

Within each of the $C = 32$ identical parallel branches $\mathcal{T}_i(x)$:

1. **Shrink (Split / Project down):** A $1 \times 1$ convolution shrinks the $256$-channel input down to **$4$ channels** ($256 \to 4 $).
2. **Transform:** A **$3 \times 3$ convolution** processes the $4$ channels without changing the channel count ($4 \to 4 $).
3. **Expand (Project back up):** Another $1 \times 1$ convolution brings the branch width back up to **$256$ channels** ($4 \to 256 $).
4. **Merge + Skip Connection:** All $C = 32$ branch output tensors (each of width $256$) are **summed together element-wise**, and the original input $x$ is added via a ResNet **skip connection**.

*(Note: In implementation, the 32 parallel $4$-channel branches are equivalently and efficiently computed as a single **grouped convolution** with $G = 32$ groups on $32 \times 4 = 128$ intermediate channels.)*

---

### 3. DenseNet (Densely Connected Convolutional Networks)

**DenseNet** connects every layer directly to every other layer in a feed-forward fashion within a Dense Block:

- **Dense Connectivity Pattern:** The input to the $\ell$-th layer consists of the feature maps of **all earlier layers** $x_0, x_1, \dots, x_{\ell-1}$, and the $\ell$-th layer's output $x_\ell$ is passed forward to all subsequent layers.
- **Concatenation vs. Addition (DenseNet vs. ResNet):**
  - **ResNet** aggregates earlier features via element-wise **addition**:

    $$x_\ell = \mathcal{H}_\ell(x_{\ell-1}) + x_{\ell-1}$$

  - **DenseNet** aggregates earlier features via **depth-concatenation** (stacking channels along the depth axis):

    $$x_\ell = \mathcal{H}_\ell\left([x_0, x_1, \dots, x_{\ell-1}]\right)$$

- **Why DenseNet Works (Three Core Benefits):**
  1. **Alleviates Vanishing Gradients:** Every layer has direct access to the gradients from the loss function and the original input signal (implicit deep supervision).
  2. **Encourages Feature Reuse:** Because earlier feature maps are preserved and concatenated rather than overwritten by addition, later layers can directly reuse low-level and mid-level features computed by all preceding layers instead of relearning redundant filters.
  3. **High Parameter Efficiency (Thinner, Compact Networks):** Because of collective feature reuse, each layer only needs to add a small number of new feature maps.

### 4. DenseNet Growth Rate (k)

The hyperparameter **$k$**, called the **growth rate**, is the **additional number of channels contributed by each layer** inside a dense block:

- If the initial input to a dense block has $k_0$ channels, and each layer $\mathcal{H}_\ell$ produces $k$ new feature maps, then the input to layer $\ell$ (for $\ell \ge 1$, 1-indexed) has:

  $$C_{\text{in}}(\ell) = k_0 + (\ell - 1)k \text{ channels}$$

  and after $\ell$ layers the concatenated feature volume has $k_0 + \ell k$ channels.
- Because every layer can read all preceding feature maps, $k$ can be made very small (for example, $k = 12$ or $k = 32$ new channels per layer), making individual DenseNet layers much thinner and more parameter-efficient than wide ResNet layers.

### 5. Side-by-Side Comparison: ResNet vs. ResNeXt vs. DenseNet

| Property | ResNet | ResNeXt | DenseNet |
| :--- | :--- | :--- | :--- |
| **Core Formula** | $y = \mathcal{F}(x) + x$ | $y = \sum_{i=1}^C \mathcal{T}_i(x) + x$ | $x_\ell = \mathcal{H}_\ell([x_0, x_1, \dots, x_{\ell-1}])$ |
| **Feature Aggregation** | Element-wise Addition | Element-wise Addition across $C$ branches + skip | Depth-Concatenation (channel stacking) |
| **Key Hyperparameter** | Depth and channel width | **Cardinality $C$** (number of uniform parallel paths) | **Growth rate $k$** (new channels added per layer) |
| **Primary Advantage** | Gradient highway enables $100+$ layers | Split-transform-merge without per-branch tuning | Direct feature reuse across all layers; ultra-compact |

### ELI5

- **Inception vs. ResNeXt:** Inception is a custom artisanal kitchen where one chef uses a tiny paring knife ($1 \times 1 $), another uses a medium knife ($3 \times 3 $), and a third uses a giant cleaver ($5 \times 5 $). This is effective, but hard to design a new kitchen because every station is different. **ResNeXt** replaces that with **32 identical prep cooks** (Cardinality $C=32$) who all use the exact same $1 \times 1 \to 3 \times 3 \to 1 \times 1$ toolset in parallel, then pool their work together. You only have to pick how many cooks ($C $) to hire.
- **ResNet vs. DenseNet:** In **ResNet**, when a notebook is passed from floor to floor, each floor erases and rewrites the page by *adding* its edits directly onto the existing numbers ($F(x) + x $). In **DenseNet**, nobody overwrites anything: Floor 1 staples its $k=12$ new pages onto the binder, Floor 2 reads the whole binder and staples its $k=12$ new pages onto the back, and so on (**depth-concatenation**). Because everyone can read every previous floor's exact notes (**feature reuse**), each floor only needs to write a few new pages ($k $).

## Worked Examples

### Example 1: ResNeXt Block Parameter Count vs. ResNet-50 Bottleneck Block

Compare a single **ResNet-50 bottleneck block** ($256 \to 64 \to 64 \to 256 $) against a **ResNeXt-50 block** with input/output width $256$, **cardinality $C = 32$**, and per-branch bottleneck width $d = 4$:

1. **Single ResNeXt Branch ($256 \to 4 \to 4 \to 256 $):**
   - $1 \times 1$ shrink ($256 \to 4 $): $1 \times 1 \times 256 \times 4 = 1{,}024$ weights
   - $3 \times 3$ conv ($4 \to 4 $): $3 \times 3 \times 4 \times 4 = 144$ weights
   - $1 \times 1$ expand ($4 \to 256 $): $1 \times 1 \times 4 \times 256 = 1{,}024$ weights
   - Total per branch: $1{,}024 + 144 + 1{,}024 = 2{,}192$ weights.

2. **All $C = 32$ Identical Branches Combined:**

   $$N_{\text{ResNeXt}} = 32 \times 2{,}192 = \mathbf{70{,}144\text{ weights}}$$

3. **Compare to ResNet-50 Bottleneck ($256 \to 64 \to 64 \to 256 $):**

   $$N_{\text{ResNet}} = (256 \times 64) + (9 \times 64 \times 64) + (64 \times 256) = 16{,}384 + 36{,}864 + 16{,}384 = \mathbf{69{,}632\text{ weights}}$$

**Key Insight:** ResNeXt ($C=32, d=4 $) has virtually the **exact same parameter count and FLOPs** ($\sim 70\text{K}$ weights) as ResNet-50, yet achieves significantly lower ImageNet error because splitting into 32 parallel subspaces learns richer representations than a single 64-channel path.

### Example 2: Tracing Channel Growth in a DenseNet Block

Suppose a Dense Block receives an initial input feature map $x_0$ with $k_0 = 64$ channels and uses a **growth rate of $k = 32$** across $L = 4$ dense layers:

- **Input to Layer 1 ($\mathcal{H}_1 $):** $x_0$ has **$64$ channels**. Layer 1 outputs $x_1$ ($32$ channels).
- **Input to Layer 2 ($\mathcal{H}_2 $):** $[x_0, x_1]$ has $64 + 32 = \mathbf{96\text{ channels}}$. Layer 2 outputs $x_2$ ($32$ channels).
- **Input to Layer 3 ($\mathcal{H}_3 $):** $[x_0, x_1, x_2]$ has $64 + 2(32) = \mathbf{128\text{ channels}}$. Layer 3 outputs $x_3$ ($32$ channels).
- **Input to Layer 4 ($\mathcal{H}_4 $):** $[x_0, x_1, x_2, x_3]$ has $64 + 3(32) = \mathbf{160\text{ channels}}$. Layer 4 outputs $x_4$ ($32$ channels).
- **Final Output of the 4-Layer Dense Block:** $[x_0, x_1, x_2, x_3, x_4]$ has $64 + 4(32) = \mathbf{192\text{ channels}}$.

## Practice Questions

**Q1.** Define "cardinality" in ResNeXt, and explain how ResNeXt combines the architectural philosophies of both Inception (GoogLeNet) and VGG/ResNet.

> **Answer:** **Cardinality** refers to the number of parallel paths (branches) inside each residual block. ResNeXt combines Inception's **split-transform-merge** strategy (branching the input across multiple parallel transformations and aggregating the results) with VGG/ResNet's philosophy of repeating blocks and branches with **identical (uniform) topologies**. Because every parallel branch shares the exact same structure, ResNeXt only requires tuning a single structural hyperparameter (cardinality), unlike Inception which requires tuning different kernel sizes for each heterogeneous branch.

**Q2.** Trace the exact sequence of operations inside a ResNeXt block for a 256-channel input with 4-channel branch width.

> **Answer:** Within each parallel branch of the ResNeXt block:
>
> 1. **Shrink:** A $1 \times 1$ convolution shrinks the $256$-channel input down to $4$ channels.
> 2. **Transform:** A $3 \times 3$ convolution processes those $4$ channels without changing the channel count ($4 \to 4 $).
> 3. **Expand:** A $1 \times 1$ convolution brings the channel width back up from $4$ to $256$.
>
> Finally, the $256$-dimensional output tensors from all parallel branches are **summed together**, and the original block input $x$ is added via a **skip connection**.

**Q3.** How does DenseNet's connectivity pattern and feature aggregation method differ from ResNet's?

> **Answer:** In ResNet, each block only receives the output of the immediately preceding block and combines the shortcut identity with the block output via **element-wise addition** ($\mathcal{F}(x) + x $). In DenseNet, each layer receives the feature maps of **all earlier layers** within the block as input and passes its own output to **all subsequent layers**, aggregating features via **depth-concatenation** (stacking channels: $x_\ell = \mathcal{H}_\ell([x_0, x_1, \dots, x_{\ell-1}])$) rather than addition.

**Q4.** Beyond mitigating vanishing gradients, what primary architectural advantage do the DenseNet authors highlight regarding parameter efficiency, and what is the role of the "growth rate" $k$?

> **Answer:** DenseNet's dense depth-concatenation encourages **feature reuse**: because every layer has direct access to all feature maps computed by earlier layers, later layers do not need to relearn redundant features. The **growth rate $k$** is the additional number of new channels produced by each layer. Because each layer reuses the concatenated collective knowledge of all preceding layers, $k$ can be set very small (e.g., $k=12$ or $32$), allowing the network to be much thinner, more compact, and highly parameter-efficient.

**Q5.** How does the number of input channels of a layer in a Dense Block depend on the layer's position, and what does this imply for the block's output width?

> **Answer:** The input to layer $\ell$ is the block input plus the $k$ new channels written by each of the $\ell - 1$ earlier layers, so $C_{\text{in}}(\ell) = k_0 + (\ell - 1)k$. The input width grows linearly with position, so later layers read more features but still write only $k$ channels each. After $L$ layers the concatenated block output has $k_0 + Lk$ channels, which is why a small growth rate keeps each layer thin.

---

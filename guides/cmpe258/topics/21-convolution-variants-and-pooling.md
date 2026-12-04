# Convolution Variants (Valid, Full, Same, Strided) and Pooling

> **Final exam weight:** Module 1, Pre-Midterm Deep Learning Foundations: **25% of the exam** (pre-midterm), the instructor's figure. Topic: Activations and CNN architectures, about **8.3% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

## Overview

A Convolutional Neural Network (CNN) transforms spatial feature maps across layers by controlling how kernels sweep over inputs and how spatial resolution is progressively reduced. Depending on the choice of border padding ($P$), step size or stride ($S$), and kernel spacing or dilation ($D$), a convolution can shrink, preserve, or even expand spatial dimensions, or widen its receptive field without adding parameters.

Alongside convolutional layers, **pooling layers** (Max Pooling, Average Pooling, Adaptive Pooling, and Global Average Pooling) downsample feature maps independently across each channel to make representations smaller, more computationally manageable, and more invariant to small spatial shifts. Mastering the exact spatial output dimension formula and the functional trade-offs between convolution and pooling variants is essential for designing and debugging CNN architectures.

## Key Concepts

### 1. Padding-Based Convolution Variants (Stride S = 1)

Let the spatial input dimension be $N$ (or $W$) and the convolutional kernel (filter) size be $F$:

1. **Valid Convolution ($P = 0$, no padding):**
   The kernel is only placed at positions where it fits entirely inside the input image without extending past the borders:

   $$\text{Output size} = N - F + 1$$

   *Drawback:* Spatial resolution shrinks at every layer, and border pixels are sampled far fewer times than center pixels.

2. **Same Convolution ($P = \frac{F - 1}{2}$ for stride $S = 1$):**
   Zero-padding is added around the border so that the output spatial dimension equals the input spatial dimension:

   $$\text{Output size} = N$$

   For stride $S = 1$ and odd filter size $F$, setting $P = \frac{F - 1}{2}$ (e.g., $P=1$ for $F=3$, $P=2$ for $F=5$, $P=3$ for $F=7$) preserves spatial size exactly.

3. **Full Convolution ($P = F - 1$ for stride $S = 1$):**
   Enough zero-padding is added around the input so that every possible partial overlap of at least one pixel between the kernel and the input is computed:

   $$\text{Output size} = N + F - 1$$

   Full convolution expands the spatial dimensions of the feature map.

### 2. Strided Convolution and the General Output Size Formula

In a **strided convolution**, the kernel moves along the image with a step size $S > 1$, skipping intermediate spatial positions and downsampling the output feature map.

- **Unpadded Strided Formula ($P = 0$):**

  $$\text{Output size} = \frac{N - F}{S} + 1$$

- **General Formula with Padding $P$ and Floor Operation:**

  $$\text{Output size} = \left\lfloor \frac{W - F + 2P}{S} \right\rfloor + 1$$

- **Non-Integer Divisibility Pitfall:**
  When $(W - F + 2P)$ is not evenly divisible by $S$, the exact fraction $\frac{W - F + 2P}{S} + 1$ produces a non-integer (for example, $N=7, F=3, P=0, S=3 \implies \frac{7-3}{3} + 1 = 2.33$), which is invalid as a tensor dimension unless floor truncation (dropping the incomplete trailing border step) or asymmetric padding is applied.

### 3. Dilated (Atrous) Convolution

In a **dilated convolution**, the kernel elements are spread out with a step (spacing) greater than $1$ between adjacent filter weights (inserting spaces/zeros between kernel elements).

- **Primary benefit:** It increases the kernel's **effective receptive field** without increasing the number of learnable parameters or losing spatial resolution via pooling.
- For a kernel of size $F$ with dilation rate $d$, the effective kernel size is $F_{\text{eff}} = F + (F - 1)(d - 1) = d(F - 1) + 1$.

### 4. Pooling Layers

A pooling layer downsamples each activation map (channel) **independently** (leaving the channel count $C$ unchanged) to make representations smaller and more manageable, using **zero learnable parameters**.

| Pooling Variant | Operation Within Window | Key Characteristic / Use Case |
| :--- | :--- | :--- |
| **Max Pooling** | Selects the maximum value: $\max_{p,q} x_{i+p, j+q}$ | Emphasizes the sharpest, most prominent activated features in each region. |
| **Average Pooling** | Computes the arithmetic mean: $\frac{1}{F^2}\sum_{p,q} x_{i+p, j+q}$ | Produces a smoother feature representation; useful for reducing noise. |
| **Adaptive Pooling** (`AdaptiveAvgPool2d`) | Automatically computes required kernel size $F$ and stride $S$ | You specify the **desired output spatial size** (e.g., $7 \times 7$ or $1 \times 1$), enabling the network to accept variable input image sizes. |
| **Global Average Pooling (GAP)** | Averages each channel's entire $H \times W$ spatial map down to $1 \times 1$ | Produces a $1 \times 1 \times C$ vector; replaces huge `Flatten + Dense` classification heads at a cost of **0 additional weights**. |

### 5. Receptive Field Growth

As convolutional and pooling layers are stacked, each neuron in deeper layers sees a larger region of the original input image. Each layer with kernel size $F_l$ and cumulative prior stride $\prod_{k=1}^{l-1} S_k$ adds $(F_l - 1) \prod_{k=1}^{l-1} S_k$ to the effective receptive field:

$$RF_l = RF_{l-1} + (F_l - 1) \prod_{k=1}^{l-1} S_k, \quad RF_0 = 1$$

### ELI5

- **Valid vs. Same vs. Full Convolution:** Imagine mowing a lawn with a $3$-foot-wide mower ($F=3$). **Valid** mowing means keeping all wheels strictly inside the grass fence, so the path of the mower's center is narrower than the lawn ($N - F + 1$). **Same** mowing lets the outer wheels roll onto a $1$-foot paved border ($P=1$) around the grass so the mower's center covers the exact width of the lawn ($N$). **Full** mowing starts as soon as the very edge of the mower touches the grass, making the path wider than the lawn ($N + F - 1$).
- **Dilated Convolution:** Instead of pressing all five fingers together to feel a tiny patch of cloth, you spread your five fingers wide apart. You still only use five fingers (same number of parameters), but you span a much wider area at once (larger receptive field).
- **Max vs. Average Pooling vs. Global Average Pooling:** When summarizing customer reviews for a neighborhood, **Max Pooling** reports only the single loudest rave review in each block, **Average Pooling** reports the average rating per block, and **Global Average Pooling** averages the entire city into a single score per category without needing a giant spreadsheet of weights.

## Worked Examples

### Example 1: Tracing a 7x7 Input with a 3x3 Filter Across Strides

Given an unpadded ($P = 0$) input of spatial size $N = 7$ and a filter of size $F = 3$, apply the unpadded output formula $\text{Output size} = \frac{N - F}{S} + 1$:

1. **Stride $S = 1$ (Valid Convolution):**

   $$\text{Output} = \frac{7 - 3}{1} + 1 = 4 + 1 = \mathbf{5} \implies 5 \times 5$$

2. **Stride $S = 2$ (Strided Convolution):**

   $$\text{Output} = \frac{7 - 3}{2} + 1 = 2 + 1 = \mathbf{3} \implies 3 \times 3$$

3. **Stride $S = 3$ (Incompatible Unpadded Stride):**

   $$\text{Output} = \frac{7 - 3}{3} + 1 = \frac{4}{3} + 1 = \mathbf{2.33} \quad (\text{Invalid non-integer dimension without padding or flooring})$$

### Example 2: General Padded Convolution Output Dimensions

Using $\text{Output} = \left\lfloor \frac{W - F + 2P}{S} \right\rfloor + 1$:

1. **ImageNet Stem ($W = 224, F = 7, P = 3, S = 2$):**

   $$\text{Output} = \left\lfloor \frac{224 - 7 + 2(3)}{2} \right\rfloor + 1 = \left\lfloor \frac{223}{2} \right\rfloor + 1 = \lfloor 111.5 \rfloor + 1 = 111 + 1 = \mathbf{112} \implies 112 \times 112$$

   *(Common trap: rounding $111.5$ up to $112$ before adding $1$ gives $113$, which is wrong. Always floor first.)*

2. **Non-Square Input ($480 \times 320$, $F = 5, P = 2, S = 4$):**

   $$\begin{aligned}
   \text{Height} &= \left\lfloor \frac{480 - 5 + 4}{4} \right\rfloor + 1 = \lfloor 119.75 \rfloor + 1 = 119 + 1 = \mathbf{120} \\
   \text{Width} &= \left\lfloor \frac{320 - 5 + 4}{4} \right\rfloor + 1 = \lfloor 79.75 \rfloor + 1 = 79 + 1 = \mathbf{80}
   \end{aligned}$$

   Resulting output shape: $\mathbf{120 \times 80}$.

### Example 3: Max Pooling vs. Average Pooling on a 4x4 Feature Map

Suppose a single channel of a feature map is the $4 \times 4$ matrix below, and we apply $2 \times 2$ pooling with stride $S = 2$:

$$X = \begin{bmatrix}
1 & 3 & 2 & 4 \\
5 & 6 & 1 & 2 \\
0 & 2 & 8 & 4 \\
3 & 1 & 0 & 4
\end{bmatrix}$$

Splitting $X$ into four non-overlapping $2 \times 2$ windows:

- **Top-left** $[1, 3;\, 5, 6]$: Max $= 6$, Mean $= \frac{1+3+5+6}{4} = 3.75$
- **Top-right** $[2, 4;\, 1, 2]$: Max $= 4$, Mean $= \frac{2+4+1+2}{4} = 2.25$
- **Bottom-left** $[0, 2;\, 3, 1]$: Max $= 3$, Mean $= \frac{0+2+3+1}{4} = 1.50$
- **Bottom-right** $[8, 4;\, 0, 4]$: Max $= 8$, Mean $= \frac{8+4+0+4}{4} = 4.00$

$$\text{MaxPool}_{2\times 2, S=2}(X) = \begin{bmatrix}
6 & 4 \\
3 & 8
\end{bmatrix}, \qquad \text{AvgPool}_{2\times 2, S=2}(X) = \begin{bmatrix}
3.75 & 2.25 \\
1.50 & 4.00
\end{bmatrix}$$

If we instead apply **Global Average Pooling (GAP)** to the entire $4 \times 4$ channel, it averages all 16 values into a single scalar: $\frac{15 + 9 + 6 + 16}{16} = \frac{46}{16} = \mathbf{2.875}$.

## Practice Questions

**Q1.** State the output spatial size formulas for Valid, Same, and Full convolutions (assuming input size $N$, filter size $F$, and stride $S = 1$), and give the zero-padding $P$ required for Same convolution.

> **Answer:**
>
> - **Valid Convolution ($P = 0$):** $\text{Output size} = N - F + 1$
> - **Same Convolution ($P = \frac{F - 1}{2}$):** $\text{Output size} = N$
> - **Full Convolution ($P = F - 1$):** $\text{Output size} = N + F - 1$

**Q2.** Compute the spatial output dimensions for: (a) a $112 \times 112$ input with a $7 \times 7$ filter, padding $P = 3$, and stride $S = 2$; and (b) an unpadded $7 \times 7$ input with a $3 \times 3$ filter at stride $S = 3$. Explain any issue in part (b).

> **Answer:**
>
> - **(a):** $\text{Output} = \left\lfloor \frac{112 - 7 + 2(3)}{2} \right\rfloor + 1 = \left\lfloor \frac{111}{2} \right\rfloor + 1 = \lfloor 55.5 \rfloor + 1 = 55 + 1 = 56 \implies 56 \times 56$.
> - **(b):** Using $\frac{N - F}{S} + 1 = \frac{7 - 3}{3} + 1 = \frac{4}{3} + 1 = 2.33$. Because $3$ does not evenly divide $(7 - 3) = 4$, the exact formula yields a non-integer spatial size ($2.33$), meaning the $3 \times 3$ filter cannot land cleanly on the right/bottom border without either adding padding or truncating (flooring) the last incomplete step.

**Q3.** What is a dilated convolution, and why is it useful in tasks like semantic segmentation or audio wave modeling?

> **Answer:** A dilated convolution inserts spaces (a step size $d > 1$) between adjacent elements of the convolutional kernel. This expands the kernel's effective spatial receptive field (allowing each output unit to aggregate context over a much wider area) without increasing the number of learnable filter parameters and without reducing spatial resolution via pooling or striding.

**Q4.** Compare Max Pooling, Average Pooling, and Adaptive Pooling in terms of how each operates and when each is preferred.

> **Answer:**
>
> - **Max Pooling** takes the maximum activation inside each pooling window, preserving the sharpest, most prominent local features (such as strong edges or textures).
> - **Average Pooling** computes the arithmetic mean inside each pooling window, producing a smoother representation that helps suppress high-frequency noise.
> - **Adaptive Pooling** (`AdaptiveAvgPool2d` / `AdaptiveMaxPool2d`) accepts a target **output spatial size** (e.g., $1 \times 1$ or $7 \times 7$) and automatically computes the kernel size and stride needed to reach that output size from any arbitrary input resolution, making the network flexible to variable-sized input images.

**Q5.** How does Global Average Pooling (GAP) work as a classification head at the end of a CNN, and why is it much more parameter-efficient than flattening followed by a dense layer?

> **Answer:** Suppose the final convolutional feature volume has shape $H \times W \times C$, where $C$ matches the number of classes (or feeds a small linear layer). A flatten-plus-dense head flattens the volume into $H \cdot W \cdot C$ values and multiplies by a dense weight matrix of size $(H \cdot W \cdot C) \times C_{\text{classes}}$ (e.g., $7 \times 7 \times 5 \times 5 = 1{,}225$ weights for a $7 \times 7 \times 5$ volume, or tens of millions in large CNNs). Global Average Pooling instead averages each channel's $H \times W$ spatial grid into a single scalar, yielding a $1 \times 1 \times C$ vector that can be fed directly into softmax at a cost of **0 learnable weights**, drastically reducing overfitting.

---

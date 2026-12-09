# ResNet and Skip Connections

> **Final exam weight:** Module 1, Pre-Midterm Deep Learning Foundations: **25% of the exam** (pre-midterm), the instructor's figure. Topic: Activations and CNN architectures, about **8.3% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M1 | phase=pre | topic="Activations and CNN architectures" | weight=25.0% -->

## Overview

Before 2015, scaling Convolutional Neural Networks beyond roughly 20 layers (such as VGG19 or 22-layer GoogLeNet) hit a fundamental barrier: as plain networks were stacked deeper, gradients backpropagating from the output layer back to the earliest layers were repeatedly multiplied by weight matrices at every step, causing the gradient magnitude to shrink exponentially toward zero (**vanishing gradients**) and stalling learning in early layers. Consequently, a 56-layer or 152-layer plain CNN performed worse on both training and test error than a shallower 20-layer CNN.

In 2015, He et al. introduced **Residual Networks (ResNet)**, winning the ILSVRC 2015 classification challenge with a **$3.57\%$ top-5 error** (and sweeping all ILSVRC'15 and COCO'15 classification and detection tracks) using a **152-layer** architecture. ResNet's core innovation is the **skip connection** (or **shortcut / identity connection**), which adds the block's input $x$ directly to the output of its stacked convolutional layers $\mathcal{F}(x)$ to produce $\text{output} = \mathcal{F}(x) + x$. This additive identity path allows gradients to flow directly to earlier layers without decaying and reframes optimization so each block only needs to learn a residual correction $\mathcal{F}(x)$ on top of the identity mapping. Because of this breakthrough, ResNet architectures have mostly replaced VGG as the standard backbone network for feature extraction in computer vision.

## Key Concepts

### 1. The Vanishing Gradient Problem in Deep Plain Networks

In a standard $L$-layer plain neural network without shortcuts:

$$x \to \text{Layer}_1 \to a_1 \to \text{Layer}_2 \to \dots \to \text{Layer}_L \to \text{output}$$

During backpropagation from the final layer back to the first layer, the gradient of the loss $\mathcal{L}$ with respect to an early layer's activation $x_1$ is a long product of layer Jacobians (weight matrices):

$$\frac{\partial \mathcal{L}}{\partial x_1} = \frac{\partial \mathcal{L}}{\partial x_L} \prod_{l=1}^{L-1} \frac{\partial x_{l+1}}{\partial x_l}$$

Because you multiply by the weight matrix on every step, if the effective singular values or factors are less than $1$, the gradient decreases **exponentially quickly to zero** as $L$ grows large. Early layers receive almost zero gradient norm ($\approx \text{learning speed} $), and training stalls.

### 2. The Residual Block and Skip Connection Formula

ResNet introduces a **shortcut (skip) connection** that bypasses one or more convolutional layers via an identity mapping and adds the original input $x$ element-wise to the learned transformation $\mathcal{F}(x)$:

$$\text{output} = \mathcal{F}(x) + x$$

- **What $\mathcal{F}(x)$ represents:** The **residual mapping** learned by the stacked weight layers (for example, two $3 \times 3$ conv layers or a $1 \times 1 \to 3 \times 3 \to 1 \times 1$ bottleneck with BatchNorm and ReLU).
- **Why learning the residual is easier:** If the optimal mapping for a block is close to an identity function ($\text{output} \approx x $), a plain network must painstakingly tune a stack of nonlinear convolutional filters to approximate the identity matrix. In a residual block, the network can simply drive the weights of $\mathcal{F}(x)$ toward zero ($\mathcal{F}(x) \to 0 $), and the skip connection $+x$ provides the exact identity mapping effortlessly.

### 3. Gradient Highway: Mathematical Proof of Why Skip Connections Prevent Vanishing Gradients

Taking the derivative of a residual block's output $y = \mathcal{F}(x) + x$ with respect to its input $x$ via the chain rule gives:

$$\frac{\partial \mathcal{L}}{\partial x} = \frac{\partial \mathcal{L}}{\partial y} \cdot \frac{\partial (\mathcal{F}(x) + x)}{\partial x} = \frac{\partial \mathcal{L}}{\partial y} \cdot \left( \frac{\partial \mathcal{F}(x)}{\partial x} + \mathbf{1} \right)$$

- **Key Insight (The "$+1$" Term):** Even if the weights inside the convolutional branch $\mathcal{F}(x)$ have tiny derivatives ($\frac{\partial \mathcal{F}(x)}{\partial x} \approx 0 $), the identity path always contributes $+1$. The upstream gradient $\frac{\partial \mathcal{L}}{\partial y}$ is passed directly backward to earlier layers unimpeded through addition rather than decaying through multiplication.
- **Empirical Evidence (Gradient Norm Tracking):** Tracking the gradient norm ($\approx \text{learning speed} $) over training iterations shows that early layers in a network **with skip connections** maintain substantially higher, stable gradient norms throughout training compared to the rapidly decaying gradient norms of a plain network without skip connections.

### 4. The "Bottleneck" Residual Block (ResNet-50, ResNet-101, ResNet-152)

While shallower ResNets (ResNet-18, ResNet-34) use a 2-layer basic block (two $3 \times 3$ convolutions), deeper variants (**ResNet-50, 101, 152**) use a **3-layer "Bottleneck" block** with a **"Wide-Narrow-Wide"** channel pattern to reduce parameter count and computational cost while preserving representational power:

1. **$1 \times 1$ Convolution (Reduce dimensionality / Narrow):** Shrinks the channel depth by $4\times$ (e.g., $256 \to 64$ channels), followed by BatchNorm and ReLU.
2. **$3 \times 3$ Convolution (Spatial processing at narrow width):** Operates on the reduced channel dimension ($64 \to 64$ channels), followed by BatchNorm and ReLU.
3. **$1 \times 1$ Convolution (Restore dimensionality / Wide):** Expands the channel depth back up by $4\times$ ($64 \to 256$ channels), followed by BatchNorm, before adding the skip connection $+x$ and applying the final ReLU.

### 5. The "Downsample" Projection Shortcut

Element-wise addition $\mathcal{F}(x) + x$ requires $\mathcal{F}(x)$ and $x$ to have the **exact same tensor shape** $[N, C, H, W]$. When a ResNet stage transitions to a lower spatial resolution (e.g., $56 \times 56 \to 28 \times 28$ via stride 2) or increases channel depth (e.g., $64 \to 256$ or $256 \to 512$ channels), $x$ cannot be added directly to $\mathcal{F}(x)$.

- **Solution (`Sequential(downsample)`):** A **projection shortcut** applies a **$1 \times 1$ convolution** (with matching stride $S=2$ if spatial size halves, and $C_{\text{out}}$ filters to match the new channel count, plus BatchNorm) to the shortcut path $x$:

  $$\text{output} = \mathcal{F}(x) + W_s x$$

  This aligns both the spatial dimensions and the channel depth of the shortcut path with $\mathcal{F}(x)$ so element-wise addition remains valid.

### 6. ResNet V1 (Post-Activation) vs. ResNet V2 (Pre-Activation)

- **Original ResNet V1:** Places a ReLU activation **after** the element-wise addition: $x_{l+1} = \text{ReLU}(\mathcal{F}(x_l) + x_l)$. Because the shortcut signal passes through ReLU after each block, the identity pathway is not completely free of non-linearities.
- **ResNet V2 (He et al., 2016):** Moves BatchNorm and ReLU **inside** the residual branch before the convolutions ($\text{BN} \to \text{ReLU} \to \text{Conv} $) and **avoids all nonlinearities in the residual (shortcut) pathway itself**:

  $$x_{l+1} = \mathcal{F}(x_l) + x_l$$

  Keeping the shortcut path completely clean of ReLU nonlinearities allows unimpeded identity signal and gradient propagation from the very last layer all the way to the very first layer (enabling $1{,}000+$-layer ResNets).

### ELI5

Imagine water flowing down a tall 152-step mountain staircase to reach a garden at the bottom:

- **Plain Network (No Skip Connections):** The water has to splash across every single stone step one by one. At each step, friction and evaporation absorb a fraction of the water (multiplying by $<1$). By step 152, the water has completely dried up (vanishing gradient), and the plants at the bottom get nothing.
- **ResNet (With Skip Connections):** Alongside every pair of stone steps, you build a smooth frictionless bypass pipe (the $+x$ identity shortcut). Even if a set of steps is clogged or rocky ($\frac{\partial \mathcal{F}}{\partial x} \approx 0 $), water flows freely through the $+1$ bypass pipe all the way down to the bottom of the mountain.

## Worked Examples

### Example 1: Numerical Gradient Flow Comparison (Plain 10-Block vs. ResNet 10-Block)

Suppose a network consists of $10$ sequential blocks, and within each block the Jacobian (local derivative) of the convolutional transformation $\mathcal{F}_k$ has magnitude $\left\lvert\frac{\partial \mathcal{F}_k}{\partial x_k}\right\rvert = 0.2$. Suppose the gradient at the output of block 10 is $\frac{\partial \mathcal{L}}{\partial x_{10}} = 1.0$.

1. **Plain Network ($x_{k+1} = \mathcal{F}_k(x_k) $):**

   $$\left\lvert\frac{\partial \mathcal{L}}{\partial x_0}\right\rvert = 1.0 \times \prod_{k=0}^{9} \left\lvert\frac{\partial \mathcal{F}_k}{\partial x_k}\right\rvert = (0.2)^{10} = \mathbf{1.024 \times 10^{-7}} \quad (\text{Vanished})$$

2. **ResNet V2 ($x_{k+1} = \mathcal{F}_k(x_k) + x_k $):**
   At each block, the local derivative is $\frac{\partial x_{k+1}}{\partial x_k} = \frac{\partial \mathcal{F}_k}{\partial x_k} + 1 = 0.2 + 1 = 1.2$ (or even if $\frac{\partial \mathcal{F}_k}{\partial x_k} = 0$, the factor is $1.0$). Even if every $\frac{\partial \mathcal{F}_k}{\partial x_k} = 0$, the identity highway transmits $\left\lvert\frac{\partial \mathcal{L}}{\partial x_0}\right\rvert = 1.0 \times 1^{10} = \mathbf{1.0}$ directly to the first layer without decay.

### Example 2: Parameter Savings of the ResNet-50 "Wide-Narrow-Wide" Bottleneck Block

Suppose an intermediate ResNet-50 feature map has $256$ channels ($H \times W \times 256 $). Compare the number of learnable weights (ignoring biases and BatchNorm) in:

- **Option A (Standard 2-Layer Block at full 256 width):** Two $3 \times 3$ convolutions mapping $256 \to 256 \to 256$:

  $$N_{\text{standard}} = 2 \times (3 \times 3 \times 256 \times 256) = 2 \times 589{,}824 = \mathbf{1{,}179{,}648\text{ weights}}$$

- **Option B (ResNet-50 "Wide-Narrow-Wide" Bottleneck Block: $256 \to 64 \to 64 \to 256$):**
  1. $1 \times 1$ Conv ($256 \to 64 $): $1 \times 1 \times 256 \times 64 = 16{,}384$ weights
  2. $3 \times 3$ Conv ($64 \to 64 $): $3 \times 3 \times 64 \times 64 = 36{,}864$ weights
  3. $1 \times 1$ Conv ($64 \to 256 $): $1 \times 1 \times 64 \times 256 = 16{,}384$ weights

  $$N_{\text{bottleneck}} = 16{,}384 + 36{,}864 + 16{,}384 = \mathbf{69{,}632\text{ weights}}$$

- **Comparison:** The Wide-Narrow-Wide bottleneck block uses **$\frac{1{,}179{,}648}{69{,}632} \approx 17\times$ fewer parameters** (and $17\times$ fewer FLOPs) while increasing depth from 2 layers to 3 layers.

## Practice Questions

**Q1.** Explain why a 152-layer plain CNN fails to train effectively, and show mathematically how ResNet's skip connection $\text{output} = \mathcal{F}(x) + x$ resolves this problem.

> **Answer:** In a 152-layer plain CNN, backpropagation multiplies the loss gradient by the weight matrix Jacobian at every layer: $\frac{\partial \mathcal{L}}{\partial x_0} = \frac{\partial \mathcal{L}}{\partial x_L} \prod_l \frac{\partial x_{l+1}}{\partial x_l}$. Repeated multiplication causes the gradient to shrink exponentially toward zero (vanishing gradient), starving early layers of updates. In ResNet, the output of a block is $y = \mathcal{F}(x) + x$, so its backward gradient is $\frac{\partial \mathcal{L}}{\partial x} = \frac{\partial \mathcal{L}}{\partial y} \left(\frac{\partial \mathcal{F}(x)}{\partial x} + 1\right)$. The additive $+1$ term from the identity shortcut ensures that gradients flow directly backward to earlier layers even if $\frac{\partial \mathcal{F}(x)}{\partial x}$ is near zero.

**Q2.** Describe the 3-layer "Wide-Narrow-Wide" bottleneck block used in ResNet-50, 101, and 152 (including filter sizes and example channel counts), and state why it is used instead of two $3 \times 3$ convolutions.

> **Answer:** The bottleneck block consists of three convolutional layers:
>
> 1. **Wide $\to$ Narrow ($1 \times 1$ Conv, e.g., $256 \to 64$ channels):** Reduces channel dimensionality by $4\times$.
> 2. **Narrow $\to$ Narrow ($3 \times 3$ Conv, e.g., $64 \to 64$ channels):** Performs spatial feature extraction at the lower channel dimension.
> 3. **Narrow $\to$ Wide ($1 \times 1$ Conv, e.g., $64 \to 256$ channels):** Restores the original channel dimensionality so the identity shortcut $+x$ can be added.
>
> This design drastically reduces the number of parameters and multiply-add operations ($69{,}632$ weights vs. $1.18\text{M}$ weights for two $3 \times 3 \times 256$ layers) while preserving the ability to learn complex features in very deep networks.

**Q3.** What constraint must hold between $\mathcal{F}(x)$ and $x$ for the residual addition $\mathcal{F}(x) + x$ to be valid, and how does ResNet handle stages where spatial resolution or channel depth changes?

> **Answer:** Because $\mathcal{F}(x) + x$ is an element-wise tensor addition, $\mathcal{F}(x)$ and $x$ must have the exact same tensor shape $[N, C, H, W]$. When a residual block downsamples the spatial resolution (e.g., stride $2$, $56 \times 56 \to 28 \times 28$) or changes the channel depth (e.g., $256 \to 512$), ResNet applies a `downsample` projection path to the shortcut connection consisting of a **$1 \times 1$ convolution** (with matching stride and output channel count, followed by BatchNorm), computing $\mathcal{F}(x) + W_s x$.

**Q4.** How does ResNet V2 differ architecturally from the original ResNet V1 residual block?

> **Answer:** In the original ResNet V1 block, a ReLU non-linearity is applied *after* the element-wise addition of the residual branch and the shortcut path ($\text{ReLU}(\mathcal{F}(x) + x) $), meaning the shortcut path still passes through a non-linearity at every block. In ResNet V2 (pre-activation ResNet), the BatchNorm and ReLU activations are moved inside the residual branch $\mathcal{F}(x)$, **avoiding all nonlinearities in the residual (shortcut) pathway itself** so the identity highway remains completely clean from input to output.

**Q5.** What empirical training-time evidence directly demonstrates the effect of skip connections on early-layer learning speed, and what were ResNet's headline results in 2015?

> **Answer:** Tracking the **gradient norm ($\approx$ learning speed)** of early layers over training iterations shows that networks **with skip connections** maintain high, steady gradient norms, whereas plain networks without skip connections suffer from rapidly decaying gradient norms. In 2015, ResNet won the ILSVRC'15 classification challenge with a **$3.57\%$ top-5 error** and swept all classification and detection competitions in both ILSVRC'15 and COCO'15, subsequently replacing VGG as the standard feature-extraction backbone in computer vision.

---

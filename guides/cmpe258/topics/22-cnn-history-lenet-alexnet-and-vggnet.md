# CNN History - LeNet, AlexNet, and VGGNet

> **Final exam weight:** Module 1, Pre-Midterm Deep Learning Foundations: **25% of the exam** (pre-midterm), the instructor's figure. Topic: Activations and CNN architectures, about **8.3% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M1 | phase=pre | topic="Activations and CNN architectures" | weight=25.0% -->

## Overview

The modern deep learning era in computer vision evolved through a clear sequence of milestone Convolutional Neural Network (CNN) architectures. **LeNet-5 (1998)** established the foundational template of stacking Convolutional, Pooling (subsampling), and Fully-Connected layers trained end-to-end with gradient descent for document and handwritten digit recognition. Fourteen years later, **AlexNet (2012)** scaled this paradigm to high-resolution natural images on the ImageNet Large Scale Visual Recognition Challenge (ILSVRC), winning by a historic margin and igniting the modern deep learning boom through ReLU activations, Dropout regularization, multi-GPU training, and heavy data augmentation.

Building on AlexNet's breakthrough, **VGGNet (2014)** demonstrated that replacing large, heterogeneous convolutional filters ($11 \times 11$ and $5 \times 5$) with a deep, uniform stack of small **$3 \times 3$ filters** (16 to 19 layers) significantly improved feature representation while keeping convolutional parameter counts controlled. Studying LeNet-5, AlexNet, and VGGNet together reveals how activation choices, filter factorization, depth, and dense classification heads shaped early deep vision architectures.

## Key Concepts

### 1. LeNet-5 (LeCun et al., 1998)

Presented in *"Gradient-based learning applied to document recognition"*, **LeNet-5** was one of the earliest successful industrial CNNs (deployed to read handwritten digits on bank checks):

- **Architecture:** Takes a $32 \times 32 \times 1$ grayscale input and passes it through **2 Convolutional layers** interleaved with subsampling (average pooling) layers, followed by **3 Fully-Connected layers** (totaling 5 weight layers and roughly $60{,}000$ parameters).
- **Activations:** Used saturating **Tanh / Sigmoid** activation functions, which worked for shallow 5-layer digit networks but slowed down training on deeper architectures.

### 2. AlexNet (Krizhevsky, Sutskever, and Hinton, 2012)

**AlexNet** won the 2012 ImageNet competition (reducing top-5 error to $15.3\%$) and is credited with **starting the Deep Learning boom**. It is an **8-layer deep CNN** (5 Convolutional layers + 3 Fully-Connected layers) containing **over 60 million parameters**.

Key innovations introduced or popularized by AlexNet:

1. **ReLU Activation Function:** Replaced the slow saturating Tanh/Sigmoid functions of LeNet-5 with the non-saturating Rectified Linear Unit $\text{ReLU}(x) = \max(0, x)$, making training simpler and several times faster.
2. **Dropout for Regularization:** Applied Dropout ($p = 0.5 $) in the large fully-connected layers (`FC6` and `FC7`, each with 4,096 units) to prevent severe overfitting.
3. **Multi-GPU Training:** Trained across **two NVIDIA GTX 580 3GB GPUs** in parallel for 5 to 6 days, splitting feature maps across GPUs to overcome single-GPU memory limits.
4. **Heavy Data Augmentation:** Employed image translations, horizontal reflections (flipping), random $224 \times 224$ patch extractions (cropping), jittering, and PCA color normalization to expand the effective training set.
5. **Overlapping Pooling:** Used $3 \times 3$ max-pooling windows with stride $S = 2$ (so adjacent windows overlap by 1 pixel), which reduced top-1 error by $0.4\%$ and top-5 error by $0.3\%$ compared to non-overlapping $2 \times 2$, stride-2 pooling.
6. **Local Response Normalization (LRN):** Applied after ReLU activations to normalize neuron activity across neighboring channels at the same spatial position (creating lateral inhibition).

### 3. VGGNet (Simonyan and Zisserman, 2014)

**VGGNet** (Visual Geometry Group, Oxford; $7.3\%$ top-5 error in ILSVRC 2014) pushed CNN depth to **16 to 19 weight layers** (VGG16 and VGG19) by enforcing a strict, **uniform architecture**:

1. **Small $3 \times 3$ Receptive Fields Throughout:** Replaced AlexNet's large $11 \times 11$ (stride 4) and $5 \times 5$ filters with exclusively **$3 \times 3$ convolutional filters** (stride 1, padding 1) paired with $2 \times 2$ max-pooling layers (stride 2).
   - *Why two $3 \times 3$ convs beat one $5 \times 5$ conv:* A stack of two $3 \times 3$ conv layers has the exact same effective receptive field ($5 \times 5 $) as a single $5 \times 5$ layer, and three $3 \times 3$ layers have the same effective receptive field ($7 \times 7 $) as a single $7 \times 7$ layer, but the $3 \times 3$ stack inserts **more non-linear ReLU activations** (capturing more complex features) while requiring **fewer parameters** ($2 \times 3^2 C^2 = 18C^2$ vs. $5^2 C^2 = 25C^2$, and $3 \times 3^2 C^2 = 27C^2$ vs. $7^2 C^2 = 49C^2$).
2. **Uniform Design:** Maintaining the exact same $3 \times 3$ filter size and $2 \times 2$ pooling configuration throughout made the network easy to understand, implement, and scale. Whenever a $2 \times 2$ pooling layer halves spatial dimensions, the number of channels is doubled ($64 \to 128 \to 256 \to 512 $).
3. **Dropping Local Response Normalization (LRN):** VGGNet explicitly dropped AlexNet's LRN because empirical tests showed LRN increased memory consumption and training time without improving accuracy.
4. **Storage Footprint Bottleneck (>533 MB):** Despite using small $3 \times 3$ convolutional kernels, VGG16 contains roughly **138 million parameters** (over **533 MB** on disk in 32-bit float) because of its overall depth and, above all, its three massive Fully-Connected layers at the end ($7 \times 7 \times 512 = 25{,}088 \to 4{,}096 \to 4{,}096 \to 1{,}000$, where the first FC layer alone holds $25{,}088 \times 4{,}096 \approx 102.7\text{M}$ parameters).

### 4. Comparative Summary: LeNet-5 vs. AlexNet vs. VGGNet

| Feature | LeNet-5 (1998) | AlexNet (2012) | VGG16 / VGG19 (2014) |
| :--- | :--- | :--- | :--- |
| **Depth (Weight Layers)** | 5 layers (2 Conv, 3 FC) | 8 layers (5 Conv, 3 FC) | 16 or 19 layers (13/16 Conv, 3 FC) |
| **Filter Sizes** | $5 \times 5$ | $11 \times 11, 5 \times 5, 3 \times 3$ | Uniform $3 \times 3$ throughout |
| **Activation** | Tanh / Sigmoid | ReLU | ReLU |
| **Pooling** | $2 \times 2$ Average Pool (stride 2) | $3 \times 3$ Overlapping Max Pool (stride 2) | $2 \times 2$ Max Pool (stride 2) |
| **Normalization / Reg.** | None | LRN + Dropout ($0.5 $) + Data Aug | Dropout ($0.5 $) + Data Aug (No LRN) |
| **Approximate Parameters** | $\sim 60\text{K}$ | $\sim 60\text{ Million}$ | $\sim 138\text{ Million}$ ($>533\text{ MB} $) |
| **Headline Contribution** | Pioneered Conv-Pool-FC pipeline | Started DL boom on ImageNet (2 GPUs) | Proved uniform small $3\times 3$ filters at depth |

### ELI5

- **LeNet-5** is the Wright brothers' biplane: small, lightweight, and built to read black-and-white zip codes and bank check numbers, proving that Convolutional + Pooling + Dense layers could fly.
- **AlexNet** is the first supersonic jet: powered by twin GPUs, switching from sluggish Tanh fuel to fast ReLU fuel, and adding Dropout safety seatbelts so a 60-million-parameter network could crush the ImageNet challenge without crashing into overfitting.
- **VGGNet** is the modular skyscraper built entirely out of standardized $3 \times 3$ Lego bricks: instead of crafting custom $11 \times 11$ and $5 \times 5$ beams for different floors like AlexNet, VGG showed you can build a much taller 16-to-19-story tower using only uniform $3 \times 3$ bricks, though its giant 4,096-unit penthouse (FC layers) makes the building weigh over 533 MB.

## Worked Examples

### Example 1: Why Stacking 3x3 Filters Beats a Single Large Filter (VGG Principle)

Suppose a feature map has $C$ input channels and $C$ output channels at every layer. Compare:

- **Option A:** One $7 \times 7$ convolutional layer.
- **Option B:** Three stacked $3 \times 3$ convolutional layers (stride 1).

**Step 1: Compare Effective Receptive Field**

Using $RF_l = RF_{l-1} + (F_l - 1)$ for stride 1:

- Layer 1 ($3 \times 3 $): $RF_1 = 1 + (3 - 1) = 3 \implies 3 \times 3$
- Layer 2 ($3 \times 3 $): $RF_2 = 3 + (3 - 1) = 5 \implies 5 \times 5$
- Layer 3 ($3 \times 3 $): $RF_3 = 5 + (3 - 1) = 7 \implies 7 \times 7$

Thus, three stacked $3 \times 3$ layers cover the **exact same $7 \times 7$ spatial receptive field** as a single $7 \times 7$ layer, while applying **3 ReLU non-linearities** instead of 1.

**Step 2: Compare Parameter Count (ignoring biases)**

- **Single $7 \times 7$ layer:** $7 \times 7 \times C \times C = 49C^2$ parameters.
- **Three $3 \times 3$ layers:** $3 \times (3 \times 3 \times C \times C) = 27C^2$ parameters.
- **Savings:** $\frac{49C^2 - 27C^2}{49C^2} = \frac{22}{49} \approx \mathbf{44.9\%\text{ fewer parameters}}$ (for example, when $C = 256$, $27(256)^2 = 1.77\text{M}$ vs. $49(256)^2 = 3.21\text{M}$ parameters).

### Example 2: Where Do VGG16's 138M Parameters (>533 MB) Come From?

Calculate the parameters in VGG16's first Fully-Connected layer (`FC6`) after the final $2 \times 2$ max-pooling layer outputs a $7 \times 7 \times 512$ volume:

1. Flatten $7 \times 7 \times 512 = 25{,}088$ inputs.
2. Connect to $4{,}096$ neurons in `FC6`:

   $$N_{\text{FC6}} = 25{,}088 \times 4{,}096 + 4{,}096 = 102{,}764{,}544 \approx \mathbf{102.8\text{M parameters}}$$

3. Connect `FC6` ($4{,}096 $) to `FC7` ($4{,}096 $):

   $$N_{\text{FC7}} = 4{,}096 \times 4{,}096 + 4{,}096 = 16{,}781{,}312 \approx \mathbf{16.8\text{M parameters}}$$

4. Connect `FC7` ($4{,}096 $) to `FC8` ($1{,}000$ ImageNet classes):

   $$N_{\text{FC8}} = 4{,}096 \times 1{,}000 + 1{,}000 = 4{,}097{,}000 \approx \mathbf{4.1\text{M parameters}}$$

Total across the 3 FC layers: $102.8\text{M} + 16.8\text{M} + 4.1\text{M} \approx \mathbf{123.6\text{M parameters}}$ (nearly $90\%$ of VGG16's entire $138\text{M}$ parameters), whereas all 13 convolutional layers combined use only $\approx 14.7\text{M}$ parameters. Storing $138\text{M}$ 32-bit floats ($4\text{ bytes}$ each) requires $138 \times 10^6 \times 4 \approx \mathbf{552\text{ MB}}$ ($>533\text{ MB} $).

## Practice Questions

**Q1.** What was LeNet-5 (1998) designed for, what were its three core building-block layer types, and why did its activation function choice become a bottleneck for deeper networks?

> **Answer:** LeNet-5 was designed for handwritten digit and document recognition (such as reading bank checks) and established the classic CNN pipeline of stacked **Convolutional layers**, **Pooling (subsampling) layers**, and **Fully-Connected layers**. However, LeNet-5 used saturating **Tanh and Sigmoid** activation functions, whose derivatives vanish toward zero in the tails and significantly slow down gradient-based training as networks grow deeper.

**Q2.** List five major technical or hardware innovations that enabled AlexNet (2012) to win ILSVRC 2012 and launch the deep learning boom.

> **Answer:**
>
> 1. **ReLU Activation:** Replaced Tanh/Sigmoid with non-saturating ReLU, making training much faster and simpler.
> 2. **Dropout Regularization:** Introduced Dropout in the large fully-connected layers to prevent overfitting across its $>60\text{M}$ parameters.
> 3. **Multi-GPU Training:** Trained across two NVIDIA GTX 580 3GB GPUs in parallel for 5 to 6 days.
> 4. **Extensive Data Augmentation:** Used random translations, horizontal reflections, patch cropping, jittering, and color normalization.
> 5. **Overlapping Max Pooling and Local Response Normalization (LRN):** Used $3 \times 3$ stride-2 overlapping pooling (reducing top-1 error by $0.4\%$ and top-5 error by $0.3\%$) and post-ReLU cross-channel LRN.

**Q3.** What is Local Response Normalization (LRN) in AlexNet, where was it applied, and why did VGGNet abandon it?

> **Answer:** In AlexNet, LRN was applied immediately after the ReLU activation function to normalize a neuron's activity across neighboring channels at the same spatial location within the same layer. VGGNet abandoned LRN because experiments showed that LRN increased memory consumption and training time without providing any reduction in classification error.

**Q4.** Explain the two core design principles of VGGNet (2014) and demonstrate mathematically why replacing a $5 \times 5$ filter with two stacked $3 \times 3$ filters is advantageous.

> **Answer:** VGGNet's two core principles are **small $3 \times 3$ receptive fields** and a **uniform architecture** (repeating $3 \times 3$ stride-1 convolutions and $2 \times 2$ stride-2 max pooling throughout all 16 to 19 layers). Two stacked $3 \times 3$ layers have an effective receptive field of $5 \times 5$, matching a single $5 \times 5$ filter, but: (1) they apply two ReLU non-linearities instead of one, making the decision function more discriminative, and (2) for $C$ channels, two $3 \times 3$ layers require $2 \times (3^2 C^2) = 18C^2$ parameters compared to $5^2 C^2 = 25C^2$ for a single $5 \times 5$ layer (a $28\%$ reduction in convolutional weights).

**Q5.** If VGG16 uses parameter-efficient $3 \times 3$ filters in all of its convolutional layers, why does the saved model file still exceed $533\text{ MB}$?

> **Answer:** While VGG16's 13 convolutional layers are relatively compact ($\approx 14.7\text{M}$ parameters), the network ends with three massive Fully-Connected layers (`FC6` with $25{,}088 \times 4{,}096 \approx 102.8\text{M}$ weights, `FC7` with $4{,}096 \times 4{,}096 \approx 16.8\text{M}$ weights, and `FC8` with $4{,}096 \times 1{,}000 \approx 4.1\text{M}$ weights). Combined with its 16-layer depth, those dense layers bring the total parameter count to $\sim 138\text{M}$ parameters, which requires over $533\text{ MB}$ when stored as 32-bit floating-point numbers.

---

# CNN Backbones: ResNet (Residual Learning and the Bottleneck Block)

> **Final exam weight:** Module 1, Modern 2D Object Detection and Transformer Detectors: **20% of the exam** (pre-midterm), the instructor's figure. Topic: Convolutional neural network (CNN) backbones and feature aggregation, about **6.7% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

## Overview

ResNet (He et al., 2015) solved the optimization degradation problem that previously prevented very deep convolutional networks from training effectively. Instead of forcing a stack of convolutional layers to approximate an entire target mapping $H(x)$ from scratch, residual learning reformulates each block to learn a residual correction $F(x) = H(x) - x$. A skip (identity) connection carries the input $x$ directly around the convolutional branch and adds it back, producing:

$$
y = F(x) + x
$$

followed by a rectified linear unit (ReLU) activation. During backpropagation, the identity shortcut provides an unimpeded additive path for gradients to flow backward across dozens or hundreds of layers, preventing vanishing gradients and making deep backbones reliably trainable.

When ResNet serves as an object detection backbone, its final global average pooling and fully connected classification layers are truncated. Detection requires spatial location cues across multiple object scales rather than a single image-level class vector. Intermediate stages, commonly denoted $C_3$, $C_4$, and $C_5$ (at spatial strides $8$, $16$, and $32 $), are extracted as multi-scale feature maps and passed into a detection neck such as an Feature Pyramid Network (FPN).

To keep deep variants such as ResNet-50, ResNet-101, and ResNet-152 computationally tractable, ResNet replaces pairs of full-width $3 \times 3$ convolutions with a three-layer bottleneck block: a $1 \times 1$ convolution that reduces channels from $C$ to $C/4$, a $3 \times 3$ spatial convolution operating at width $C/4$, and a second $1 \times 1$ convolution that expands channels back from $C/4$ to $C$. Surrounding the expensive $3 \times 3$ spatial filter with lightweight $1 \times 1$ projections lowers both parameter count and floating-point operations (FLOPs) dramatically while preserving channel capacity at the residual interface.

Even with residual learning and bottlenecks, detection backbones face an inherent tension between semantic depth and spatial resolution. Deeper stages like $C_5$ undergo heavy downsampling and encode rich semantic identity, but lose fine spatial detail needed to localize small or distant road objects. Earlier stages like $C_3$ preserve fine spatial grids at the cost of weaker semantics. Balancing semantic depth against spatial resolution is therefore a central design constraint in detection backbones.

## Key Concepts

- **Residual learning intuition:** Each block learns a residual correction $F(x)$ added to an identity shortcut $x$, yielding $y = F(x) + x$, which is easier to optimize than learning the full mapping directly.
- **Gradient flow:** During backpropagation, $\frac{\partial y}{\partial x} = \frac{\partial F(x)}{\partial x} + I$, ensuring an unobstructed gradient path even when layer weights are small.
- **Truncation for detection:** Classification heads collapse spatial geometry into a single vector, so detection pipelines truncate ResNet before global pooling and extract intermediate stages $C_3$, $C_4$, and $C_5$ for the neck.
- **Bottleneck block structure:** $1 \times 1$ convolution ($C \to C/4 $), $3 \times 3$ convolution ($C/4 \to C/4 $), $1 \times 1$ convolution ($C/4 \to C $), followed by residual addition $y = F(x) + x$ and ReLU.
- **Purpose of $1 \times 1$ convolutions:** Reducing channel width by $4\times$ before the spatial $3 \times 3$ convolution and restoring it afterward slashes compute and parameter count relative to running $3 \times 3$ filters at full width $C$.
- **Semantic depth vs. spatial resolution tradeoff:** Deeper downsampled stages capture stronger semantic meaning ("what"), whereas aggressive downsampling erases fine spatial detail and degrades small-object detection ("where").

### ELI5

Training a very deep network used to get worse, not better, as layers were added. ResNet fixes this by letting each block learn only a small correction and adding it to its own input through a shortcut. The shortcut gives learning signals a clear path back through many layers. To keep the cost down, blocks squeeze the channels with cheap 1x1 convolutions, do the costly 3x3 step on the thinner version, and widen again. For detection, the final classification layers are cut off and feature maps from three depths are passed on. Deep maps know what an object is. Shallow maps know where it is.

## Worked Examples

**Bottleneck block channel flow and parameter savings.** Consider a residual block operating at channel width $C = 256$ (ignoring biases):

1. First $1 \times 1$ convolution reduces channels $256 \to 64$: $1 \times 1 \times 256 \times 64 = 16{,}384$ weights.
2. Spatial $3 \times 3$ convolution processes at width $64 \to 64$: $3 \times 3 \times 64 \times 64 = 36{,}864$ weights.
3. Second $1 \times 1$ convolution expands channels $64 \to 256$: $1 \times 1 \times 64 \times 256 = 16{,}384$ weights.
4. Residual addition and activation compute $\text{ReLU}(F(x) + x)$.

Total weights in the bottleneck block:

$$
P_{\text{bottleneck}} = 16{,}384 + 36{,}864 + 16{,}384 = 69{,}632
$$

By comparison, even a single $3 \times 3$ convolution at full width $256 \to 256$ requires:

$$
P_{3 \times 3} = 3 \times 3 \times 256 \times 256 = 589{,}824
$$

and a basic two-layer $3 \times 3$ residual block requires $2 \times 589{,}824 = 1{,}179{,}648$ weights. The bottleneck design cuts parameters and spatial FLOPs by roughly $17\times$ relative to two full-width $3 \times 3$ layers at $C = 256$, enabling deep 50-to-152-layer backbones.

**Multi-scale stage dimensions.** For an input image of size $640 \times 640$, the standard truncated ResNet feature stages have strides $8$, $16$, and $32$:

$$
C_3: 80 \times 80, \qquad C_4: 40 \times 40, \qquad C_5: 20 \times 20
$$

A distant pedestrian measuring $16 \times 32\text{ px}$ in the input image spans $2 \times 4$ cells in $C_3$, but collapses to $0.5 \times 1$ cell in $C_5$, demonstrating why relying on $C_5$ alone hurts small-object detection.

## Practice Questions

**Q1.** What optimization problem does ResNet's skip connection solve, and how does residual learning reframe each block's objective?

> **Answer:** Skip connections solve gradient degradation in very deep CNNs by providing a direct identity path for backward gradients. Rather than learning the entire desired transformation from scratch, each block learns only the residual correction $F(x)$ added to the input $x$, producing $y = F(x) + x$.

**Q2.** Why is a ResNet backbone truncated before its classification head in object detection pipelines, and which stages are exported instead?

> **Answer:** The global pooling and linear classification layers collapse spatial layout into one image-level vector, destroying object coordinates. Detection pipelines truncate those layers and extract intermediate spatial stages $C_3$, $C_4$, and $C_5$ to supply multi-scale feature maps to the detection neck.

**Q3.** Trace the channel flow through a ResNet bottleneck block starting at width $C$ and explain why it reduces compute.

> **Answer:** The block maps $C \to C/4$ via a $1 \times 1$ convolution, processes spatially at $C/4 \to C/4$ via a $3 \times 3$ convolution, expands $C/4 \to C$ via a second $1 \times 1$ convolution, and computes $\text{ReLU}(F(x) + x)$. Running the costly $3 \times 3$ spatial filter on $C/4$ channels instead of $C$ reduces its parameters and multiply-accumulate operations (MACs) by $16\times$.

**Q4.** Why is relying exclusively on the deepest ResNet stage ($C_5 $) problematic for automotive object detection?

> **Answer:** Stage $C_5$ has undergone $32\times$ spatial downsampling, giving it strong semantic abstraction at the cost of coarse spatial resolution. Small or distant road objects such as pedestrians and traffic signs occupy less than one cell at stride $32$, causing severe localization loss and missed detections.

**Q5.** What is the final step inside a standard ResNet bottleneck block, and what does it compute?

> **Answer:** The final step is elementwise addition of the convolutional residual branch $F(x)$ with the skip-connection input $x$, yielding $y = F(x) + x$, followed by a ReLU nonlinearity.

---

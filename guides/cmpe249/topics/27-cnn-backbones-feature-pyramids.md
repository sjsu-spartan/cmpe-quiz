# CNN Backbones: Feature Pyramids (FPN, PANet, BiFPN)

> **Final exam weight:** Module 1, Modern 2D Object Detection and Transformer Detectors: **20% of the exam** (pre-midterm), the instructor's figure. Topic: Convolutional neural network (CNN) backbones and feature aggregation, about **6.7% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

## Overview

Object detection in driving scenes requires recognizing targets spanning drastic scale ranges, from distant traffic lights covering a few pixels to nearby trucks spanning half the frame. Standard CNN backbones progressively downsample feature maps via strided convolutions and pooling as depth increases. This creates a structural mismatch across backbone depth: early (low-level) layers preserve high spatial resolution ("where" objects sit) but carry weak semantic abstraction, whereas deep (high-level) layers encode strong semantic identity ("what" objects are) but suffer low spatial resolution that degrades small-object localization. Feature pyramid necks fuse features across scales so that every prediction level gains both sharp spatial detail and rich semantic context.

Feature Pyramid Networks (FPN, Lin et al., CVPR 2017) resolve this mismatch with a top-down fusion pathway. Deep semantic feature maps (such as $C_5 $) are progressively upsampled and merged via lateral $1 \times 1$ convolutions with matching-resolution earlier maps ($C_4, C_3 $). In short, **FPN sends semantics downward**, enriching high-resolution shallow maps with high-level object identity so small objects can be both localized and classified accurately.

Path Aggregation Network (PANet, Liu et al., CVPR 2018) observes that in standard FPN, fine localization cues from low-level layers still have to traverse dozens of backbone layers to reach the coarsest pyramid outputs. PANet keeps FPN's top-down semantic path and appends a second **bottom-up augmentation pathway** that short-circuits low-level spatial features upward via strided convolutions and elementwise merging. Complementing FPN's downward semantic flow, **PANet sends localization evidence upward**, improving large-object box accuracy as well. The FPN + PANet neck became the standard feature-aggregation design in real-time detectors such as YOLOv4 and YOLOv5.

Bidirectional Feature Pyramid Network (BiFPN) (Bidirectional Feature Pyramid Network, Tan et al., CVPR 2020, introduced in EfficientDet) extends PANet in two key ways. First, rather than executing a single top-down pass and a single bottom-up pass, BiFPN treats one bidirectional (top-down plus bottom-up) block as a modular feature-network layer and repeats it multiple times for deeper cross-scale fusion (while pruning single-input nodes and adding same-level skip edges). Second, BiFPN introduces **learnable weighted fusion**, assigning non-negative learned scalar weights to each incoming feature branch so the network adaptively emphasizes whichever scales or directions contribute most at each fusion node instead of summing all inputs with equal weight.

## Key Concepts

- **Scale-resolution mismatch:** CNN downsampling leaves low-level features with high spatial resolution and weak semantics, and high-level features with strong semantics and low spatial resolution.
- **FPN (top-down pathway):** Uses $2\times$ upsampling and lateral $1 \times 1$ convolutions to propagate strong semantics downward from deep stages into high-resolution early stages.
- **PANet (bottom-up augmentation):** Retains FPN's top-down semantic path and adds a bottom-up path that sends fine localization evidence upward from lower levels to deeper pyramid levels.
- **Real-time detector adoption:** Both YOLOv4 and YOLOv5 adopt a PANet-style neck for multi-scale feature aggregation.
- **BiFPN repeated bidirectional layers:** Treats a bidirectional top-down/bottom-up fusion unit as one reusable layer and stacks it multiple times, enabling richer cross-scale mixing than PANet's single pass.
- **BiFPN learnable weighted fusion:** Replaces unweighted feature summation with fast normalized fusion:

$$
O = \sum_i \frac{w_i}{\epsilon + \sum_j w_j} \, I_i, \qquad w_i = \text{ReLU}(\tilde{w}_i) \ge 0
$$

so each fusion node adaptively weights its multi-scale inputs without expensive softmax exponentiation.

### ELI5

A CNN gives you two kinds of maps. Early maps are sharp but do not know what they are looking at. Deep maps know what things are but are blurry. A feature pyramid mixes them so every map is both sharp and informed. FPN passes meaning from the deep maps down to the sharp ones. PANet adds a second path that passes fine location detail back up. BiFPN repeats this two-way mixing several times and learns how much weight each incoming map should get.

## Worked Examples

**Multi-scale pyramid dimensions on a $640 \times 640$ driving frame.** Suppose a ResNet backbone outputs $C_3$ (stride $8$, $80 \times 80$, $512$ channels), $C_4$ (stride $16$, $40 \times 40$, $1024$ channels), and $C_5$ (stride $32$, $20 \times 20$, $2048$ channels), and an FPN neck standardizes pyramid width to $256$ channels:

1. Lateral $1 \times 1$ convolutions project $C_5, C_4, C_3$ all to $256$ channels while preserving their spatial grids ($20 \times 20$, $40 \times 40$, $80 \times 80 $).
2. Top-down fusion upsamples $P_5$ ($20 \times 20 \to 40 \times 40 $) and adds it to lateral $C_4$ to form $P_4$; upsamples $P_4$ ($40 \times 40 \to 80 \times 80 $) and adds it to lateral $C_3$ to form $P_3$.
3. In PANet, a bottom-up path then downsamples $N_3 = P_3$ ($80 \times 80 \to 40 \times 40 $) via stride-$2$ convolution and fuses it with $P_4$ to produce $N_4$, then downsamples $N_4$ ($40 \times 40 \to 20 \times 20 $) and fuses it with $P_5$ to produce $N_5$.

Every output scale ($80 \times 80$ for small objects, $40 \times 40$ for medium objects, $20 \times 20$ for large objects) now carries both deep semantic features and shallow localization cues.

**BiFPN fast normalized fusion calculation.** Suppose a BiFPN node fuses three input feature maps $I_1$ (backbone skip), $I_2$ (top-down), and $I_3$ (bottom-up) with ReLU-clamped learned weights $w_1 = 0.5$, $w_2 = 1.5$, $w_3 = 0.5$, and $\epsilon = 10^{-4}$:

$$
\text{Normalized weights: } \frac{0.5}{2.5001} \approx 0.20, \quad \frac{1.5}{2.5001} \approx 0.60, \quad \frac{0.5}{2.5001} \approx 0.20
$$

The node automatically allocates $60\%$ weight to the top-down semantic input and $20\%$ each to the other two branches, whereas unweighted summation would force a rigid $33.3\%$ equal split.

## Practice Questions

**Q1.** Explain the resolution-versus-semantics mismatch across CNN backbone depth that motivates feature pyramids.

> **Answer:** Progressive pooling and strided convolutions shrink spatial resolution as depth grows. Early layers retain fine spatial resolution ("where") with weak semantics, while deep layers carry strong semantics ("what") at coarse spatial resolution. Feature pyramids fuse across scales so every prediction level combines strong semantics with fine spatial detail.

**Q2.** What does "FPN sends semantics downward" mean, and which two operations implement that pathway?

> **Answer:** FPN propagates semantically strong features from deep, low-resolution layers downward into shallower, high-resolution layers. It implements this using $2\times$ spatial upsampling from deeper levels combined with lateral $1 \times 1$ convolutions that match channel counts before merging with earlier backbone maps.

**Q3.** How does PANet extend FPN, what information flows along its added path, and which You Only Look Once (YOLO) versions adopt it?

> **Answer:** PANet keeps FPN's top-down semantic path and appends a bottom-up augmentation path that downsamples and merges lower-level features back upward. This short-circuits fine localization evidence from high-resolution shallow maps up to deep pyramid levels. Both YOLOv4 and YOLOv5 implement a PANet neck.

**Q4.** Identify the two primary architectural innovations that distinguish BiFPN (EfficientDet) from PANet.

> **Answer:** First, BiFPN treats a bidirectional top-down/bottom-up unit as one reusable feature-network layer and repeats it multiple times for deeper multi-scale fusion, whereas PANet runs only one top-down and one bottom-up pass. Second, BiFPN uses learnable weighted fusion so each node adapts the importance of every input feature branch rather than summing inputs equally.

**Q5.** Why does BiFPN normalize its learned weights with $w_i / (\epsilon + \sum_j w_j)$ (with $w_i \ge 0 $) instead of leaving weights unconstrained or using standard softmax?

> **Answer:** Constraining $w_i \ge 0$ via rectified linear unit (ReLU) and dividing by the sum keeps normalized weights bounded in $[0, 1]$ for training stability, while avoiding the extra graphics processing unit (GPU) latency of exponential softmax computations.

---

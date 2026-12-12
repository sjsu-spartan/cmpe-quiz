# CNN Backbones: RegNet, Grouped Convolution, and Squeeze-and-Excitation

> **Final exam weight:** Module 1, Modern 2D Object Detection and Transformer Detectors: **20% of the exam** (pre-midterm), the instructor's figure. Topic: Convolutional neural network (CNN) backbones and feature aggregation, about **6.7% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

## Overview

RegNet ("Designing Network Design Spaces", Radosavovic et al., CVPR 2020) shifts backbone engineering away from hand-crafting a single fixed CNN toward searching a low-dimensional family of regular networks. Rather than tuning one irregular architecture, RegNet parameterizes stage widths, depths, group widths, bottleneck ratios, and stage structure to produce a predictable, smoothly scalable model family across compute regimes. This design-space methodology aligns tightly with autonomous driving deployment, where real-time embedded hardware rewards high accuracy per FLOP, regular memory locality, and predictable latency scaling as compute budgets vary across vehicle platforms.

Two lightweight architectural mechanisms underpin efficiency in RegNet and related modern CNN backbones (such as ResNeXt, RegNetY, and EfficientNet): grouped convolution and Squeeze-and-Excitation (SE) blocks.

Grouped convolution partitions the input and output channels into $G$ disjoint groups and performs spatial convolutions independently within each group. Whereas a standard convolution incurs multiply-accumulate (MAC) cost:

$$
\text{MAC}_{\text{std}} = H \cdot W \cdot K^2 \cdot C_{\text{in}} \cdot C_{\text{out}}
$$

a grouped convolution with $G$ groups runs $G$ independent sub-convolutions of width $C_{\text{in}}/G \to C_{\text{out}}/G$, reducing compute and parameter count by a factor of $G$:

$$
\text{MAC}_{\text{grp}} = G \cdot \left(H \cdot W \cdot K^2 \cdot \frac{C_{\text{in}}}{G} \cdot \frac{C_{\text{out}}}{G}\right) = \frac{H \cdot W \cdot K^2 \cdot C_{\text{in}} \cdot C_{\text{out}}}{G}
$$

The tradeoff is representation mixing: as $G$ grows large, channels in distinct groups cannot interact inside the grouped spatial convolution. Architectures such as RegNet and ResNeXt compensate by pairing grouped $3 \times 3$ convolutions with full-width $1 \times 1$ pointwise convolutions that remix information across all channels.

Squeeze-and-Excitation (SE) blocks address channel-level feature adaptation rather than spatial compute reduction. An SE block executes three steps:
1. **Squeeze:** Global average pooling collapses each channel's $H \times W$ spatial map into a single scalar summary statistic, forming a vector $z \in \mathbb{R}^C$.
2. **Excitation:** A compact two-layer multilayer perceptron (MLP) with a bottleneck reduction ratio $r$ (mapping $C \to C/r \to C$ with rectified linear unit (ReLU) and sigmoid activations) predicts per-channel importance weights $s \in (0, 1)^C$.
3. **Scale:** Each original feature map channel is multiplied by its scalar weight $s_c$, amplifying informative channels and suppressing less relevant ones.

Because SE operates on 1D channel summary vectors ($C$ scalars) instead of dense $H \times W$ spatial attention maps, its FLOP overhead is tiny. SE blocks boost accuracy cheaply in RegNetY, EfficientNet, and automotive perception backbones such as Tesla's RegNet-based vision trunk.

## Key Concepts

- **RegNet design-space paradigm:** Searches a low-dimensional family of regular networks parameterized by stage widths, depths, group count/width, bottleneck ratio, and stage structure to deliver predictable scaling across compute budgets.
- **Autonomous driving fit:** Real-time autonomous vehicle (AV) deployment prioritizes accuracy per FLOP, clean memory locality, and predictable latency scaling across hardware tiers rather than maximum parameter count.
- **Grouped convolution MAC reduction:** Dividing channels into $G$ groups cuts both parameters and MACs by a factor of $G$: $\text{MAC}_{\text{grp}} = \frac{1}{G} H W K^2 C_{\text{in}} C_{\text{out}}$.
- **Grouped convolution tradeoff and mitigation:** Large $G$ weakens cross-channel interaction because groups do not communicate; $1 \times 1$ pointwise convolutions are paired around the grouped layer to restore full cross-channel mixing.
- **Grouped convolution lineage:** Central to RegNet and ResNeXt, reducing spatial compute while preserving expressive multi-branch capacity.
- **Squeeze-and-Excitation (SE) steps:** Squeeze (global average pooling per channel), Excitation (bottleneck MLP producing per-channel sigmoid gates), Scale (channel-wise multiplication with the input feature map).
- **Why SE is computationally cheap:** It computes attention over $C$ global channel statistics rather than $H \times W$ pixel pairs, adding minimal floating-point operations (FLOPs) for consistent accuracy gains.
- **SE adoption:** Used in RegNetY, EfficientNet, and Tesla's multi-camera visual backbone.

### ELI5

RegNet asks which simple, regular family of networks gives the best accuracy for a given compute budget, instead of hand-tuning one odd design. Two tricks keep cost low. Grouped convolution splits channels into teams that work separately, which cuts the multiplications by the number of teams, and 1x1 convolutions then let the teams share information again. A Squeeze-and-Excitation block summarizes each channel with one number, learns which channels matter, and turns the important ones up. That costs very little compute.

## Worked Examples

**Grouped convolution MAC comparison.** Consider a $3 \times 3$ convolution ($K = 3 $) over a $56 \times 56$ feature map with $C_{\text{in}} = C_{\text{out}} = 256$.

For a standard convolution ($G = 1 $):

$$
\text{MAC}_{\text{std}} = 56 \times 56 \times 3^2 \times 256 \times 256 = 1{,}849{,}688{,}064 \approx 1.85\text{ GMACs}
$$

For a grouped convolution with $G = 8$ groups (each group has $32$ input and $32$ output channels):

$$
\text{MAC}_{\text{grp}} = \frac{1{,}849{,}688{,}064}{8} = 231{,}211{,}008 \approx 0.231\text{ GMACs}
$$

Grouping with $G = 8$ cuts spatial MACs and weights by $8\times$. A follow-up $1 \times 1$ mixing convolution costs $56 \times 56 \times 1 \times 256 \times 256 \approx 0.206\text{ GMACs}$, so the combined grouped $3 \times 3$ plus $1 \times 1$ mixing step ($0.437\text{ GMACs} $) still saves more than $4\times$ compute over a standard $3 \times 3$ layer while restoring cross-channel mixing.

**SE block cost vs. spatial feature size.** For the same $56 \times 56 \times 256$ feature map and SE bottleneck reduction ratio $r = 16$ (hidden size $256 / 16 = 16 $), the Excitation MLP performs:

$$
\text{MAC}_{\text{SE-MLP}} = 256 \times 16 + 16 \times 256 = 8{,}192\text{ MACs}
$$

Even including the global average pool ($56 \times 56 \times 256 = 802{,}816$ additions) and channel scaling ($802{,}816$ multiplications), total SE overhead is under $0.002\text{ GMACs}$, less than $1\%$ of the grouped $3 \times 3$ convolution's cost.

## Practice Questions

**Q1.** How does RegNet's design-space methodology differ from hand-designing a single CNN architecture, and why does it suit autonomous driving?

> **Answer:** Instead of crafting one fixed architecture, RegNet parameterizes widths, depths, group widths, bottleneck ratios, and stage structure to find a regular, smoothly scalable model family. This suits autonomous driving because real-time deployment rewards accuracy per FLOP, regular memory locality, and predictable scaling across compute budgets.

**Q2.** Using the MAC cost equations, explain how doubling the number of groups $G$ affects a grouped convolution's compute cost and cross-channel expressiveness.

> **Answer:** Because $\text{MAC}_{\text{grp}} = (H W K^2 C_{\text{in}} C_{\text{out}}) / G$, doubling $G$ halves both MACs and parameters in the grouped layer. However, larger $G$ restricts each filter to a smaller channel subset, weakening cross-channel interaction unless compensated by $1 \times 1$ mixing convolutions.

**Q3.** Why does increasing the number of groups $G$ in a $3 \times 3$ layer lower its compute, and what must a backbone add to keep the layer useful?

> **Answer:** Each group processes only $C_{\text{in}}/G$ input channels into $C_{\text{out}}/G$ output channels, so total MACs and parameters fall in proportion to $G$. Because each filter then sees only a subset of channels, cross-channel interaction weakens, so backbones pair the grouped layer with $1 \times 1$ convolutions that remix all channels.

**Q4.** Describe the three steps of a Squeeze-and-Excitation (SE) block and what tensor shape each produces for an input of shape $C \times H \times W$.

> **Answer:** Squeeze applies global average pooling per channel to produce a $C$-element summary vector. Excitation feeds that vector through a bottleneck MLP ($C \to C/r \to C$ with ReLU and sigmoid) to emit $C$ channel weights in $(0, 1)$. Scale multiplies each $H \times W$ channel slice of the input by its learned scalar weight, returning a reweighted $C \times H \times W$ tensor.

**Q5.** Why is an SE block far cheaper than dense spatial self-attention, and which production-relevant backbones incorporate SE?

> **Answer:** SE computes weights over a $C$-dimensional vector of pooled channel statistics rather than pairwise interactions over all $H \times W$ spatial locations, keeping FLOPs negligible. SE blocks are used in RegNetY, EfficientNet, and Tesla's visual perception backbone.

---

# CNN Backbones: RegNet, Grouped Convolution, and Squeeze-and-Excitation

## Overview

RegNet, introduced under the framing "Designing Network Design Spaces," takes a fundamentally different approach to building CNN backbones compared to hand-designing a single fixed architecture. Rather than proposing one network, RegNet searches a low-dimensional family of regular networks by parameterizing properties such as widths, depths, number of groups, bottleneck ratio, and overall stage structure. The deck states explicitly that the goal is not to find the single most complex network, but to produce a predictable, scalable family of networks that behaves consistently across different compute budgets. This design-space view is directly connected to autonomous driving deployment: real-time AV systems reward accuracy per FLOP, memory locality, and predictable scaling behavior as compute budgets change, all of which RegNet's design-space search is built to target.

Two specific architectural mechanisms underlie RegNet's efficiency, and the deck covers both: grouped convolution and Squeeze-and-Excitation (SE) blocks. Grouped convolution works by dividing the input channels into G groups and performing convolution independently within each group, rather than mixing all channels together as in a standard convolution. The deck gives the compute cost explicitly: standard convolution has a multiply-accumulate (MAC) cost proportional to H*W*K^2*C_in*C_out, while grouped convolution's MAC cost is that same quantity divided by G. In other words, increasing the number of groups reduces compute cost roughly proportionally. However, this comes with a real tradeoff: as G grows very large, cross-channel interaction weakens, because channels in different groups never get to influence each other directly. The deck notes this weakening must be compensated for, typically with 1x1 convolutions that mix channels after the grouped convolution.

Squeeze-and-Excitation (SE) blocks address a different problem: giving the network a lightweight way to reweight channels based on their global importance. The deck describes SE as a three-step process. First, Squeeze: a global average pool collapses each channel's spatial map down to a single number, summarizing that channel's overall activation. Second, Excitation: those per-channel summary values are fed into a small MLP with a bottleneck (a narrow hidden layer), which learns a per-channel importance weight. Third, Scale: the original feature maps are multiplied by these learned per-channel weights, amplifying useful channels and suppressing less useful ones.

The deck describes SE as "cheap" specifically because it operates on channel-level statistics (a single number per channel) rather than on dense, per-pixel spatial attention maps, which would be far more expensive to compute. SE-like blocks are used in RegNetY and EfficientNet to improve accuracy with only modest computational overhead, and the deck also connects this component to Tesla's backbone design. In the deck's broader summary table synthesizing these backbone engineering constraints, grouped convolution is explicitly attributed to the RegNet and ResNeXt lines of work, with its stated role being to reduce computation while retaining expressiveness, distinguishing it from SE's role of channel-wise reweighting.

## Key Concepts

- **RegNet's core idea:** a design-space search over a low-dimensional family of regular networks, parameterizing widths, depths, groups, bottleneck ratio, and stage structure, aiming for a predictable, scalable family across compute budgets rather than one hand-crafted architecture.
- **Autonomous driving motivation for RegNet-style design:** real-time deployment rewards accuracy per FLOP, memory locality, and predictable scaling, which RegNet's design-space search directly targets.
- **Grouped convolution cost formula:** standard convolution MACs scale as H*W*K^2*C_in*C_out; grouped convolution (G groups) scales as that quantity divided by G.
- **Grouped convolution tradeoff:** larger G reduces compute but weakens cross-channel interaction unless compensated by 1x1 mixing convolutions.
- **Squeeze-and-Excitation's three steps:** Squeeze (global average pool per channel), Excitation (feed summary values to a bottlenecked MLP), Scale (multiply original features by the learned per-channel weights).
- **Why SE is "cheap":** it operates on channel statistics (one value per channel), not dense spatial attention maps.
- **Where SE is used:** RegNetY, EfficientNet, and described as part of Tesla's backbone.
- **Summary table attribution:** Grouped Convolution is based on RegNet and ResNeXt, with the role of reducing computation while retaining expressiveness.

## Worked Examples

**Grouped convolution MAC cost comparison (as given in the deck):**

- Standard convolution MACs: H * W * K^2 * C_in * C_out
- Grouped convolution MACs (G groups): (H * W * K^2 * C_in * C_out) / G

This shows that compute cost scales inversely with the number of groups G, a shape/cost-counting relationship rather than a full mathematical derivation, used to justify why grouped convolution reduces computation relative to standard convolution.

## Practice Questions

**Q1.** How does RegNet's approach to backbone design differ philosophically from hand-designing a single CNN architecture?

> **Answer:** Instead of proposing one fixed architecture, RegNet searches a low-dimensional design space by parameterizing widths, depths, number of groups, bottleneck ratio, and stage structure. The goal, per the deck, is not the single most complex network but a predictable, scalable family of networks that behaves consistently across different compute budgets.

**Q2.** Using the deck's MAC cost formulas, explain what happens to compute cost when the number of groups G in a grouped convolution is doubled.

> **Answer:** Since grouped convolution MACs scale as (H*W*K^2*C_in*C_out) / G, doubling G approximately halves the compute cost relative to the previous group count, since the cost is inversely proportional to G.

**Q3.** What is the downside of using a very large number of groups G in grouped convolution, and how is it typically mitigated?

> **Answer:** A very large G weakens cross-channel interaction, since channels in separate groups cannot influence each other within the grouped convolution itself. The deck notes this is typically compensated for using 1x1 convolutions, which mix information across channels after the grouped convolution step.

**Q4.** Walk through the three steps of a Squeeze-and-Excitation block and explain what each step computes.

> **Answer:** Squeeze applies global average pooling to each channel, collapsing its spatial map into a single summary value. Excitation feeds these per-channel values into a small MLP with a bottleneck layer, producing a learned importance weight per channel. Scale then multiplies the original feature maps by these learned weights, amplifying important channels and suppressing less useful ones.

**Q5.** Why does the deck describe SE blocks as "cheap," and name two architectures that use SE-like components.

> **Answer:** SE is cheap because it operates on channel-level statistics, a single pooled value per channel, rather than computing dense, per-pixel spatial attention, which would be far more expensive. RegNetY and EfficientNet are both cited as using SE-like blocks to improve accuracy with only modest overhead.

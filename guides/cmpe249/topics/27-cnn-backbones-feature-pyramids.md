# CNN Backbones: Feature Pyramids (FPN, PANet, BiFPN)

## Overview

Feature Pyramid Networks (FPN) address a central challenge in object detection: objects in an image vary drastically in size, yet standard CNNs progressively reduce spatial resolution through pooling as depth increases. This creates a mismatch along the depth of a backbone network. Low-level features, taken from early layers, retain high spatial resolution but carry only weak semantic information, meaning they know "where" things are at fine detail but not reliably "what" they are. High-level features, taken from deep layers, carry strong semantic information but have been downsampled so much that spatial resolution is low, meaning they are good at recognizing "what" but imprecise about exactly "where." Feature pyramids are designed specifically to fuse both kinds of features, so that a detector can have access to high-resolution, semantically strong representations at every scale.

The way standard FPN fuses these features is directional: the deck states that "FPN sends semantics downward." This describes a top-down pathway, built using lateral 1x1 convolutions and upsampling, in which high-level semantic features from deeper layers are propagated down and merged into the higher-resolution feature maps from earlier layers. The result is a pyramid of feature maps at multiple scales, each of which benefits from both the fine spatial resolution of its own level and the strong semantics pulled down from deeper levels.

PANet (Path Aggregation Network) extends this idea by adding a second pathway running in the opposite direction. Where FPN's top-down pathway alone sends semantic information downward, PANet adds a bottom-up augmentation path on top of FPN's structure, so that localization evidence that originates in the lower, high-resolution levels can also propagate upward to the higher, more semantic levels. The deck states this plainly: "PANet sends localization evidence upward," complementing FPN's downward flow of semantics. This bottom-up augmentation is specifically cited as being implemented as the neck in both YOLOv4 and YOLOv5, which use the PANet neck for feature aggregation.

BiFPN, introduced as part of EfficientDet, pushes the idea further still. Rather than having just one top-down pass and one bottom-up pass as in PANet, BiFPN treats each bidirectional (top-down and bottom-up) path as a single reusable "feature network layer" and repeats that same layer multiple times, allowing for more rounds of high-level feature fusion than a single pass would allow. BiFPN also introduces a learnable weighted fusion mechanism: rather than combining features from different layers or directions with fixed or uniform weighting, the network automatically learns how much importance to assign to each input feature during fusion. This gives BiFPN a way to adaptively decide, per feature, which inputs matter most when constructing the final fused representation, something neither plain FPN nor PANet does.

## Key Concepts

- **Central challenge FPN addresses:** objects vary drastically in size; pooling-induced downsampling in CNNs means low-level features have high resolution but weak semantics, while high-level features have strong semantics but low resolution; feature pyramids fuse both.
- **FPN's information flow:** top-down, with lateral connections, "sends semantics downward" from deep (semantically strong) layers to shallow (high-resolution) layers.
- **PANet's extension of FPN:** adds a bottom-up augmentation path on top of FPN's top-down pathway, so localization evidence from lower levels can also propagate upward.
- **PANet's deployment:** both YOLOv4 and YOLOv5 implement the PANet neck for feature aggregation.
- **BiFPN's two distinguishing features (vs. PANet):** (1) treats each bidirectional top-down/bottom-up path as one feature network layer and repeats it multiple times for more fusion, and (2) uses learnable weighted fusion.
- **BiFPN's learnable weighted fusion:** automatically decides how much importance to assign to each input feature when fusing features from different layers or directions, rather than treating all inputs equally.

## Worked Examples

No numerical worked example for this topic; it is primarily conceptual, describing architectural information-flow directions (top-down vs. bottom-up) and structural distinctions (single-pass vs. repeated bidirectional layers) rather than specific numbers or tensor dimensions.

## Practice Questions

**Q1.** Explain the resolution/semantics tradeoff that motivates feature pyramids in the first place.

> **Answer:** As a CNN gets deeper, pooling reduces spatial resolution while increasing semantic strength. Low-level (early) features have high resolution but weak semantics, while high-level (deep) features have strong semantics but low resolution. Feature pyramids exist specifically to fuse both kinds of features so that each pyramid level benefits from both properties.

**Q2.** What does it mean to say "FPN sends semantics downward," and what mechanism accomplishes this?

> **Answer:** It means FPN's top-down pathway propagates strong semantic information from deep, low-resolution layers down into shallower, higher-resolution layers. This is accomplished through lateral 1x1 convolutions combined with upsampling, which merges deep semantic features into higher-resolution feature maps at each level of the pyramid.

**Q3.** How does PANet's architecture differ from plain FPN, and what specific benefit does this difference provide?

> **Answer:** PANet adds a bottom-up augmentation path on top of FPN's existing top-down pathway. This allows localization evidence, which originates in the high-resolution lower levels, to propagate upward to higher levels, complementing FPN's downward flow of semantic information. PANet is used as the neck in both YOLOv4 and YOLOv5.

**Q4.** Name two architectural differences between BiFPN and PANet.

> **Answer:** First, BiFPN treats each bidirectional (top-down and bottom-up) path as a single feature network layer and repeats that same layer multiple times, enabling more rounds of high-level feature fusion, whereas PANet has only one top-down and one bottom-up path. Second, BiFPN introduces learnable weighted fusion, letting the network automatically decide the importance of each input feature during fusion, which PANet does not do.

**Q5.** What problem does BiFPN's learnable weighted fusion mechanism solve?

> **Answer:** It solves the problem of treating all input features equally when fusing across layers or directions. Instead, the mechanism automatically decides how much importance to assign to each input feature during fusion, allowing the network to weight more useful features more heavily than less useful ones.

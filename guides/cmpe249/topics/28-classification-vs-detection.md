# Classification vs. Detection, and the Detector Design Space

## Overview

Image classification and object detection can be built on the exact same CNN backbone, but they diverge sharply in how they use that backbone's output. The deck describes the classification pathway as: C5 (the final backbone stage) feeds into an adaptive average pooling layer that collapses spatial dimensions down to 1x1, which is then flattened and passed through a fully connected layer to produce class logits. The key architectural feature here is that classification collapses all spatial information into a single vector per image; the network outputs one classification for the image as a whole, with no notion of where in the image anything is located.

Detection takes a fundamentally different path through the same kind of backbone. Rather than relying only on the final stage C5, detection routes multiple backbone stages, specifically C3, C4, and C5, through a neck such as FPN, PAN, or BiFPN, which fuses these multi-scale features together. The fused features then feed into dense anchors or queries, which ultimately produce many boxes per image rather than a single vector. This reflects the fundamentally different task: detection must localize and classify potentially many objects at different scales and positions within a single image, not just assign one label to the whole image.

Beyond the classification-versus-detection split, the deck also introduces a broader taxonomy describing the "detector design space," the different architectural choices available once you commit to building a detector. One category in this taxonomy is anchor-free detection, exemplified by FCOS and CenterNet, which is distinguished by using points or centers to represent objects instead of relying on a predefined set of anchor boxes at each spatial location. This contrasts with anchor-based approaches (both one-stage and two-stage, covered elsewhere in the broader detector landscape) and with query-based approaches such as DETR-style set prediction, which uses learned queries and bipartite matching rather than either anchors or per-pixel center points.

The deck's practical conclusion is that autonomous driving systems often use hybrids across this design space, rather than committing to a single detector philosophy throughout the stack. Dense heads (the kind used in anchor-based or anchor-free one-stage detectors) are favored where latency is the dominant constraint, since they tend to be fast. Transformer-based heads are used where global context across the whole scene is valuable, since attention mechanisms can model long-range relationships that convolutional dense heads struggle with. Task-specific heads are used for specialized outputs like lanes, depth, or occupancy, which do not map cleanly onto a generic "box per object" detection head. Different needs within the same AV stack favor different points in this design space, which is why production systems tend to mix and match rather than using one uniform detector architecture everywhere.

## Key Concepts

- **Classification pathway:** C5 -> AdaptiveAvgPool2d(1,1) -> flatten -> fully connected logits; output is one vector per image.
- **Detection pathway:** C3/C4/C5 -> FPN/PAN/BiFPN neck -> dense anchors or queries; output is many boxes per image.
- **Key architectural difference:** classification collapses all spatial information via global average pooling into a single per-image vector, while detection preserves and fuses multi-scale spatial features to produce many localized boxes per image.
- **Anchor-free detectors (FCOS, CenterNet):** use points or centers to represent objects instead of predefined anchor boxes; this is one category in the deck's detector design-space taxonomy.
- **Why AV systems use hybrids:** dense heads support latency-sensitive detection, transformer heads provide global context, and task-specific heads handle specialized outputs like lanes, depth, and occupancy; different needs favor different points in the design space.

## Worked Examples

**Pathway comparison (structural, as given in the deck):**

- Classification: C5 -> AdaptiveAvgPool2d(1,1) -> flatten -> fully connected logits -> one vector per image.
- Detection: C3/C4/C5 -> FPN/PAN/BiFPN -> dense anchors or queries -> many boxes per image.

This is a structural comparison of two concrete pipelines built on the same backbone stages (C3, C4, C5), rather than a numerical computation, but it is specific enough to count as a worked structural example.

## Practice Questions

**Q1.** What happens to spatial information in the classification pathway that does not happen in the detection pathway?

> **Answer:** In classification, spatial information is collapsed entirely: C5 passes through adaptive average pooling (to 1x1), then flattening, producing a single vector per image with no location information. Detection instead preserves spatial structure by fusing multi-scale features (C3, C4, C5) through a neck like FPN, PAN, or BiFPN, ultimately producing many localized boxes per image.

**Q2.** Why does detection use C3, C4, and C5 together instead of just the final backbone stage C5, as classification does?

> **Answer:** Detection needs to find objects at varying scales and positions, so it relies on multi-scale features: C3, C4, and C5 are fused through a neck (FPN/PAN/BiFPN) to combine the different resolutions and semantic strengths of each stage, whereas classification only needs a single holistic judgment about the entire image and so can rely solely on the final, most semantically rich stage, C5.

**Q3.** What distinguishes anchor-free detectors like FCOS and CenterNet from other points in the detector design space?

> **Answer:** Anchor-free detectors use points or centers to represent objects, rather than relying on a predefined set of anchor boxes placed at each spatial location, distinguishing them from anchor-based detectors in the same design-space taxonomy.

**Q4.** Give an example of why an autonomous driving stack might use more than one type of detection head rather than a single uniform architecture.

> **Answer:** Per the deck, different tasks reward different design-space points: dense heads are favored for latency-sensitive detection, transformer heads provide useful global context for scene-level reasoning, and task-specific heads are needed for outputs like lanes, depth, or occupancy that don't fit a generic box-detection head. This is why the deck states AV systems "often use hybrids" across the detector design space.

**Q5.** In the classification pathway, what specific operation reduces the backbone's output to a single value per channel before the fully connected layer?

> **Answer:** Adaptive average pooling to size (1,1), denoted AdaptiveAvgPool2d(1,1) in the deck, collapses each channel's spatial map down to a single value, which is then flattened and passed to the fully connected layer that produces the final class logits.

# DETR Limitations

> **Final exam weight:** Module 1, Modern 2D Object Detection and Transformer Detectors: **20% of the exam** (pre-midterm), the instructor's figure. Topic: Detection transformer (DETR) family and Real-Time Detection Transformer (RT-DETR), about **6.7% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

## Overview

Despite introducing a clean, NMS-free set-prediction paradigm, the original DETR (Carion et al., 2020) exhibits three interrelated engineering bottlenecks that directly motivated Deformable DETR, Dynamic Anchor Box Detection Transformer (DAB-DETR), Denoising Detection Transformer (DN-DETR), and DINO: slow training convergence, weak small-object detection, and quadratic encoder attention cost.

- **Slow training convergence ($300$ to $500$ epochs):** Original DETR requires roughly $300$ to $500$ epochs on COCO to reach competitive average precision (AP), compared to roughly $50$ to $100$ epochs for convolutional neural network (CNN) detectors like Faster Regions with Convolutional Neural Networks (R-CNN) or You Only Look Once (YOLO). Because object queries start randomly initialized with no geometric prior, early predictions overlap chaotically and Hungarian bipartite matching flips assignments from epoch to epoch, creating noisy optimization targets.
- **Weak small-object detection:** Original DETR operates on a single coarse stride-$32$ feature map from the final stage of ResNet-50. Without fine-grained stride-$8$ or stride-$16$ feature pyramid levels, small and distant objects (such as far pedestrians, cones, and traffic signs in autonomous driving scenes) occupy too few feature pixels for accurate localization.
- **Quadratic encoder attention cost ($O((HW)^2 $):** Global self-attention in DETR's Transformer encoder computes pairwise interactions between every pair of flattened spatial tokens. If the feature map has spatial dimensions $H' \times W'$, the token count is $N_{\text{tok}} = H' W'$, so encoder self-attention scales as $O((H' W')^2)$. Adding higher-resolution or multi-scale feature maps naively causes attention compute and memory to explode.

## Key Concepts

- **Coupling between small objects and quadratic attention:** Small-object detection demands high-resolution, multi-scale feature maps (e.g., stride $8$ and stride $16 $). However, feeding those denser maps into vanilla global self-attention multiplies token count dramatically and blows up $O((H' W')^2)$ cost, preventing a naive Feature Pyramid Network (FPN) plug-in.
- **Training dynamics vs. model capacity:** DETR's $300$ to $500$ epoch requirement is primarily a training-dynamics bottleneck (unstructured queries plus unstable early Hungarian assignment and uniform initial attention weights), not a lack of network capacity.
- **Paradigm vs. implementation flaw:** Weak small-object AP is a limitation of vanilla DETR's single-scale coarse encoder, not an inherent flaw of set prediction or bipartite matching. Keeping set prediction while replacing dense global attention with sparse multi-scale deformable attention resolves both the small-object and convergence bottlenecks.
- **Autonomous driving impact:** Highway and urban driving perception demands high recall on small, distant vulnerable road users and signs at real-time latency, making vanilla DETR's coarse single-scale features and heavy encoder attention unsuitable without later architectural fixes.

### ELI5

Original DETR has three problems. It trains very slowly, taking hundreds of passes over COCO, partly because its slots start with no sense of where objects are and the object-to-slot pairing keeps shifting early on. It misses small objects because it only looks at one coarse feature map. Looking at finer maps would help, but every extra tile has to attend to every other tile, so the cost grows with the square of the tile count. The fix is to keep the set-prediction idea and make the attention cheaper and multi-scale.

## Worked Examples

**Quadratic encoder attention scaling from stride $32$ to stride $8$:**

Consider an $800 \times 1{,}280$ driving camera frame fed into DETR's Transformer encoder:

- At **stride $32$** (original DETR single scale): feature map size is $25 \times 40 = 1{,}000$ tokens. Pairwise self-attention entries per head:

$$
(H' W')^2 = 1{,}000^2 = 1.0 \times 10^6 \text{ token pairs}
$$

- At **stride $8$** (needed for small distant pedestrians): feature map size is $100 \times 160 = 16{,}000$ tokens ($16 \times$ more tokens). Pairwise self-attention entries per head:

$$
(H' W')^2 = 16{,}000^2 = 2.56 \times 10^8 \text{ token pairs}
$$

Increasing spatial resolution by $4 \times$ along each axis increases token count by $16 \times$ and blows up quadratic global self-attention compute and memory by $16^2 = 256 \times$. Adding stride $8$, $16$, and $32$ together in naive multi-scale global attention increases total tokens even further ($16{,}000 + 4{,}000 + 1{,}000 = 21{,}000$, giving $4.41 \times 10^8$ pairs).

## Practice Questions

**Q1.** Roughly how many COCO training epochs does original DETR require, and what two training-dynamics factors cause this slow convergence?
> **Answer:** Original DETR requires roughly $300$ to $500$ epochs on COCO. Slow convergence stems from unstructured (randomly initialized) object queries lacking geometric priors and unstable early-training Hungarian bipartite matching, which causes fluctuating query-to-target assignments.

**Q2.** Why does original DETR perform poorly on small objects, and why is this critical in autonomous driving?
> **Answer:** Original DETR extracts features at a single coarse stride-$32$ scale without fine multi-scale pyramid levels. In driving scenes, distant pedestrians, cyclists, and traffic signs shrink to only a few pixels and lose spatial detail on stride-$32$ maps.

**Q3.** How does vanilla DETR's encoder self-attention scale with feature map size $H' \times W'$, and why does naive multi-scale global attention fail?
> **Answer:** Encoder self-attention scales quadratically as $O((H' W')^2)$. Adding stride-$8$ and stride-$16$ feature maps greatly increases the total number of tokens, and because every token attends to every other token, compute and memory grow with the square of that count.

**Q4.** How are DETR's small-object weakness and attention cost directly linked?
> **Answer:** Fixing small-object localization requires finer, multi-scale feature maps, which dramatically increase the number of spatial tokens; under quadratic global self-attention, that token increase makes computation intractable unless the attention mechanism itself is made sparse.

**Q5.** Is weak small-object accuracy an inherent limitation of bipartite-matching set prediction?
> **Answer:** No. Successors such as Deformable DETR keep set prediction and Hungarian matching intact while adding sparse multi-scale attention, achieving strong small-object AP and roughly $10\times$ faster convergence.

---

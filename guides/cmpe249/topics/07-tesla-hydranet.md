# Tesla HydraNet (Shared Backbone + Task-Specific Heads)

> **Final exam weight:** this topic is not named in the instructor's final-exam outline, so it carries no stated weight. It is kept for cumulative review.

<!-- tags: module=unmapped | phase=pre | topic="Cumulative Review" | weight=0% -->

## Overview

Tesla's HydraNet applies multi-task learning to automotive vision by sharing a single large visual backbone across many perception tasks and attaching lightweight, specialized heads for each task. Rather than training and running a separate neural network for each perception output or each camera, HydraNet extracts multi-scale image features once through a shared trunk and branches into five named task-specific heads: object detection, lanes, semantics, depth, and traffic lights.

Fleet-scale driving data and labeling pipelines made it practical to train these tasks jointly and amortize compute across functions. This shared-backbone design provides two main engineering benefits:

- **Feature sharing at inference time:** Multi-scale visual features are computed once by the shared trunk, cached, and reused across every task head, avoiding redundant low-level and mid-level feature extraction.
- **Task decoupling for maintenance and tuning:** Separate heads branching off the shared trunk can be fine-tuned individually on task-specific data without forcing a full retrain of every other perception task.

Compared to deploying $N$ independent single-task networks, each with its own full backbone, HydraNet pays the heavy backbone cost once and adds only lightweight per-task heads. In the associated Tesla vehicle sensor suite, this perception system operates alongside 8 cameras for 360-degree coverage, 12 ultrasonic sonars, 1 forward radar, GPS, and vehicle state sensors (pedal and steering wheel angle).

Tesla's perception stack also evolved from per-camera "Detect-Then-Fuse" toward a unified "Vector Space" representation. In per-camera Detect-Then-Fuse, each camera runs object detection independently in its own 2D image view, and the resulting detections are reconciled and fused into 3D afterward, which struggles at overlapping field-of-view boundaries and under occlusion. The Vector Space approach instead transforms multi-camera image features directly into a bird's-eye-view (BEV) spatial frame using a Transformer with query/key/value attention (following Vaswani et al., 2017), combined with positional encoding and context summary pooling, producing one unified spatial representation before Planning and Control consume it. Even with HydraNet's multi-task efficiency, perception still remained partially decoupled from downstream planning and control rather than forming a single unified world model for decision-making.

## Key Concepts

- **Shared-backbone multi-task architecture:** One large visual trunk computes shared multi-scale features that branch into specialized heads instead of running independent full networks per task.
- **Five named task-specific heads:** Detection, lanes, semantics, depth, and traffic lights.
- **Compute amortization with fleet data:** Fleet-scale labeled data allows joint multi-task training so backbone computation is amortized across all perception tasks.
- **Feature sharing:** Caching and reusing multi-scale backbone features across all heads makes inference efficient at test time.
- **Task decoupling:** Separate task heads mounted on a shared trunk allow individual heads to be fine-tuned independently as task datasets improve.
- **Vehicle sensor suite:** 8 cameras (360-degree surround view), 12 ultrasonic sonars, 1 radar, GPS, and pedal/steering wheel angle sensors.
- **Per-camera Detect-Then-Fuse vs. Vector Space:** Detect-Then-Fuse detects objects per camera and merges boxes afterward; Vector Space fuses multi-camera features directly into a shared BEV representation via Transformer query/key/value attention, positional encoding, and context summary pooling before planning and control.
- **Architectural limitation:** HydraNet improved perception-side efficiency, but it still left planning and control as partly separate downstream systems rather than one unified world representation.

### ELI5

HydraNet is like one student who reads the textbook once and then answers five different questions, instead of five students each reading the whole book. The shared part (the backbone) extracts features from the camera images one time. Five small heads then use those features for detecting objects, lanes, semantics, depth, and traffic lights. This saves compute, and each head can be retuned without redoing the rest. Its limit is that planning and control still sat outside this shared model.

## Worked Examples

### Amortized Backbone Compute vs. Independent Networks

Consider a perception system with $N = 5$ tasks (detection, lanes, semantics, depth, and traffic lights). Let the shared visual backbone cost $B$ GFLOPs per frame and each task-specific head cost $H$ GFLOPs per frame, where $B \gg H$.

- **Independent single-task networks:** Each task runs its own full backbone and head, giving total inference cost:

$$C_{\text{indep}} = N(B + H)$$

- **HydraNet shared-backbone design:** The backbone runs once and all $N$ heads reuse its multi-scale features, giving total inference cost:

$$C_{\text{hydra}} = B + N H$$

As an illustrative numerical check, suppose $B = 20\text{ GFLOPs}$ and $H = 2\text{ GFLOPs}$ for $N = 5$ tasks:

- Independent networks require $5 \times (20 + 2) = 110\text{ GFLOPs}$ per frame, recomputing edges, textures, and multi-scale features five separate times.
- HydraNet requires $20 + 5 \times 2 = 30\text{ GFLOPs}$ per frame, saving $80\text{ GFLOPs}$ (a $72.7\%$ compute reduction) while keeping all five task heads decoupled for independent fine-tuning.
- Removing the shared backbone forces each head back to processing raw pixels independently, eliminating the $(N - 1)B$ compute savings without guaranteeing higher per-task accuracy.

## Practice Questions

**Q1.** Describe HydraNet's core architectural idea in one sentence, and name its five task-specific heads.

> **Answer:** HydraNet shares a single visual backbone across multiple perception tasks and attaches lightweight specialized heads on top of that shared trunk instead of training separate full networks per task. The five named heads are detection, lanes, semantics, depth, and traffic lights.

**Q2.** Explain the two main engineering benefits of combining feature sharing with decoupled task heads in HydraNet.

> **Answer:** Feature sharing improves test-time inference efficiency because multi-scale visual features are computed once by the shared backbone, cached, and reused across all heads. Decoupling tasks into separate heads on that shared trunk lets engineers fine-tune an individual task head on new data without retraining every other head or the entire network from scratch.

**Q3.** Why does a HydraNet shared-backbone design cost less per frame than $N$ independent networks when the backbone is much more expensive than each head, and how does the saving change as tasks are added?

> **Answer:** Independent networks recompute low- and mid-level features $N$ times, costing $N$ backbones plus $N$ heads. HydraNet computes the shared backbone once and runs $N$ lightweight heads. The saving is $(N - 1)B$, so it grows with the number of tasks, and each new head adds only its own small cost.

**Q4.** How does Tesla's "Vector Space" approach differ from "Per-camera Detect-Then-Fuse," and what mechanism enables this shift?

> **Answer:** Per-camera Detect-Then-Fuse detects objects independently in each 2D camera view and merges the resulting boxes afterward, which is error-prone across camera boundaries and occlusions. Vector Space instead transforms and fuses features from all cameras directly into one shared BEV spatial representation before downstream planning and control, enabled by a Transformer with query/key/value attention (Vaswani et al., 2017), positional encoding, and context summary pooling.

**Q5.** Despite HydraNet's multi-task inference efficiency, what key system-level limitation remained?

> **Answer:** HydraNet still left planning and control as partly separate downstream systems. Even with a shared multi-task visual backbone, perception was not yet a unified world representation coupled tightly to decision-making.

---

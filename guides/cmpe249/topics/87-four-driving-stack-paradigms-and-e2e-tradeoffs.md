# Four Driving Stack Paradigms and End-to-End vs Modular Tradeoffs

> **Final exam weight:** Module 6, End-to-End Autonomous Driving and vision-language-action (VLA) Models: **20% of the exam** (post-midterm), the instructor's figure. Topic: End-to-end driving and Unified Autonomous Driving (UniAD), about **6.7% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

## Overview

This topic covers the four architectural paradigms for building an autonomous driving stack ("where the gradients flow decides what the system can learn") and the systematic benefit-cost analysis of end-to-end (E2E) versus modular pipelines from Chen et al. (TPAMI 2024). Understanding gradient flow across module interfaces explains why most deployed systems adopt a hybrid compromise rather than a purely classical or purely black-box stack.

## Key Concepts

- **Four Ways to Build a Driving Stack (Differentiated by Gradient Flow):**
  1. **Modular (classical):** `sensors -> detection & tracking -> prediction -> rule/optimisation planner -> control`. Interfaces are **non-differentiable** (dashed arrows: thresholded bounding boxes, argmax tracks, discrete lanes, hand-crafted rules). Each module is trained alone, so **uncertainty is discarded at every interface** and information is lost.
  2. **Differentiable modular (`UniAD`, Vectorized Autonomous Driving (`VAD`), `SparseDrive`):** `sensors -> BEV/sparse encoder -> track & map queries -> motion & occ queries -> planner query`. Modules remain explicit (with their own auxiliary losses), but communicate via continuous **feature queries** over solid differentiable arrows so the **planning loss trains all of them** jointly.
  3. **Monolithic E2E (`TransFuser`, `Tesla FSD v12`):** `sensors -> one network -> trajectory`. A single network maps pixels directly to trajectories; optional auxiliary heads serve only to regularize shared representations.
  4. **VLA (End-to-End Multimodal Model for Autonomous Driving (`EMMA`), `Alpamayo`, `Qwen-Drive`, `DriveVLM`):** `cameras + nav text -> VLM (reasoning) -> action expert -> trajectory`. A Vision-Language Model brings world knowledge and language reasoning over the scene, and an **action head** (discrete tokens or a flow/diffusion expert) outputs the driving plan.
- **What End-to-End Buys You (Chen et al., TPAMI 2024):**
  - **No information loss at hand-designed interfaces:** confidence scores, uncertainty, and rich visual context survive into planning.
  - **One unified objective:** every layer is optimized for driving performance rather than proxy perception metrics like mean average precision (mAP).
  - **Scales with data** rather than with expanding hand-written rulebases.
  - **Shared features:** reduces duplicated computation across perception, prediction, and planning.
- **What End-to-End Costs (Chen et al., TPAMI 2024):**
  - **Interpretability and debuggability:** hard to diagnose root causes ("why did it brake?").
  - **Data hunger:** pure imitation cloning needs massive datasets (ChauffeurNet noted **"30 M examples are still not enough"** for pure cloning).
  - **Causal confusion and shortcuts:** models can latch onto spurious correlates such as **ego status** (current speed/velocity) instead of true visual causes.
  - **Harder validation and safety cases:** verifying worst-case behavior and building formal safety arguments is significantly more difficult than with explicit intermediate outputs.
- **The Compromise Most Systems Use:**
  - Keep **perception and prediction heads as auxiliary supervision and safety monitors**, let **gradients flow end to end** through continuous features, and add a **rule-based or learned safety layer outside the network**.

### Common Pitfalls

- Treating **Differentiable Modular** (`UniAD`, `VAD`, `SparseDrive`) as equivalent to **Classical Modular**: classical modular breaks gradient flow with thresholded boxes and argmax tracks, whereas differentiable modular passes continuous feature queries so the planning loss backpropagates through every upstream module.
- Assuming auxiliary heads in **Monolithic E2E** feed discrete boxes into the planner: in monolithic E2E, auxiliary heads only **regularize** the shared backbone during training.
- Thinking **causal confusion** is solved simply by adding more data: even with 30M examples, pure behavioral cloning can still exploit ego-status shortcuts unless interventions, perturbations, or closed-loop/auxiliary constraints are applied.

### ELI5

Imagine four ways to run a kitchen. Classical modular is passing written sticky notes between stations (subtle details like "sauce looks almost burnt" get lost). Differentiable modular keeps the stations, but everyone tastes directly from the same pot and adjusts together based on the customer's reaction. Monolithic E2E is one master chef doing everything in one continuous motion. VLA adds a food critic who reads recipes and signs out loud and hands a plan to a specialized plating chef. Most real restaurants use a compromise: let the chefs coordinate smoothly, keep checkpoints so managers can inspect dishes, and put a food-safety inspector at the door.

## Worked Examples

### Example 1: Comparing the Four Driving Stack Architectures

| Paradigm | Representative Systems | Interface Type | Gradient Flow | Primary Strength |
| :--- | :--- | :--- | :--- | :--- |
| Modular (classical) | Hand-engineered AV stacks | Thresholded boxes, argmax tracks, lanes | Non-differentiable (broken per module) | High interpretability and explicit safety verification |
| Differentiable modular | UniAD, VAD, SparseDrive | Continuous feature queries + aux losses | Solid end-to-end from planning loss | Preserves modularity and uncertainty while optimizing for driving |
| Monolithic E2E | TransFuser, Tesla FSD v12 | Single pixels-to-trajectory network (aux heads regularize only) | Solid end-to-end | Simplest architecture, shared features, zero hand-crafted interfaces |
| VLA | EMMA, Alpamayo, Qwen-Drive, DriveVLM | VLM reasoning -> token or flow/diffusion action expert | End-to-end or coupled reasoning-action | World knowledge and language reasoning over rare/complex scenes |

### Example 2: Information Loss at a Non-Differentiable Interface (Numerical Illustration)

Suppose a classical detector outputs probability $p(\text{pedestrian}) = 0.48$ for a partially occluded figure stepping toward the lane, and the hard detection threshold is $\tau = 0.50$ (illustrative numbers).

- **Classical modular stack:** Because $0.48 < 0.50$, the bounding box is thresholded away to zero detections. The downstream rule-based planner sees an empty road and maintains speed, and zero gradient ever reaches the detector from a resulting near-miss.
- **Differentiable modular / E2E stack:** The continuous query vector encoding the $0.48$ uncertainty passes directly into the planner, allowing the planner to slow down cautiously and backpropagate planning loss directly into the visual encoder.

## Practice Questions

**Q1.** Explain the core principle "where the gradients flow decides what the system can learn" by contrasting Classical Modular and Differentiable Modular stacks.

> **Answer:** In a classical modular stack, non-differentiable interfaces (thresholded boxes, argmax tracks, discrete lanes) block gradient flow, so each module trains alone on proxy metrics and discards uncertainty at every handoff. In a differentiable modular stack (such as UniAD, VAD, and SparseDrive), modules retain auxiliary losses for structure but pass continuous feature queries, allowing the downstream planning loss to train all upstream modules jointly.

**Q2.** How do Monolithic E2E stacks differ from VLA stacks in architecture and action generation?

> **Answer:** Monolithic E2E stacks (such as TransFuser and Tesla Full Self-Driving (FSD) v12) use a single network mapping sensor pixels directly to a trajectory, with optional auxiliary heads used only for regularization. VLA stacks (such as EMMA, Alpamayo, Qwen-Drive, and DriveVLM) take cameras plus navigation text into a vision-language model (VLM) for world-knowledge and language reasoning, followed by an action expert (emitting discrete tokens or using a flow/diffusion head) to produce the trajectory.

**Q3.** List the four main benefits of End-to-End driving over classical modular stacks cited from Chen et al. (TPAMI 2024).

> **Answer:** (1) No information loss at hand-designed interfaces, so scores, uncertainty, and context survive; (2) one unified objective optimizing every layer for driving rather than mAP; (3) scaling with data instead of hand-written rules; and (4) shared features reducing duplicated compute.

**Q4.** List the four main costs of End-to-End driving cited from Chen et al. (TPAMI 2024), including the specific ChauffeurNet evidence.

> **Answer:** (1) Reduced interpretability and debuggability ("why did it brake?"); (2) extreme data hunger, illustrated by ChauffeurNet's finding that "30 M examples are still not enough" for pure cloning; (3) causal confusion and shortcuts such as relying on ego status; and (4) harder validation and safety cases.

**Q5.** Describe the practical architectural compromise that most real-world autonomous driving systems adopt.

> **Answer:** Most systems keep perception and prediction heads as auxiliary supervision and runtime safety monitors, allow gradients to flow end to end through continuous features, and place a rule-based or learned safety layer outside the neural network.

---

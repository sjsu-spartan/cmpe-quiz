# LLM-Style Architectures in Autonomous Driving (Waymo EMMA, MindVLA)

> **Final exam weight:** Module 6, End-to-End Autonomous Driving and vision-language-action (VLA) Models: **20% of the exam** (post-midterm), the instructor's figure. Topic: Multimodal LLM and VLA driving, about **6.7% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

## Overview

LLM-style autonomous driving architectures adapt multimodal foundation models to map sensor observations and navigation context directly into driving outputs using a shared token representation. Waymo's End-to-End Multimodal Model for Autonomous Driving (EMMA) (End-to-End Multimodal Model for Autonomous Driving) exemplifies this approach: it takes camera images together with navigation instructions and ego-state information, and outputs planner trajectories, object detections, and road-graph elements inside a unified text and token space. Rather than attaching separate, isolated task-specific heads to a visual backbone, EMMA co-trains perception and planning inside a single foundation model so world knowledge and reasoning structure transfer across tasks.

Despite the appeal of a unified multimodal foundation, EMMA's authors report three concrete limitations that separate the research prototype from a standalone production stack: limited frame context, the absence of light detection and ranging (LiDAR) and radar inputs in the main model, and high compute cost. Limited frame context restricts temporal memory over long interactions, omitting LiDAR and radar removes direct metric range and velocity sensing, and high compute cost challenges strict real-time onboard latency budgets.

Alongside EMMA, Li Auto's MindVLA represents an industry push toward LLM-adjacent Physical AI frameworks for autonomous driving, introduced by Li Auto's head of autonomous driving technology R&D, Jia Peng, in a keynote at NVIDIA GTC 2025 on March 18, 2025. Together, EMMA and MindVLA highlight a central open research question for this model family: how to combine flexible language reasoning with precise metric 3D geometry without sacrificing safety-critical reliability.

## Key Concepts

- **Waymo EMMA Architecture:** A multimodal large language model (MLLM) foundation that maps camera inputs plus navigation and ego-state information into planner trajectories, object detections, and road-graph elements.
- **Unified Text/Token Output Space:** Instead of separate output decoders per task, EMMA expresses trajectories, 3D detections, and road-graph geometry in a single shared token representation.
- **Why Co-Training Matters:** Co-training across perception and planning allows the foundation model to share broad world knowledge and reasoning structure across tasks rather than isolating representations in separate task-specific networks.
- **EMMA's Three Reported Limitations:**
  - **Limited frame context:** Restricts how much temporal history the model can attend to in one forward pass.
  - **No LiDAR or radar in the main model:** Relies on cameras plus navigation/ego-state without direct active geometric range or Doppler velocity sensors.
  - **High compute cost:** Large multimodal transformer inference is expensive relative to real-time automotive compute budgets.
- **MindVLA (Li Auto):** A Physical AI framework for autonomous driving introduced by Jia Peng (Li Auto's head of autonomous driving technology R&D) in a keynote at NVIDIA GTC 2025 on March 18, 2025.
- **Core Open Research Question:** How to combine language reasoning with metric 3D geometry without sacrificing reliability.

### Common Pitfalls

- **Assuming EMMA fuses LiDAR and radar in its main pipeline:** EMMA's main model takes camera images plus navigation and ego-state inputs, and the authors explicitly report the lack of LiDAR and radar as a limitation.
- **Thinking co-training removes the need for perception tasks:** EMMA still outputs object detections and road-graph elements alongside planner trajectories; co-training shares world knowledge across those tasks in a unified token space rather than discarding perception.
- **Confusing language reasoning with metric 3D precision:** Multimodal LLMs excel at semantic reasoning and broad world knowledge, but converting tokens into accurate, reliable metric 3D geometry remains an open problem.

### ELI5

Traditional self-driving software builds separate mini-programs for spotting cars, mapping lanes, and choosing a path, each speaking its own private format. Waymo EMMA instead trains one multimodal foundation model that looks at camera frames and reads the route, then writes out detected objects, road graphs, and the planned path using the same token vocabulary. Sharing one vocabulary helps perception and planning share common sense, but the model still struggles with short video memory, missing LiDAR/radar depth sensors, and heavy computing bills.

## Worked Examples

### Example 1: Waymo EMMA Input-to-Output Token Formulation

Consider a single urban driving decision cycle processed by an EMMA-style multimodal foundation model:

| Stage | Representation | Concrete Driving Content |
| :--- | :--- | :--- |
| Inputs | Visual tokens + text/state tokens | Multi-view camera frames, turn-by-turn navigation prompt, ego pose/velocity |
| Shared Backbone | Multimodal LLM transformer | Co-trained reasoning over scene semantics, traffic rules, and road layout |
| Outputs | Unified text/token sequence | Future ego waypoints (planner trajectory), 3D object detections, road-graph polylines |

Because all three outputs live in the same token space, gradients from object detection and road-graph prediction reinforce the spatial and semantic representations used to generate the planner trajectory.

### Example 2: Connecting EMMA's Limitations to Safety-Critical Deployment Gaps

| Author-Reported Limitation | Operational Impact on Driving | Engineering Mitigations Needed |
| :--- | :--- | :--- |
| Limited frame context | Weak tracking of occluded vehicles or long-horizon merges | Recurrent memory tokens or compressed temporal history |
| No LiDAR/radar in main model | Reduced metric range/velocity accuracy in poor lighting or glare | Early/late active-sensor fusion or specialized metric geometry encoders |
| High compute cost | Exceeds real-time onboard latency budgets (e.g., 10 to 36 Hz control) | Distillation, dual-system fast/slow planning, or NPU quantization |

## Practice Questions

**Q1.** What inputs does Waymo EMMA take, what outputs does it produce, and how are those outputs represented?

> **Answer:** EMMA takes camera inputs together with navigation and ego-state information, and produces planner trajectories, object detections, and road-graph elements. All of these outputs are represented inside a unified text/token space rather than through separate task-specific output formats.

**Q2.** Why does co-training across perception and planning tasks matter in EMMA?

> **Answer:** Co-training lets a single foundation model share broad world knowledge and reasoning structure across perception (detections, road graph) and planning (trajectories), instead of isolating learned features inside separate task-specific networks.

**Q3.** State the three author-reported limitations of Waymo EMMA and explain why each poses a challenge for deployment.

> **Answer:** The three reported limitations are limited frame context (restricting temporal reasoning over longer events), no LiDAR or radar in the main model (missing complementary direct geometric range and velocity sensing), and high compute cost (making real-time onboard inference difficult).

**Q4.** What is MindVLA, who presented it, and at what event was it introduced?

> **Answer:** MindVLA is a Physical AI framework for autonomous driving introduced by Jia Peng, Li Auto's head of autonomous driving technology R&D, in a keynote speech at NVIDIA GTC 2025 on March 18, 2025.

**Q5.** What is the central open research question for LLM-style autonomous driving architectures such as EMMA and MindVLA, and why is it hard?

> **Answer:** The open question is how to combine language reasoning with metric 3D geometry without sacrificing reliability. It is hard because language models provide flexible semantic reasoning and world knowledge, whereas safe driving demands precise metric spatial accuracy and deterministic reliability under strict safety margins.

---

# VLA Driving Models: EMMA, OmniDrive, ORION, MindVLA, and Alpamayo

> **Final exam weight:** Module 6, End-to-End Autonomous Driving and vision-language-action (VLA) Models: **20% of the exam** (post-midterm), the instructor's figure. Topic: Multimodal large language model (LLM) and VLA driving, about **6.7% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

## Overview

Part 14 introduced End-to-End Multimodal Model for Autonomous Driving (EMMA) and MindVLA at the level of inputs, outputs, and EMMA's three reported limits. Part 16 gave the Vision, Language, Action, Feedback pipeline and the robot VLA lineage (RT-2, Open X-Embodiment, OpenVLA). Part 15 covered why LLM maturity changed driving, Part 86 the industry move to end-to-end stacks, Part 87 the four stack paradigms, and Part 94 the planning heads (regression, vocabulary, diffusion, reinforcement learning (RL)). This topic adds what those parts leave out: the Lecture 26 slides that put EMMA, OmniDrive, Hydra Multi-target Distillation Policy (Hydra-MDP), ORION, MindVLA, MindVLA-U1, and Alpamayo 2 Edge side by side, and the question each one answers differently, namely how the action is decoded.

The second thread is evidence. The deck separates a research paper, a company disclosure, and a shipped product, using Li Auto as the worked case. A conference talk or a preprint says what a design could do, not what runs in a car. The slides date into 2026, so every dated claim below is attributed to the deck. Latency budgets, simulators, and world models are in Part 102.

## Key Concepts

- **EMMA (Waymo, built on Gemini; deck p17).** One model takes multimodal input (cameras, navigation signals, map) and does perception, prediction, and planning jointly. The deck stresses that all outputs are generated autoregressively as tokens.
  - Planning head: ego trajectory waypoints.
  - Perception head: 3D bounding boxes for objects.
  - Road graph head: lane graph elements (connectivity, drivable area).
  - New relative to Part 14: the three named heads and the autoregressive token view. Part 14 already covers the limits (frame context, no light detection and ranging (LiDAR) or radar, compute cost).
- **OmniDrive (NVIDIA, 2024; deck p18).** Frames driving as a Drive LLM-Agent problem with four parts.
  - Perception grounding: video becomes symbolic scene tokens.
  - Reasoning with instructions: DriveGPT fuses navigation and scene.
  - Action generation: diffusion or transformer decoding of continuous trajectories.
  - Self-reflection: during training the model also predicts explanations (why it picked the action).
  - The slide notes the Q-Former comes from BLIP-2.
- **Hydra-MDP (NVIDIA; deck p19, with p14).** The slide describes a Transfuser baseline with an image backbone, a LiDAR backbone, and perception heads for 3D detection and bird's-eye view (BEV) segmentation. The trajectory decoder follows VADv2, and training uses multi-target Hydra distillation. The slide shows no language component. The vocabulary and scoring mechanism is in Part 94.
- **ORION (Xiaomi, ICCV 2025; deck p20).** Surround-view image features are projected to BEV with a lift-splat-like method. Lanes, agents, and map elements get vector encodings. A DETR-style query-based decoder predicts the ego trajectory and surrounding agent behavior. The title describes vision-language instructed action generation.
- **MindVLA (Li Auto, GTC March 2025; deck p21).** Three listed ideas.
  - Gaussian encoding: features attach to 3D Gaussians instead of rasterized voxels or BEV.
  - Mixture-of-experts with sparse attention.
  - A diffusion-based action token decoder.
- **Li Auto evidence table (deck p22).** The deck separates four kinds of public material.
  - GTC 2025 MindVLA talk: a VLA direction, used as historical industrial motivation.
  - Annual disclosure (Form 20-F): VLA Driver and a proprietary world model for simulation and training, a company-level workflow.
  - MindVLA-U1, May 2026 preprint: a research architecture with language, continuous actions, and memory, which can be derived and inspected.
  - Production vehicle software: a versioned system with hardware and runtime limits. Do not equate every research setting with the shipped stack.
- **MindVLA-U1 (Li Auto, CUHK, Tsinghua; deck p23).** Language and action share a representation. Shared attention supports language classification and continuous action regression.
- **Alpamayo 2 Edge (NVIDIA; deck p24).** Surround observations and navigation feed an adaptive reasoning backbone. A diffusion-based action expert produces continuous future driving trajectories. The deck says public weights and recipes make it a useful implementation reference. Its tag line gives a November 2026 date, which is the deck's claim.
- **Why driving went end-to-end first (deck p26).**
  - The long tail cannot be written rule by rule.
  - Fleets supply data at a scale no lab can.
  - No information is lost at hand-designed interfaces.
  - The deck's modular stack (until about 2023) is perception, prediction, planning rules, control. The end-to-end stack is cameras into a vision-language model (VLM) backbone plus action expert, out to a trajectory.
- **Shared recipe with robots (deck p26).**
  - VLM backbone plus a diffusion or flow action expert (driving: Alpamayo with a Cosmos-Reason backbone; robots: GR00T N1.x, pi0, SmolVLA).
  - Reasoning before acting (driving: chain-of-causation traces; robots: Gemini Robotics ER, pi0.5 subtasks).
  - RL post-training and world models as simulators (driving: closed-loop RL, neural replay; robots: RL in Isaac Lab, Cosmos).
  - Still different: data and action space. Driving uses fleet video and a 2-D trajectory. Robots use teleop demonstrations and 20 to 50 joints in contact.
- **Why VLA models matter now (deck p27).** The old robotics stack was modular and brittle under distribution shift. A VLA policy consumes observations and language and emits actions, inheriting semantic knowledge from VLM or LLM pretraining and learning control from demonstrations. The deployment gap: large models reason well but are slow, while robots need low latency, smoothness, safety, and continuous control.
- **Action decoder families (counting rules).** Let a plan have $N$ waypoints with $D$ coordinates each.
  - Autoregressive tokens with $B$ bins per coordinate: the plan is $T = N \cdot D$ tokens, decoded one at a time, so $T$ sequential steps.

$$
T = N \cdot D, \qquad \text{distinct plans} = B^{T}, \qquad \text{bin width} = \frac{\text{range}}{B}
$$

  - Continuous regression: one forward pass with $T$ real-valued outputs.
  - Diffusion or flow expert: $K$ denoising evaluations over the full $T$-dimensional vector, so $K$ sequential steps regardless of $N$.
  - Step counts are not times. A cached token step and a full action-expert pass have different costs.

### Common Pitfalls

- **Treating a talk or preprint as the shipped system.** The deck's Li Auto table exists to stop this.
- **Assuming all models decode actions the same way.** EMMA emits tokens. MindVLA and Alpamayo use diffusion-based decoding, and OmniDrive lists diffusion or transformer decoding. ORION uses a DETR-style query decoder. Hydra-MDP follows VADv2.
- **Reading a language component into Hydra-MDP from the slide.** The slide lists image and LiDAR backbones and distillation only.
- **Counting waypoints instead of tokens.** Six waypoints with two coordinates are 12 tokens, not 6.
- **Saying diffusion cost grows with plan length like token cost.** The step count $K$ stays fixed. The size of each step grows.

### ELI5

Think of drivers who write down their plan in different ways. One writes it number by number, in order. One draws a rough scribble and cleans it up in a few passes. When you read a talk or a paper about a driver, you learn how that driver could plan. You learn how the car at the dealer plans only if the company tells you about that car.

## Worked Examples

### Example 1: Tokens versus regression versus diffusion

Setup: an autoregressive planning head emits $N = 6$ waypoints. Each has $D = 2$ coordinates. Each coordinate is quantized to $B = 256$ bins. Assume one shared 256-entry coordinate vocabulary (an assumption, not from the deck).

Token head:

- Tokens per plan: $T = N \cdot D = 6 \times 2 = 12$.
- Vocabulary at each step: $B = 256$ entries (a softmax over 256 classes).
- Sequential decoding steps: $12$, one per token.
- Distinct plans it can express: $256^{12} = (2^{8})^{12} = 2^{96} \approx 7.9 \times 10^{28}$.

Continuous regression head on the same plan:

- Outputs: $12$ real numbers (no vocabulary, no quantization).
- Sequential steps: $1$ forward pass.

Diffusion expert on the 12-dimensional vector with $K = 10$ denoising steps:

- Sequential evaluations: $K = 10$.
- Each evaluation refines all 12 numbers together.

Comparison of sequential steps: token head $12$, diffusion expert $10$, regression $1$. At this size the diffusion expert needs $12 - 10 = 2$ fewer steps than the token head.

Which scales with plan length? Double the plan to $N = 12$. The token head now has $T = 12 \times 2 = 24$ steps. The diffusion expert still has $K = 10$ steps, but each step handles a 24-dimensional vector. Token steps grow linearly with $N$. The tie point is $2N = 10$, so $N = 5$ ties and $N \ge 6$ favors diffusion on step count alone.

Resolution check (assumed range): if a coordinate spans 64 m, 256 bins give a bin width of $64 / 256 = 0.25$ m, so the rounding error is at most $0.125$ m. With 64 bins the width is $64 / 64 = 1.0$ m and the error is at most $0.5$ m. Quantization trades vocabulary size for position accuracy.

Background, not on the slides: step counts ignore cost per step. Part 94 reports DiffusionDrive reaching good quality in 2 denoising steps, which shows $K$ is a tunable quantity.

### Example 2: Which model uses which action decoder

Built from the deck pages above.

| Model | Evidence type | Action output or decoder (deck) | Decoder family |
| :--- | :--- | :--- | :--- |
| EMMA | Research paper (2024) | Planning head, waypoints generated autoregressively as tokens | Autoregressive tokens |
| OmniDrive | Research framework (2024) | Diffusion or transformer decoding of continuous trajectories | Diffusion or transformer |
| Hydra-MDP | Research method (2024) | Trajectory decoder following VADv2, multi-target distillation | Candidate scoring |
| ORION | Research paper (ICCV 2025) | DETR-style query decoder, ego trajectory and agent behavior | Query decoder |
| MindVLA | Company talk (GTC 2025) | Diffusion-based action token decoder | Diffusion |
| MindVLA-U1 | Research preprint (May 2026) | Shared attention, continuous action regression | Regression |
| Alpamayo 2 Edge | Company model card and blog | Diffusion action expert on an adaptive reasoning backbone | Diffusion |

Exercise: group the seven rows by decoder family.

- Rows that say diffusion only: MindVLA, Alpamayo 2 Edge, so 2.
- Rows that say diffusion or transformer: OmniDrive, so 1.
- Autoregressive tokens: EMMA, so 1.
- Query decoder: ORION, so 1.
- Regression: MindVLA-U1, so 1.
- Candidate scoring: Hydra-MDP, so 1.
- Check: $2 + 1 + 1 + 1 + 1 + 1 = 7$ rows.

Only 2 of 7 rows commit to diffusion, so "every VLA uses a diffusion expert" is not what the deck table supports. The deck's robot comparison (p26) says a diffusion or flow expert is the shared recipe for newer systems, not for all of them.

### Example 3: Sorting evidence for MindVLA

Classify each statement by the deck's categories.

| Statement | Category | Safe use |
| :--- | :--- | :--- |
| Features attach to 3D Gaussians (GTC 2025 talk) | Company talk | Historical motivation, not a verified method spec |
| VLA Driver and a proprietary world model support simulation and training (Form 20-F) | Company disclosure | Company-level workflow |
| Shared attention supports language classification and continuous action regression (preprint) | Research paper | Method to derive and inspect |
| How the car behaves on the road today | Shipped product | Needs versioned software and hardware facts, none of which the three sources above supply |

Three of the four rows are public material about ideas or workflow. Only the production row concerns what ships, and the deck says not to infer it from the others.

## Practice Questions

**Q1.** List the three named heads of EMMA on the deck and the output each one produces. What single property do all three outputs share?

> **Answer:** The planning head gives ego trajectory waypoints, the perception head gives 3D bounding boxes, and the road graph head gives lane graph elements (connectivity, drivable area). All outputs are generated autoregressively in tokenized form.

**Q2.** Name the four parts of the OmniDrive Drive LLM-Agent framing and say which part the deck places during training.

> **Answer:** Perception grounding, reasoning with instructions (DriveGPT), action generation (diffusion or transformer decoding of continuous trajectories), and self-reflection. Self-reflection, where the model predicts explanations for its chosen action, happens during training.

**Q3.** For an autoregressive planning head, how are the number of tokens per plan and the number of sequential decoding steps determined, and how does a regression head differ?

> **Answer:** The plan has waypoints times coordinates tokens, decoded one at a time, so the sequential steps equal the token count, and each step is a softmax over the bin vocabulary (under the shared-vocabulary assumption). A regression head produces all its continuous outputs in a single forward pass, with no vocabulary and no quantization.

**Q4.** Why does an autoregressive token head's step count grow with plan length while a diffusion expert's does not?

> **Answer:** Token steps grow as $N \cdot D$, one per coordinate, so a longer plan needs proportionally more steps. A diffusion expert runs a fixed $K$ evaluations over the whole vector, so a longer plan only makes each step process a larger vector.

**Q5.** Using the deck's Li Auto table, why can a result in the MindVLA-U1 preprint not be taken as a description of Li Auto's shipped driving software?

> **Answer:** The preprint is a research architecture that can be inspected. Production vehicle software is a versioned, deployed system with hardware and runtime constraints. The deck says not to equate every research setting with the shipped stack, and the GTC talk and annual disclosure give only motivation and workflow.

# End-to-End as a Spectrum (Levels A-E)

> **Final exam weight:** Module 6, End-to-End Autonomous Driving and VLA Models: **20% of the exam** (post-midterm), the instructor's figure. Topic: End-to-end driving and UniAD, about **6.7% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M6 | phase=post | topic="End-to-end driving and UniAD" | weight=20.0% -->

## Overview

End-to-end autonomous driving is not a binary switch between hand-coded rules and a single black-box neural network. Instead, driving stacks occupy a five-level architectural spectrum running from Level A to Level E, each representing a different balance between learned representations and classical engineering structure. Level A sits at the most modular extreme, pairing learned perception with a classic rule-based or optimization-based planner. Moving toward greater end-to-end learning, Level B uses a shared BEV state with learned prediction, Level C uses a planning-oriented multi-task network, and Level D generates tokenized trajectory outputs from a multimodal large language model (MLLM). Level E sits at the most learned extreme: a world model paired with a policy trained via closed-loop learning.

Choosing an architecture along this spectrum is not a matter of picking one universally optimal level. The core research challenge is to find the point on the spectrum that maximizes learning capacity while preserving verifiability. Moving toward Level E expands the system's ability to learn complex, interactive driving behavior directly from data, but it also makes internal reasoning harder to inspect, test, and formally certify. Staying near Level A keeps planning transparent and verifiable, but restricts learning capacity and can discard visual nuance at module boundaries.

In practice, spectrum levels are composable rather than mutually exclusive, and a single organization often deploys multiple levels simultaneously. A high-capacity end-to-end policy operating at Level D or Level E can be wrapped inside explicit constraints, runtime safety monitors, fallback controllers, and simulation test harnesses. Embedding a learned core policy inside an engineered safety shell allows teams to combine high learning capacity with enforceable operational guardrails.

## Key Concepts

- **Level A (Learned Perception + Classic Planner):** The least end-to-end point on the spectrum; perception is learned from data, while planning relies on classical rule-based or optimization-based algorithms.
- **Level B (BEV Shared State + Learned Prediction):** Introduces a unified bird's-eye-view (BEV) shared representation paired with learned motion prediction.
- **Level C (Planning-Oriented Multi-Task Network):** Trains perception, prediction, and planning heads jointly in a multi-task network oriented toward downstream planning quality.
- **Level D (Tokenized MLLM Trajectory Outputs):** Uses a multimodal large language model (MLLM) to emit driving trajectories as discrete tokens.
- **Level E (World Model + Policy with Closed-Loop Learning):** The most end-to-end point on the spectrum, combining a learned world model with a driving policy trained under closed-loop interaction.
- **Central Research Challenge:** Find the operating point on the Level A to E spectrum that maximizes learning capacity while preserving verifiability.
- **Multi-Level Composition in Production:** Spectrum levels are not mutually exclusive. A single driving stack can wrap a Level D or Level E policy with four classical safety mechanisms: explicit constraints, monitors, fallback controllers, and simulation tests.

### Common Pitfalls

- **Treating Level E as strictly superior to Level A:** The spectrum represents a tradeoff between learning capacity and verifiability, not a best-to-worst ranking; higher learning capacity increases verification difficulty.
- **Assuming a company must commit to exactly one level:** Real production stacks routinely blend levels by wrapping a learned Level D or Level E policy inside lower-level constraints, monitors, and fallback controllers.
- **Confusing Level B, Level C, and Level D:** Level B centers on a shared BEV state with learned prediction, Level C unifies tasks inside a planning-oriented multi-task network, and Level D specifically introduces tokenized MLLM trajectory outputs.

### ELI5

Think of the A-to-E spectrum like a slider from "strict checklist" to "experienced instinct." At Level A, the car learns to recognize objects with a neural network, then follows a traditional, rule-based route planner. By Level C, the car trains all its driving skills together so perception helps planning directly. At Level D and Level E, the car reasons with multimodal tokens or imagines future scenes in a world model to choose actions. Because pure instinct is hard to verify for safety, real self-driving companies put a safety cage around the learned driver using hard rules, monitors, backup controllers, and simulator tests.

## Worked Examples

### Example 1: Structural Mapping Across Levels A through E

| Level | Core Architecture | Learning Capacity | Verifiability | Typical Engineering Role |
| :--- | :--- | :--- | :--- | :--- |
| Level A | Learned perception + classic planner | Lowest | Highest | Safety-critical baselines and fallback stacks |
| Level B | BEV shared state + learned prediction | Low to moderate | High | Unified spatial representation with learned forecasting |
| Level C | Planning-oriented multi-task network | Moderate to high | Moderate | Joint differentiable training with inspectable heads |
| Level D | Tokenized MLLM trajectory outputs | High | Low to moderate | Semantic reasoning and trajectory tokenization |
| Level E | World model + policy (closed-loop learning) | Highest | Lowest | Closed-loop policy learning from simulated/real rollouts |

### Example 2: Composing Multiple Levels in a Single Deployed Stack

Suppose an autonomous vehicle team deploys a Level D tokenized MLLM policy to handle complex urban negotiations (yielding at unmarked crosswalks, navigating double-parked delivery trucks). To satisfy safety assurance requirements without downgrading the core policy to Level A, the team composes levels:

1. **Primary policy (Level D):** Produces candidate tokenized trajectories from camera video and navigation context.
2. **Explicit constraints and monitors:** Check every proposed trajectory against kinematic limits, lane boundaries, and minimum time-to-collision margins.
3. **Fallback controller (Level A-style safety layer):** Takes over with a verified emergency braking or minimum-risk maneuver if a monitor flags a constraint violation.
4. **Simulation tests:** Stress-test the wrapped policy across closed-loop edge cases before fleet deployment.

## Practice Questions

**Q1.** List all five levels of the end-to-end spectrum (Level A through Level E) in order with each level's defining architecture.

> **Answer:** Level A is learned perception with a classic planner. Level B is a BEV shared state with learned prediction. Level C is a planning-oriented multi-task network. Level D is tokenized MLLM trajectory outputs. Level E is a world model plus policy with closed-loop learning.

**Q2.** Contrast Level A and Level E in terms of architectural structure, learning capacity, and verifiability.

> **Answer:** Level A pairs learned perception with a classical rule-based or optimization-based planner, giving high verifiability and easy auditing of planning logic at the expense of lower end-to-end learning capacity. Level E pairs a world model with a policy trained through closed-loop learning, maximizing learning capacity for complex behaviors while making formal verification and debugging much harder.

**Q3.** What is the central research challenge posed by the Level A to E spectrum, and why is neither extreme automatically optimal?

> **Answer:** The research challenge is to find the point on the spectrum that maximizes learning capacity while preserving verifiability. Defaulting to Level A limits what the system can learn directly from driving data, whereas defaulting to Level E sacrifices transparency and makes safety verification difficult.

**Q4.** How can a single company use multiple levels of the spectrum simultaneously? Name the four wrapping mechanisms used in practice.

> **Answer:** Levels can be composed by embedding a high-capacity learned policy (such as Level D or Level E) inside a verifiable safety shell. Specifically, the end-to-end policy can be wrapped by explicit constraints, runtime monitors, fallback controllers, and simulation tests.

**Q5.** How does the Level A to E spectrum connect to the broader tradeoff between end-to-end driving being attractive and dangerous?

> **Answer:** Moving from Level A toward Level E captures the attractive side of end-to-end driving by expanding learning capacity and directly optimizing driving behavior. At the same time, it amplifies the dangerous side by hiding internal interfaces and reducing verifiability, turning a binary debate into a continuous design tradeoff.

---

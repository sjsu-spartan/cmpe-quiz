# Reality Check, Safety, Verification, and Evaluation

> **Final exam weight:** this topic is not named in the instructor's final-exam outline, so it carries no stated weight. It is kept for cumulative review.

<!-- tags: module=unmapped | phase=pre | topic="Cumulative Review" | weight=0% -->

## Overview

End-to-end (E2E) and foundation-model-based driving architectures increase driving capability and generalization, but they reduce internal transparency compared to traditional modular pipelines. Because internal reasoning is distributed across opaque neural weights rather than explicit intermediate interfaces, safety cannot be established from open-loop prediction metrics alone. Safe deployment requires **closed-loop evaluation**, where the autonomous vehicle's own actions alter future states and surrounding road users react dynamically.

World models help address rare-event testing by generating hazardous or unusual driving scenarios that would be dangerous or costly to collect on public roads. However, synthetic generation carries a strict verification requirement: **generated worlds must be validated before being trusted**. Unvalidated synthetic rollouts can hide physical inaccuracies, sensor artifacts, or unrealistic agent dynamics, leading to false safety conclusions.

Agentic AI also has a strictly bounded role in safety-critical engineering. Agentic systems can accelerate **testing and debugging** by organizing scenarios, triaging logs, and diagnosing failures, but they must **not act as unchecked decision-makers inside safety-critical loops**.

To compensate for model opacity, a deployable autonomous system requires five layers of external engineering scaffolding: **monitors**, **fallback behavior**, **redundancy**, **logging**, and **human-governed release processes**. Even with these safeguards, a central open research problem remains: **how to certify a model that reasons, adapts, generates data, and controls physical actions**, given that classical verification standards were built for static, narrowly scoped, deterministic software.

## Key Concepts

- **Capability vs. Transparency Tradeoff:**
  - End-to-end and foundation models expand driving capability across complex scenes, but reduce inspectability relative to modular pipelines.
- **Closed-Loop vs. Open-Loop Evaluation:**
  - Open-loop metrics compare predicted trajectories against recorded human logs without executing the predicted action.
  - Closed-loop evaluation feeds predicted controls back into the simulated or physical world, exposing compounding covariate shift and multi-agent interaction failures.
- **World Models and the Validation Requirement:**
  - World models synthesize rare scenarios (such as sudden cut-ins or severe occlusions) for stress testing.
  - Generated worlds are not automatically ground truth; they must be validated for physical, visual, and behavioral fidelity before supporting safety claims.
- **Bounded Role of Agentic AI:**
  - Appropriate role: assisting human engineers with offline testing, failure triage, and debugging.
  - Prohibited role: serving as an unchecked autonomous decision-maker inside safety-critical control loops.
- **Five Necessary Components of a Deployable Autonomous System:**
  1. **Monitors:** Runtime checks for out-of-distribution inputs, confidence drops, or safety-envelope violations.
  2. **Fallback behavior:** Minimum-risk maneuvers executed when primary autonomy degrades or fails.
  3. **Redundancy:** Independent sensing, compute, or algorithmic channels that prevent single-point failures.
  4. **Logging:** Persistent recording of sensor inputs, internal states, and control commands for auditing and forensics.
  5. **Human-governed release processes:** Evidence-based human review gates controlling when new models reach public roads.
- **Open Certification Problem:**
  - Certifying a model that simultaneously **reasons, adapts, generates data, and controls physical actions** remains an unsolved research challenge because traditional certification relies on static specifications and deterministic execution bounds.

### ELI5

A driving model that scores well when replaying recorded drives can still fail on the road, because on the road its own small mistakes change what it sees next. That is why safety checks need closed-loop tests, where the model's actions feed back into the simulated or real world. Simulated rare events help, but the simulator must be checked against reality first. AI agents can help engineers test and debug, but they should not make unchecked safety decisions. Because these models are hard to inspect, cars also need monitors, fallback behavior, redundancy, logging, and human release reviews.

## Worked Examples

### Example 1: Why Open-Loop Accuracy Can Mask Closed-Loop Failure

Consider an end-to-end driving policy evaluated on a curved highway merge:

1. **Open-loop test:** At every timestep $t$, the model receives the ground-truth recorded camera frame from a human drive and predicts waypoints over the next $3\text{ s}$. Suppose its mean open-loop displacement error is $e_{\text{open}} = 0.25\text{ m}$, which looks accurate because the vehicle position is reset to the human trajectory at every step.
2. **Closed-loop test:** The model's predicted steering command is actually applied to the vehicle dynamics. A small systematic steering bias of $\Delta \psi = 1.5^\circ$ shifts the vehicle slightly toward the lane boundary at $t + 1$.
3. **Compounding drift:** The camera now observes an off-center viewpoint rarely seen in expert demonstrations (covariate shift). Prediction error grows nonlinearly over $5\text{ s}$, causing a lane departure or forced interaction with an adjacent vehicle that never appeared in the open-loop metric.

This divergence demonstrates why closed-loop evaluation is mandatory for safety assessment.

### Example 2: Mapping the Five Deployment Safeguards to a Runtime Fault

Suppose a foundation-model planner encounters an unmarked flooded work zone at night:

| Safeguard Component | Concrete Runtime or Process Action |
| :--- | :--- |
| **Monitors** | Detect high epistemic uncertainty and a kinematic mismatch between the proposed trajectory and drivable free space |
| **Fallback behavior** | Trigger a controlled deceleration to a safe stop inside the lane or pull-off shoulder (minimum-risk maneuver) |
| **Redundancy** | Independent radar/LiDAR obstacle detector and rule-based collision checker enforce hard braking limits even if the vision planner misreads water reflections |
| **Logging** | Record synchronized multi-sensor streams, planner outputs, monitor triggers, and actuator commands for offline root-cause analysis |
| **Human-governed release processes** | Require engineers to verify the fix on validated closed-loop stress tests and sign off before deploying an updated model to the fleet |

## Practice Questions

**Q1.** Why is open-loop prediction accuracy insufficient to establish the safety of an end-to-end or foundation-model driving system?

> **Answer:** End-to-end and foundation models increase capability while reducing internal transparency. Open-loop metrics only compare single-step or short-horizon predictions against recorded expert trajectories without executing those predictions, so they miss compounding state errors (covariate shift) and dynamic reactions from other road users. Safety therefore requires closed-loop evaluation in addition to open-loop metrics.

**Q2.** A world model generates a rare highway cut-in scenario for testing. What condition must be satisfied before engineers can trust safety conclusions drawn from that scenario?

> **Answer:** The generated world must be validated before being trusted. Synthetic worlds can exhibit unrealistic vehicle dynamics, hallucinated physics, or implausible agent behavior, so validation is required to confirm that test outcomes reflect real-world driving physics and risk.

**Q3.** What role is appropriate for agentic AI in safety-critical autonomy engineering, and what role must it avoid?

> **Answer:** Agentic AI can assist engineers with testing, failure triage, and debugging across development workflows. It must not operate as an unchecked decision-maker inside safety-critical driving loops where unverified autonomous decisions directly control physical safety outcomes.

**Q4.** Name the five essential components of a deployable autonomous system that compensate for neural model opacity.

> **Answer:** The five components are monitors, fallback behavior, redundancy, logging, and human-governed release processes. Together they form an external safety scaffold around opaque end-to-end or foundation-model planners.

**Q5.** State the central open research problem in certifying modern autonomous driving models and explain why traditional certification methods fall short.

> **Answer:** The open research problem is how to certify a model that reasons, adapts, generates data, and controls physical actions. Traditional certification frameworks were built for static, narrowly scoped, deterministic software whose full state space can be specified and bounded in advance, whereas adaptive, generative, reasoning models exhibit dynamic behaviors that resist formal pre-deployment guarantees.

---

# Why End-to-End Driving Came Back

> **Final exam weight:** Module 6, End-to-End Autonomous Driving and vision-language-action (VLA) Models: **20% of the exam** (post-midterm), the instructor's figure. Topic: End-to-end driving and Unified Autonomous Driving (UniAD), about **6.7% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

## Overview

Autonomous driving architectures have evolved along a three-stage progression: modular training, planning-oriented training, and end-to-end policy. In modular training, perception, prediction, and planning are each optimized independently against separate proxy metrics such as object average precision (AP), map intersection over union (IoU), and tracking multiple object tracking accuracy (MOTA), hoping that stronger individual scores produce safer driving. Planning-oriented training reframes the objective: perception is useful only insofar as it improves safe, comfortable, goal-directed driving behavior. End-to-end policy removes intermediate task objectives altogether and maps raw sensor observations directly to control outputs.

End-to-end driving is both attractive and dangerous. It is attractive because it optimizes the metric that actually matters, driving behavior itself, rather than a bundle of proxy scores that may not align with planning quality. It is dangerous because it hides the intermediate interfaces (such as object lists and predicted trajectories) that enabled unit debugging, targeted testing, and safety certification. To manage this tension, modern production stacks adopt a practical compromise: a hybrid architecture combining a learned bird's-eye-view (BEV) or world-state representation, planning-oriented heads, and interpretable safety monitors.

Tesla's Full Self-Driving (FSD) architecture illustrates this shift in deployment. Starting with v12 in early 2024, Tesla replaced traditional hand-coded planning modules with an end-to-end neural network and removed more than 300,000 lines of C++ code. Across FSD v12 through v14, however, the system is not a pure black box: underneath the primary end-to-end neural decision engine, it retains a modular safety structure that includes a separate occupancy network and vector lane networks to feed the AI and enforce guardrails. Onboard, this stack runs locally on specialized Neural Processing Units (NPUs). The course decks do not give the hardware generation or the processing rate.

## Key Concepts

- **Three-Stage Training Progression:**
  - **Modular training:** Each subsystem (perception, prediction, planning) is optimized independently on per-task proxy metrics (object AP, map IoU, tracking MOTA), assuming better per-module scores yield better driving.
  - **Planning-oriented training:** Intermediate perception is evaluated and trained by whether it supports safe, comfortable, goal-directed driving behavior rather than isolated detection accuracy.
  - **End-to-end policy:** Intermediate objectives are eliminated, mapping raw sensor observations directly to control outputs.
- **Why End-to-End Is Attractive:** It directly optimizes the true objective, driving behavior, rather than disconnected proxy metrics that can diverge from safe planning.
- **Why End-to-End Is Dangerous:** It hides intermediate interfaces (detected objects, lane graphs, predicted trajectories) that make debugging, fault isolation, regression testing, and safety certification tractable.
- **The Modern Compromise:** A hybrid design combining a learned BEV or world-state representation, planning-oriented heads, and interpretable safety monitors to retain end-to-end learning capacity without sacrificing safety oversight.
- **Tesla FSD v12+ Transition (Early 2024):** Replaced traditional modular C++ planning logic with an end-to-end neural network, removing over 300,000 lines of C++ code.
- **Hybrid Safety Structure in FSD v12 to v14:** Although the primary decision engine is an end-to-end neural network, the stack is not a pure black box. It maintains an underlying modular safety structure with a separate occupancy network and vector lane networks to feed the AI and provide guardrails.
- **Onboard Compute:** The stack runs locally inside the vehicle on specialized NPUs, so the cycle time is set by the onboard processing rate. The processing rate is not given in the course decks, so this note does not state one.

### Common Pitfalls

- **Treating end-to-end driving as strictly black-box:** Production deployments like Tesla FSD v12 to v14 are hybrid architectures that pair a primary end-to-end neural network with modular safety components (occupancy and vector lane networks) and guardrails.
- **Confusing planning-oriented training with pure end-to-end policy:** Planning-oriented training still uses intermediate perception representations, judging and training them by their contribution to safe driving, whereas a pure end-to-end policy removes intermediate objectives altogether.
- **Equating higher perception AP with safer driving:** In modular training, improving proxy metrics such as object AP or map IoU on distant, irrelevant objects does not guarantee safer planning or fewer collisions.

### ELI5

Think of learning to ride a bicycle. Modular training is like taking separate written quizzes on balance, road signs, and pedal pressure and hoping you ride well afterward. Planning-oriented training practices those skills specifically for how they help you stay upright and reach your destination. End-to-end policy skips the separate quizzes and practices riding directly from what your eyes see to how you steer. Because a pure black-box rider is hard to inspect if something goes wrong, modern self-driving cars keep safety guardrails underneath, like an occupancy grid and lane map, to double-check the neural network on every cycle.

## Worked Examples

### Example 1: Comparing the Three Training Paradigms

| Stage | Optimization Target | Intermediate Interfaces | Main Advantage | Main Limitation |
| :--- | :--- | :--- | :--- | :--- |
| Modular training | Per-task proxies (object AP, map IoU, tracking MOTA) | Explicit boxes, tracks, lanes, rules | Easy to debug, test, and certify per module | Proxy metrics can misalign with safe driving |
| Planning-oriented training | Safe, comfortable, goal-directed driving behavior | Shared learned representations and task heads | Aligns perception with planning needs | More complex multi-task training |
| End-to-end policy | Direct raw-observation-to-control behavior | None (hidden internal features) | Optimizes driving behavior directly | Hides interfaces needed for debugging and certification |

### Example 2: Per-Cycle Budget at a Given Rate

For any onboard processing rate $f$, the time available per cycle is $T_{\text{cycle}} = 1000\text{ ms} / f$. The onboard system must run visual encoding, its auxiliary safety networks (occupancy and vector lanes), and the primary end-to-end driving network within that budget, which is why the compute runs locally rather than in a remote cloud. (A worked number needs a rate from a source. The course decks do not give one.)

## Practice Questions

**Q1.** Describe the three-stage progression from modular training to end-to-end policy, stating what changes in the optimization target at each stage.

> **Answer:** Modular training optimizes each subsystem (perception, prediction, planning) independently on its own proxy metric such as object AP, map IoU, or tracking MOTA. Planning-oriented training shifts the criterion so perception is judged and trained by whether it supports safe, comfortable, goal-directed driving behavior. End-to-end policy removes intermediate objectives entirely and maps raw observations directly to control outputs.

**Q2.** Why is end-to-end driving described as both attractive and dangerous?

> **Answer:** It is attractive because it can optimize the metric that actually matters, driving behavior itself, instead of proxy per-task scores. It is dangerous because it hides intermediate interfaces (such as detected objects and predicted trajectories) that previously made debugging, testing, and safety certification possible.

**Q3.** What three components make up the modern compromise between pure modular stacks and pure end-to-end policies?

> **Answer:** The modern compromise combines a learned BEV or world-state representation, planning-oriented heads, and interpretable safety monitors. Together they preserve end-to-end learning capacity while maintaining inspectability and safety oversight.

**Q4.** What architectural change took place in Tesla's FSD starting with v12 in early 2024, and why is FSD v12 to v14 still considered a hybrid architecture rather than a pure black box?

> **Answer:** Starting with v12 in early 2024, Tesla replaced traditional hand-coded modules with an end-to-end neural network and removed over 300,000 lines of C++ code. Even so, FSD v12 to v14 retains a modular safety structure underneath the primary neural engine, using a separate occupancy network and vector lane networks to feed the AI and establish guardrails.

**Q5.** Describe where Tesla's FSD v12 to v14 stack runs, and state how the per-cycle time budget is computed from the processing rate $f$.

> **Answer:** The stack runs locally on onboard Neural Processing Units. The course decks do not give a processing rate, so the per-cycle budget cannot be computed from the course material. For any rate $f$, the budget is $1000\text{ ms} / f$.

---

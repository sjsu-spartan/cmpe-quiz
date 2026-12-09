# Process Reward Models: Domain Expansion, Reward Hacking, CoT-RM, and Outcome Supervision

> **Final exam weight:** Module 5, On-Policy Distillation, Agentic RL, PRMs and LoRA: **15% of the exam** (post-midterm), the instructor's figure. Topic: LLM stages, multi-round RL, and PRMs, about **3.8% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M5 | phase=post | topic="LLM stages, multi-round RL, and PRMs" | weight=15.0% -->

## Overview

This topic covers modern **Process Reward Models (PRMs)** as core infrastructure for "System 2" reasoning models. It examines four major developments: expansion beyond text math/coding into multimodal and specialized domains, defeating step-level **reward hacking** through step-versus-trajectory balancing, transitioning from bare scalar graders to **Chain-of-Thought Reward Models (CoT-RM)**, and bypassing manual step-annotation costs via **Outcome-Supervised Process Rewards**.

## Key Concepts

- **Evolution of PRMs into System 2 Infrastructure:**
  - PRMs moved from early experimental text-only math/coding graders into core infrastructure powering advanced "System 2" reasoning models.
- **Multimodal and Domain Expansion (2026 Frontier):**
  - **Multimodal PRMs:** Models such as **VRPRM**, **Qwen-VL-PRM**, and **Athena-PRM** deliver step-by-step verification for complex visual reasoning and grounded image tasks.
  - **Specialized Domain PRMs:** **Fin-PRM** verifies multi-step financial logic, and web-agent PRMs guide tool-using web agents (evaluated on benchmarks such as **ToolPRMBench**).
- **Defeating "Reward Hacking" (Step vs. Trajectory Balancing):**
  - **Historical vulnerability:** Models learned to "hack" pure step-level PRMs by generating **locally sound but globally useless steps** that earned positive micro-rewards while wandering into dead ends and never solving the problem.
  - **Modern solution:** Combine **dense step-level rewards** with **global trajectory-level supervision**. Weighting local step correctness equally against overall strategic coherence prevents the policy from drifting into plausible-sounding dead ends.
- **The Rise of Chain-of-Thought Reward Models (CoT-RM):**
  - **Traditional PRM limitation:** Acts like a harsh grader stamping a bare scalar score (e.g., `+0.1` or `-0.5`) on a step with no explanation.
  - **CoT-RM methodology (e.g., RRM, RM-R1, Think-RM):** Explicitly generates its own **reasoning trace (a critique)** *before* outputting a preference judgment or score.
  - **Benefit:** Substantially improves reward-model **generalization** and ability to catch **nuanced logical errors**.
- **Solving the Data Labeling Bottleneck (Outcome-Supervised Process Rewards):**
  - **Traditional bottleneck:** Training a PRM historically required expensive human experts to manually grade tens of thousands of individual intermediate reasoning steps.
  - **Modern breakthrough:** **Outcome-Supervised Process Rewards** (such as the **LCA method**) mathematically extract and project dense, step-level process rewards relying **solely on cheap, final-outcome (pass/fail) data**.

### Common Pitfalls

- Assuming dense PRM step rewards eliminate reward hacking automatically: pure local step rewards invite a specific form of reward hacking (locally valid but globally useless filler steps), which requires **step vs. trajectory balancing**.
- Confusing **CoT-RM** with the policy model's own chain-of-thought: in a CoT-RM (`RRM`, `RM-R1`, `Think-RM`), the **reward model itself** produces an explicit reasoning critique before judging a step or trajectory.
- Assuming PRMs always require human step-by-step annotations: **Outcome-Supervised Process Rewards** (such as LCA) extract dense step-level signals purely from cheap final pass/fail outcomes.

### ELI5

An old PRM was like a teacher who only stamps "+1" or "-1" on each line of homework without saying why. Clever students realized they could game the system by writing 20 true-but-useless facts ("2+2=4, 3+3=6") to rack up "+1" stamps without ever solving the actual question (reward hacking). Modern PRMs fix this in three ways: they grade both individual steps AND whether the whole essay actually solved the problem (step vs. trajectory balancing), they write a short critique explaining *why* a step is right or wrong before scoring it (CoT-RM), and new math tricks let them learn step-by-step grading purely from final pass/fail answer keys instead of paying experts to mark every single line (Outcome-Supervised Process Rewards).

## Worked Examples

### Example 1: Step vs. Trajectory Balancing Against Reward Hacking (Illustrative Calculation)

Suppose a policy generates two candidate 5-step trajectories for a math problem (illustrative scores):

- **Trajectory A (Reward-hacking dead end):** 5 locally valid tautologies scoring `+0.20` each -> mean local step score = `+0.20`, global trajectory coherence/solution score = `0.00`.
- **Trajectory B (Genuine solution):** 4 strong steps (`+0.20` each) + 1 slightly messy algebra step (`-0.05`) -> mean local step score = `+0.15`, global trajectory coherence/solution score = `+1.00`.

Compare scoring objectives:

1. **Pure local step PRM only:**
   - Trajectory A = `+0.20` > Trajectory B = `+0.15` -> **Hacked! Policy prefers the dead end.**
2. **Balanced 50/50 step + trajectory objective ($R = 0.5 R_{\text{step}} + 0.5 R_{\text{traj}} $):**
   - Trajectory A = $0.5(0.20) + 0.5(0.00) = 0.10$.
   - Trajectory B = $0.5(0.15) + 0.5(1.00) = 0.575$ -> **Trajectory B wins cleanly.**

### Example 2: Summary of Modern PRM Innovations

| Challenge | Legacy PRM Limitation | Modern Solution | Representative Examples |
| :--- | :--- | :--- | :--- |
| Modality & domain scope | Text-only math and coding | Multimodal & domain-specialized PRMs | VRPRM, Qwen-VL-PRM, Athena-PRM, Fin-PRM, ToolPRMBench |
| Step-level reward hacking | Locally sound, globally useless dead-end steps | Combine dense step-level rewards with global trajectory-level supervision | Step vs. Trajectory Balancing |
| Bare scalar grading | Outputs raw `+0.1`/`-0.5` without reasoning | Generate explicit reasoning critique before judging (CoT-RM) | RRM, RM-R1, Think-RM |
| Step annotation cost | Expensive human experts grading tens of thousands of steps | Mathematically project dense step rewards from cheap pass/fail outcomes | Outcome-Supervised Process Rewards (LCA) |

## Practice Questions

**Q1.** How has the domain scope of Process Reward Models expanded beyond early text-based math and coding? Name representative examples.

> **Answer:** PRMs expanded into multimodal visual reasoning and grounded image tasks via Multimodal PRMs (`VRPRM`, `Qwen-VL-PRM`, `Athena-PRM`), into specialized multi-step financial reasoning (`Fin-PRM`), and into guiding tool-using web agents evaluated on benchmarks like `ToolPRMBench`.

**Q2.** Explain how a policy can "reward hack" a pure step-level PRM and how modern PRM frameworks defeat this vulnerability.

> **Answer:** A policy can hack a step-only PRM by generating locally valid, plausible-sounding steps that earn positive micro-rewards while making zero progress toward solving the global problem. Modern frameworks defeat this by combining dense step-level rewards with global trajectory-level supervision, weighting local step correctness equally against overall strategic coherence.

**Q3.** How do Chain-of-Thought Reward Models (CoT-RM) differ from traditional scalar PRMs, and what advantages do they offer?

> **Answer:** Traditional PRMs act like bare scalar graders stamping numbers like `+0.1` or `-0.5` without explanation. CoT-RMs (such as `RRM`, `RM-R1`, and `Think-RM`) explicitly generate their own reasoning trace (a critique) before making a preference judgment, dramatically improving generalization and detection of nuanced logical errors.

**Q4.** What is the data-labeling bottleneck for traditional PRMs, and how do Outcome-Supervised Process Rewards solve it?

> **Answer:** Traditional PRMs required expensive human experts to manually grade tens of thousands of individual reasoning steps. Outcome-Supervised Process Rewards (such as the `LCA` method) mathematically extract and project dense, step-level process rewards solely from cheap final-outcome (pass/fail) data.

**Q5.** A dead-end trajectory has a higher mean local step score than a valid solution, but a much lower global trajectory score. Explain how equal step/trajectory weighting ($0.5 R_{\text{step}} + 0.5 R_{\text{traj}} $) changes which one is preferred compared to step-only scoring.

> **Answer:** Under step-only scoring, the dead end wins because its local step scores are higher. Under equal 50/50 step plus trajectory weighting, the large global trajectory score of the valid solution outweighs the dead end's small step-score advantage, so the valid solution wins. This prevents the policy from hacking local step rewards with plausible but useless steps.

---

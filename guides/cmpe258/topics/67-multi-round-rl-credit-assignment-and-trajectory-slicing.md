# Multi-Round RL Credit Assignment and Trajectory Slicing

> **Final exam weight:** Module 5, On-Policy Distillation, Agentic RL, PRMs and LoRA: **15% of the exam** (post-midterm), the instructor's figure. Topic: LLM stages, multi-round RL, and PRMs, about **3.8% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M5 | phase=post | topic="LLM stages, multi-round RL, and PRMs" | weight=15.0% -->

## Overview

This topic covers how multi-round agent trajectories are formulated for autoregressive LLMs as sliced $(x, y)$ pairs, why sparse end-of-episode rewards expose the fundamental **Credit Assignment Problem**, and how four training paradigms (**SFT**, **Standard RL PPO/GRPO**, **Process Reward Models**, and **On-Policy Distillation**) handle per-step supervision across long trajectories.

## Key Concepts

- **Autoregressive Trajectory Representation $(x, y)$:**
  - $x$ represents the **entire cumulative history** of the environment observations and previous agent actions up to that exact moment.
  - $y$ represents the **single next action (or token)** the agent chose.
- **The Credit Assignment Problem:**
  - Slicing a long trajectory (for example, **50 actions** to fix a bug) into independent $(x, y)$ training pairs exposes a severe bottleneck when the agent only receives a final reward of `+1` at the end when tests pass.
  - The optimizer has **no idea which of those 50 sliced $(x, y)$ pairs actually earned the point** (and which steps were wasted detours or lucky recoveries).
  - Goal: transform a **sparse, end-of-episode reward** problem into a **dense, step-by-step evaluation** so the model receives precise feedback for every $(x, y)$ pair it generates.
- **Four Ways Algorithms Treat Sliced $(x, y)$ Pairs:**
  1. **Supervised Fine-Tuning (SFT):** Ignores reward entirely. Given a human expert trace cut into $(x, y)$ pairs, SFT maximizes the probability of **every single $y$ equally**, implicitly assuming every step in the trace was perfect.
  2. **Standard RL (PPO / GRPO):** Cuts the trajectory into $(x, y)$ pairs and mathematically **"smears" the final end-of-trace reward backward across all steps**. In GRPO, if the final answer gets a high relative score, **every single $(x, y)$ pair** in that trajectory receives the **exact same positive advantage multiplier** on its gradient. Because it cannot isolate which specific step was the breakthrough, learning on long traces becomes **extremely noisy** and demands massive trial and error to average out.
  3. **Process Reward Models (PRMs):** Popularized by OpenAI's o1 and DeepSeek's math models. Instead of waiting for one delayed reward at the end, a separate AI model (the PRM) inspects **every single sliced $(x, y)$ pair** during the trajectory and assigns a **micro-reward** (for example, `+0.1` for a valid logical deduction, `-0.5` for a syntax error).
  4. **On-Policy Distillation (OPD):** A **Teacher model** computes a **dense target probability distribution** for every single $(x, y)$ slice (combining on-policy student trajectories with dense token-level supervision).

### Common Pitfalls

- Thinking GRPO assigns different advantages to different turns within a single trajectory: in outcome-only GRPO, every sliced $(x, y)$ pair in the same rollout receives the **exact same trajectory-level advantage multiplier**, which is why reward smearing occurs.
- Confusing $x$ with only the latest tool output: in autoregressive multi-round RL, $x$ is the **entire cumulative history** of environment observations and prior actions up to that moment, not just the previous turn.
- Treating PRMs and OPD as giving identical feedback types: a **PRM** issues a scalar **micro-reward** per step (`+0.1`, `-0.5`), whereas **OPD** provides a full **dense target probability distribution** over the vocabulary from a teacher model at every $(x, y)$ slice.

### ELI5

Imagine a basketball team playing 50 possessions and winning by 1 point at the buzzer. SFT assumes every single pass in a highlight tape was flawless. Standard RL (GRPO) gives every single one of the 50 plays the exact same gold star, even the sloppy passes that nearly lost the ball, so players need hundreds of games to figure out which plays helped. A PRM puts a coach on the sideline giving `+0.1` or `-0.5` after every single play. OPD puts a Hall-of-Fame coach next to each player showing the exact percentage of what they would have done at every single second.

## Worked Examples

### Example 1: Comparing Supervision Granularity Across Four Methods

| Method | Reward / Supervision Source | Feedback per Sliced $(x, y)$ Pair | Handling of Imperfect Intermediate Steps |
| :--- | :--- | :--- | :--- |
| SFT | Human expert trace (no reward) | Equal log-likelihood maximization on every $y$ | Assumes every step in the trace was perfect |
| Standard RL (PPO / GRPO) | Sparse end-of-episode outcome reward | Same trajectory advantage smeared across all $(x, y)$ pairs | Reinforces lucky/wasted steps equally with breakthrough steps; very noisy on long traces |
| Process Reward Model (PRM) | Separate step-grading AI model | Scalar micro-reward per step (e.g., `+0.1` valid step, `-0.5` syntax error) | Directly rewards valid steps and penalizes bad steps |
| On-Policy Distillation (OPD) | Teacher model on student rollouts | Dense target probability distribution per $(x, y)$ slice | Provides rich token-level distribution guidance on student states |

### Example 2: Signal Dilution in Reward Smearing (Illustrative Calculation)

Suppose a 50-action bug-fixing trajectory succeeds (`+1` final reward), where only **2 actions** were genuine breakthroughs, **40 actions** were neutral exploration, and **8 actions** were minor dead ends before recovery (illustrative breakdown).

- Under **outcome-only GRPO smearing**, all `50` sliced $(x, y)$ pairs receive the exact same positive advantage $+A > 0$. Thus, `8 / 50 = 16%` of gradient updates actively reinforce dead-end actions, and `40 / 50 = 80%` reinforce neutral noise, leaving only `2 / 50 = 4%` targeting the true breakthroughs.
- Under a **PRM**, the 2 breakthroughs and valid steps receive positive micro-rewards (e.g., `+0.1`), while bad syntax/dead-end steps receive negative micro-rewards (e.g., `-0.5`), eliminating positive reinforcement of the 8 bad steps.

## Practice Questions

**Q1.** In autoregressive Multi-Round RL, what do $x$ and $y$ represent when slicing a long agent trajectory?

> **Answer:** $x$ is the entire cumulative history of the environment and previous actions up to that exact moment, and $y$ is the single next action (or token) chosen by the agent.

**Q2.** State the Credit Assignment Problem in multi-round agent RL using a 50-action bug-fixing example.

> **Answer:** If an agent takes 50 actions to fix a bug and receives a `+1` reward only when unit tests pass at the very end, slicing the trajectory into 50 independent $(x, y)$ pairs leaves the optimizer unable to tell which specific actions earned the final reward and which were useless or harmful.

**Q3.** Why does outcome-only GRPO become extremely noisy on long multi-round trajectories?

> **Answer:** GRPO mathematically smears the final end-of-trace reward backward across every step: every sliced $(x, y)$ pair in a successful trajectory receives the exact same positive advantage multiplier. Because it cannot isolate breakthrough steps from wasted or erroneous steps, it requires massive trial and error to average out the noise.

**Q4.** How do Process Reward Models (PRMs) differ from On-Policy Distillation (OPD) in providing dense per-step feedback?

> **Answer:** A PRM uses a separate trained model to inspect each $(x, y)$ pair and output a scalar micro-reward (such as `+0.1` for a valid deduction or `-0.5` for a syntax error). In OPD, a Teacher model evaluates the student's on-policy trajectory and provides a dense target probability distribution for every $(x, y)$ slice.

**Q5.** What assumption does Multi-Round SFT make when slicing a human trace into $(x, y)$ pairs, and why does it ignore reward?

> **Answer:** SFT ignores reward entirely and maximizes the probability of every action $y$ equally across all sliced $(x, y)$ pairs, implicitly assuming that every single step taken in the human expert trace was optimal.

---

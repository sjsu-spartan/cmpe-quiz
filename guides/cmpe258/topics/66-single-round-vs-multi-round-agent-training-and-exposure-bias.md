# Single-Round vs Multi-Round Agent Training and Exposure Bias

> **Final exam weight:** Module 5, On-Policy Distillation, Agentic RL, PRMs and LoRA: **15% of the exam** (post-midterm), the instructor's figure. Topic: LLM stages, multi-round RL, and PRMs, about **3.8% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M5 | phase=post | topic="LLM stages, multi-round RL, and PRMs" | weight=15.0% -->

## Overview

This topic covers the shift from single-round static code generation ("The Copilot Era") to multi-round tool-using agent training ("The Autonomous Agent Era"). It explains why multi-round Supervised Fine-Tuning (Behavioral Cloning) breaks down under **exposure bias** once a deployed agent enters an unexpected error state, and how multi-round on-policy Reinforcement Learning in an execution sandbox unlocks **self-correction**.

## Key Concepts

- **Single-Round Training (The Copilot Era):**
  - The model's sole job is to output a single block of code given a static prompt.
  - **Single-Round SFT:** Uses simple input-output pairs (`[Prompt: "Write a sorting function", Answer: "def sort(x):..."]`) so the model mimics the syntax and logic of human-written code.
  - **Single-Round RL:** The model generates multiple candidate implementations, a **compiler or test runner grades them (`+1` for passing, `-1` for failing)**, and the policy learns to favor code structures that execute successfully.
- **Multi-Round Training (The Autonomous Agent Era):**
  - The agent has access to interactive tools such as **Bash**, a **Python Interpreter**, and a **File Editor**.
  - Training data becomes a **multi-turn trace** of alternating model actions and environment observations (command outputs, tracebacks, file contents).
- **Multi-Round SFT (Behavioral Cloning) and Exposure Bias:**
  - **Setup:** Feed the model a multi-turn trace of a human senior engineer flawlessly fixing a bug so it predicts the next correct action given the history (for example, `"After seeing this KeyError, output a sed command"`).
  - **The Flaw (Exposure Bias):** Behavioral cloning only teaches the **"happy path"** (expert states). If the deployed agent hallucinates a wrong bash command on Turn 1, it lands in an unexpected error state it never saw in the clean SFT traces. Because it has no training signal for recovering from its own mistakes, it typically **gets stuck in a loop**.
- **Multi-Round RL (On-Policy Exploration) and Self-Correction:**
  - **Setup:** Drop the agent into an **actual execution sandbox** and require it to solve the task across multiple turns.
  - **Mechanism:** The agent generates its own actions, makes real mistakes, reads the resulting error logs, tries a different approach, and iterates until the issue is solved.
  - **Reward:** Receives a **sparse, delayed reward (`+1`) only at the very end** when the tests pass. The RL algorithm (such as **GRPO** or **PPO**) must perform **credit assignment** across the multi-turn trace (for example, 10 turns) to determine which tool calls drove success.
  - **Outcome:** Because the agent produces its own errors during on-policy rollouts and is rewarded for navigating out of them, it develops the critical metacognitive skill of **self-correction**.

### Common Pitfalls

- Confusing single-round RL with multi-round RL: single-round RL still evaluates one static code completion against a compiler (`+1`/`-1`), whereas multi-round RL places the model in an interactive sandbox with tools across multiple turns of observation and recovery.
- Assuming larger flawless human traces solve exposure bias in multi-round SFT: adding more "happy path" senior-engineer traces still leaves the model unexposed to its own off-distribution Turn-1 mistakes.
- Forgetting the cost of multi-round on-policy RL: while on-policy exploration unlocks self-correction, delayed end-of-episode rewards introduce the **credit assignment problem** across long trajectories.

### ELI5

Single-round training is like taking a closed-book quiz where you write one answer and get graded immediately. Multi-round SFT is like memorizing a perfect video walkthrough of a video game: the moment you press one wrong button and fall into a pit that was never in the walkthrough, you panic and walk into the wall forever (exposure bias). Multi-round RL is actually playing the game in a practice sandbox, falling into pits yourself, reading what went wrong, and getting a trophy only when you beat the level, which teaches you how to recover from mistakes (self-correction).

## Worked Examples

### Example 1: Comparing Single-Round vs Multi-Round SFT and RL

| Regime | Interaction Structure | Training Signal | Main Strength | Primary Limitation |
| :--- | :--- | :--- | :--- | :--- |
| Single-Round SFT | Static prompt -> 1 code block | `[Prompt, Answer]` imitation | Learns syntax and human code patterns | Static, no execution verification |
| Single-Round RL | Static prompt -> multiple code candidates | Compiler grading (`+1` pass, `-1` fail) | Favors executable code structures | No multi-turn tool use or iterative debugging |
| Multi-Round SFT (Behavioral Cloning) | Multi-turn tool trace (Bash, Python, File Editor) | Next-action imitation on flawless expert trace | Fast warm-start for tool syntax | **Exposure bias:** only teaches happy path; loops on unseen errors |
| Multi-Round RL (On-Policy Exploration) | Multi-turn sandbox interaction with tools | Sparse delayed `+1` when tests pass (PPO/GRPO) | Learns **self-correction** from own errors | Hard **credit assignment** across long trajectories |

### Example 2: Compounding Exposure Bias Across Turns (Illustrative Calculation)

Suppose a behavioral-cloning agent has a per-turn probability $p = 0.90$ of matching the expert's "happy path" action, and any single mistake pushes it into an unrecoverable unseen error state (illustrative numbers).

- Over a **1-turn** single-round task, success probability is $0.90^1 = 90.0\%$.
- Over a **10-turn** multi-round debugging trace, the probability of zero mistakes is:

$$P(\text{all 10 turns happy path}) = 0.90^{10} \approx 0.3487 = 34.9\%$$

Thus, even a 90%-accurate behavioral cloner fails on `65.1%` of 10-turn trajectories without on-policy self-correction.

## Practice Questions

**Q1.** Contrast Single-Round SFT and Single-Round RL in the "Copilot Era."

> **Answer:** In Single-Round training, the model outputs one code block for a static prompt. Single-Round SFT trains on `[Prompt, Answer]` pairs to mimic human code syntax and logic, whereas Single-Round RL generates multiple code variations, grades them with a compiler (`+1` pass, `-1` fail), and reinforces structures that execute successfully.

**Q2.** What changes in the environment and training data when moving from Single-Round Training to Multi-Round Training?

> **Answer:** In Multi-Round Training ("The Autonomous Agent Era"), the agent gains access to interactive tools such as Bash, a Python Interpreter, and a File Editor, and training data shifts from single prompt-answer pairs to multi-turn interaction traces between the model and the environment.

**Q3.** Define exposure bias in Multi-Round SFT (Behavioral Cloning) and describe how it manifests at deployment time.

> **Answer:** Exposure bias occurs because Multi-Round SFT trains only on flawless expert traces (the "happy path"). When the deployed agent hallucinates an incorrect command on Turn 1, it enters an unexpected error state absent from the SFT traces, lacks recovery behavior, and typically gets stuck in a loop.

**Q4.** Explain how Multi-Round RL (On-Policy Exploration) unlocks self-correction in tool-using agents.

> **Answer:** Multi-Round RL places the agent inside a real sandbox where it executes its own actions across multiple turns, makes real mistakes, reads the resulting error logs, adjusts its strategy, and receives a delayed `+1` reward when tests finally pass. Experiencing and recovering from its own errors during training teaches the metacognitive skill of self-correction.

**Q5.** Why does a small per-turn error rate make happy-path behavioral cloning fragile for long-horizon agents, and what training stage addresses it?

> **Answer:** A behavioral-cloning agent that cannot recover once it leaves the happy path fails an episode if it errs on any turn, so the chance of finishing cleanly shrinks multiplicatively as the number of turns grows. Because SFT traces never show recovery, the agent has no way out of error states. This is why happy-path cloning must be followed by on-policy multi-round RL, which trains on the agent's own mistakes.

---

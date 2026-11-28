## Group 4B: On-Policy Distillation, Multi-Round Agent RL, PRMs, and LoRA

Covers Parts 62 to 69 (Week 13 L24 and L25, Post-Midterm).

### On-Policy Distillation (OPD, OPSD, MOPD) and LLM Phases

- **OPD / OPSD / MOPD:** In **OPD**, the student generates its own rollouts (on-policy, avoiding SFT exposure bias) while a Teacher scores every student token with dense target probabilities (`top-k` distillation reduces storage/compute; rollout generation causes GPU bubbles). **MOPD** merges multiple isolated GRPO domain specialists (Math, Code, Agent, IF) into one student (DeepSeek-V4 pipeline: `SFT -> GRPO specialists -> MOPD`).
- **Six LLM Development Phases & Ceilings:** `ICL` (temporary activation), `SFT` (teaches format/tone, unlocks latent knowledge), `Preference (RLHF/DPO)` (capped by judge quality), `RLVR (GRPO)` (capped by best guess the model can generate), `Distillation/OPD` (inherits teacher flaws), `Continual Learning` (routing and memory infrastructure).

### Single-Round vs Multi-Round Agent RL and Credit Assignment

- **Single-Round ("Copilot Era"):** Static prompt -> one code block; SFT mimics `[Prompt, Answer]` pairs, RL uses compiler `+1/-1` grading.
- **Multi-Round ("Autonomous Agent Era"):** Interactive tools (`Bash`, `Python Interpreter`, `File Editor`).
  - **Multi-Round SFT (Behavioral Cloning):** Only teaches the **"happy path"** -> suffers from **exposure bias** (a Turn-1 mistake drops the agent into an unseen error state and loops).
  - **Multi-Round RL (On-Policy Exploration):** Agent acts in a real sandbox, makes mistakes, reads error logs, retries, and learns **self-correction** from delayed `+1` test-pass rewards.
- **Trajectory Slicing & Credit Assignment:** Slicing a 50-action trace into $(x, y)$ pairs (cumulative history $x$, next action $y$) exposes credit assignment:
  - **SFT:** ignores reward, maximizes every $y$ equally.
  - **Standard RL (PPO/GRPO):** smears final advantage uniformly across all 50 pairs -> noisy on long traces.
  - **PRMs:** grade each $(x, y)$ pair with scalar micro-rewards (`+0.1` valid deduction, `-0.5` syntax error).
  - **OPD:** teacher gives dense target probability distribution for every $(x, y)$ slice.

### Modern Process Reward Models (PRMs)

- **Domain Expansion:** Multimodal PRMs (`VRPRM`, `Qwen-VL-PRM`, `Athena-PRM`), financial logic (`Fin-PRM`), and web-agent PRMs (`ToolPRMBench`).
- **Defeating Reward Hacking:** Combine dense step-level rewards with **global trajectory-level supervision** (balancing local correctness against strategic coherence) to stop locally sound but globally useless dead ends.
- **CoT-RM (`RRM`, `RM-R1`, `Think-RM`):** Reward model writes its own reasoning critique before judging -> better generalization and catches nuanced logical errors.
- **Outcome-Supervised Process Rewards (`LCA`):** Mathematically extracts dense step-level rewards solely from cheap final pass/fail data, bypassing expensive manual step annotation.

### LoRA (Low-Rank Adaptation)

- **Motivation:** Full fine-tuning ($W' = W_0 + \Delta W$) exhausts GPU VRAM by storing Adam momentum and variance for every parameter.
- **Low-Rank Factorization:** Freeze $W_0 \in \mathbb{R}^{d \times k}$, train $\Delta W = BA$ with $A \in \mathbb{R}^{r \times k}, B \in \mathbb{R}^{d \times r}$ ($r \ll \min(d, k)$, common $r \in \{8, 16, 32, 64\}$), cutting trainable params from $dk$ to **$r(d + k)$**.
- **Scaling & Initialization:** Forward pass $h = W_0 x + \frac{\alpha}{r} BAx$ keeps update magnitude stable when changing $r$. Initialize **$A$ random Gaussian** and **$B$ absolute zeros** so $BA = 0$ at step 0 ($W_0 + BA = W_0$).
- **Zero-Latency Deployment:** Merge linearly offline ($W_{\text{merged}} = W_0 + \frac{\alpha}{r}BA$, shorthand $W_0 + BA$) for identical inference speed plus fast multi-task adapter swapping.

# LLM Development Phases and the Current Status of RL in LLMs

> **Final exam weight:** Module 5, On-Policy Distillation, Agentic RL, PRMs and LoRA: **15% of the exam** (post-midterm), the instructor's figure. Topic: LLM stages, multi-round RL, and PRMs, about **3.8% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M5 | phase=post | topic="LLM stages, multi-round RL, and PRMs" | weight=15.0% -->

## Overview

Modern LLM post-training splits along a practical engineering boundary: **stylistic alignment** (System 1 behaviors such as tone, formatting, and persona) versus **deliberate reasoning** (System 2 behaviors such as competition math and multi-step coding). Alongside this split, LLM adaptation spans six distinct phases from zero-weight prompting through continual memory infrastructure. Understanding what each phase modifies and its fundamental **capability ceiling** guides which post-training algorithm to deploy for a given engineering objective.

## Key Concepts

- **System 1 Alignment (Tone, Style, and Persona):**
  - Dominated by **off-policy preference optimization** methods such as **DPO**, **ORPO**, and **KTO**.
  - Because politeness, Markdown formatting, and persona consistency can be captured in static preference pairs without online exploration, off-policy methods are substantially cheaper and sufficient.
- **System 2 Reasoning (Advanced Multi-Step Problem Solving):**
  - Driven by a resurgence of **on-policy RL** that scales post-training compute (demonstrated by reasoning models such as OpenAI's o1 and DeepSeek-R1).
  - The field has shifted away from brittle, general-purpose neural reward models toward **verifiable reward environments** paired with memory-efficient, critic-free policy optimization algorithms such as **GRPO**.
- **Six Phases of LLM Adaptation and Their Capability Ceilings:**
  - **In-Context Learning (ICL):** Conditions the model on task instructions and few-shot demonstrations inside the prompt without altering weights ($\Delta \theta = 0 $). Acts as a temporary activation that vanishes once the context window closes.
  - **Supervised Fine-Tuning (SFT):** Updates model weights via next-token maximum likelihood on curated demonstrations. Primarily teaches *how to talk* (assistant format, tone, structure, and tool syntax), unlocking and surfacing knowledge already acquired during pre-training rather than efficiently teaching large amounts of new factual knowledge.
  - **Preference Optimization (RLHF and DPO):** Aligns the model's judgment and stylistic preferences with human or AI evaluators. **Capability ceiling:** strictly bounded by the discernment and accuracy of the judges providing preference labels.
  - **Reinforcement Learning with Verifiable Rewards (RLVR):** Used in domains with deterministic automated checkers (such as math and coding). The policy samples many candidate solutions and reinforces those verified correct. **Capability ceiling:** bounded by the best valid solution the model can already sample with non-zero probability, connecting directly to the $\text{pass@}1$ vs. $\text{pass@}k$ debate over whether RL expands capability or sharpens sampling efficiency.
  - **Distillation and On-Policy Distillation (OPD):** Transfers a larger or specialist teacher's competence into a smaller or unified student quickly via dense token-level supervision. **Capability ceiling:** bounded by the teacher, inheriting the teacher's systematic flaws and blind spots.
  - **Continual Learning (Routing and Memory Infrastructure):** Rather than continuously mutating core weights (which risks catastrophic forgetting), modern continual learning emphasizes surrounding system infrastructure: where to store new experiences, how to update external memory stores, and how to route queries dynamically.

### Common Pitfalls

- Treating the System 1 / System 2 split as a rigid theoretical law rather than a practical cost-vs-exploration guideline: stylistic tasks rarely justify online RL rollouts, whereas hard reasoning tasks benefit from verifiable on-policy exploration.
- Assuming SFT is the primary mechanism for injecting new factual knowledge: SFT mainly teaches response format, tone, and procedure, surfacing knowledge learned during pre-training.
- Assuming RLVR expands capability without bound: outcome-only RLVR can only reinforce trajectories the policy already has non-zero probability of generating (raising $\text{pass@}1$ toward the base model's $\text{pass@}k$ ceiling).
- Assuming a distilled student automatically surpasses its teacher: distillation clones competence efficiently, but it inherits the teacher's systematic errors and blind spots unless supplemented by independent RL or stronger supervision.

### ELI5

Prompting (ICL) is borrowing a cheat sheet for one quiz and handing it back afterward. SFT is learning how to format neat exam answers using knowledge you already studied. Preference tuning is learning what graders like to read. RLVR is practicing problems against a strict answer key until you reliably pick your best attempts. Distillation is copying a top student's notes, mistakes included. Continual learning is upgrading your filing cabinet and search index instead of rewriting your textbook every day.

## Worked Examples

### Example 1: Matching Engineering Tasks to Post-Training Methods

| Target Task | Recommended Method | Engineering Rationale |
| :--- | :--- | :--- |
| Make a support chatbot polite and consistent in Markdown | Off-policy preference tuning (DPO, ORPO, or KTO) | Stylistic System 1 alignment; static preference pairs are cheap and sufficient |
| Improve competition math and unit-tested coding accuracy | On-policy RLVR (such as GRPO with a verifier) | Verifiable System 2 reasoning benefits from on-policy exploration and objective grading |
| Teach a raw base model assistant chat formatting | Supervised Fine-Tuning (SFT) | Teaches response structure and tone, unlocking pre-trained knowledge |
| Compress a strong large model into a fast smaller model | Distillation or On-Policy Distillation (OPD) | Rapidly transfers teacher competence via dense token-level supervision |
| Combine multiple domain-specific RL experts into one model | Multi-Teacher On-Policy Distillation (MOPD) | Integrates multi-domain distributions stably without weight averaging or sequential forgetting |
| Retain new user or enterprise knowledge across sessions without weight drift | Continual learning (routing and external memory) | Updates surrounding memory and routing infrastructure without risking catastrophic forgetting in core weights |

### Example 2: Quantifying Capability Ceilings

Consider three quantitative illustrations of how each post-training phase is bounded:

1. **Preference Tuning Ceiling (Judge Noise):** Suppose an AI or human judge mislabels subtle reasoning comparisons with probability $p_{\text{err}} = 0.20$. Even with infinite preference pairs, preference tuning receives corrupted gradient direction on $20\%$ of pairs and cannot reliably surpass the judge's $80\%$ discrimination accuracy.
2. **RLVR Sampling Ceiling ($\text{pass@}1$ vs. $\text{pass@}k$):** Suppose a base model evaluated on a math benchmark achieves $\text{pass@}1 = 0.22$ and $\text{pass@}64 = 0.76$ on Problem Set A, but $\text{pass@}64 = 0.00$ on Problem Set B. On Set A, RLVR can substantially lift $\text{pass@}1$ toward $0.76$ by sharpening probability mass onto correct reasoning chains. On Set B, every rollout receives zero reward, yielding zero learning signal for outcome-only RLVR.
3. **Distillation Ceiling (Teacher Blind Spots):** If a teacher model systematically fails on a class of edge-case proofs (accuracy $0\%$), pure distillation toward that teacher's distribution replicates those failures in the student rather than inventing a new proof strategy.

## Practice Questions

**Q1.** Contrast when off-policy preference methods (such as DPO) are sufficient versus when on-policy RL (such as GRPO with verifiers) is preferred.

> **Answer:** Off-policy methods like DPO, ORPO, and KTO are cheaper and sufficient for System 1 alignment (tone, persona, and formatting), where static preference pairs capture the target style. On-policy RL with verifiable reward environments (such as GRPO) is preferred for System 2 reasoning tasks like math and coding, where the policy must actively explore multi-step solution paths against objective checkers.

**Q2.** Explain what Supervised Fine-Tuning (SFT) changes in a base LLM and what it does not primarily provide.

> **Answer:** SFT updates model weights to teach assistant format, tone, and response structure ("how to talk"), unlocking and surfacing knowledge already acquired during pre-training rather than serving as the primary source of new factual knowledge.

**Q3.** State the fundamental capability ceiling for preference tuning, RLVR, and distillation.

> **Answer:** Preference tuning (RLHF/DPO) is capped by judge accuracy and discernment; RLVR is capped by the best valid solution the model can generate with non-zero probability; and distillation is capped by the teacher, inheriting the teacher's systematic flaws and blind spots.

**Q4.** How does the RLVR capability ceiling relate to $\text{pass@}1$ and $\text{pass@}k$ metrics?

> **Answer:** If RLVR primarily reinforces correct paths already present in the base model's sampling support, it raises $\text{pass@}1$ toward the existing $\text{pass@}k$ frontier. When $\text{pass@}k$ is zero for a hard problem class, outcome-only RLVR receives no positive verifier signal to bootstrap a solution.

**Q5.** How does continual learning differ in mechanism from SFT, preference tuning, RLVR, and distillation?

> **Answer:** SFT, preference tuning, RLVR, and distillation all update the core model weights directly, whereas modern continual learning focuses on surrounding routing and memory infrastructure (deciding where to store new experiences, how to retrieve them, and how to route queries) to incorporate new information without causing catastrophic forgetting in core weights.

---

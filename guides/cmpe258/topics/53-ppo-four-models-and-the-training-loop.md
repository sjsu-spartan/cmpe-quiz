# PPO in RLHF: The Four Models and the Training Loop

> **Final exam weight:** Module 4, Post-Training Alignment: RLHF (PPO), GRPO and DPO: **20% of the exam** (post-midterm), the instructor's figure. Topic: RLHF and PPO, about **6.7% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M4 | phase=post | topic="RLHF and PPO" | weight=20.0% -->

## Overview

Applying Proximal Policy Optimization (PPO) to align a language model requires coordinating four distinct neural networks rather than training a single model in isolation: the trainable actor (policy), a frozen reference model, a frozen reward model, and a trainable critic (value model).

Each training iteration cycles through four phases: generating rollouts from the active policy, computing KL-penalized rewards using the frozen reward and reference models, estimating per-token values and advantages with the critic, and running mini-batch gradient updates on the actor and critic.

## Key Concepts

- **Actor ($\pi_\theta$, trainable).** The active language model being optimized, initialized from the supervised fine-tuned (SFT) checkpoint. It generates candidate responses and receives PPO policy-gradient updates.
- **Reference model ($\pi_{\text{ref}}$, frozen).** An immutable copy of the initial SFT checkpoint. It supplies baseline token probabilities for the KL divergence penalty, anchoring the actor so it does not drift into degenerate, high-reward gibberish.
- **Reward model ($r_\phi$, frozen).** A preference model trained beforehand on human rankings. It takes a prompt and generated response $(x, y)$ and outputs a single scalar score.
- **Critic / Value model ($V_\omega$, trainable).** A value network, typically initialized from the reward model with a scalar value head. For every token state $s_t$, it predicts the expected future cumulative reward so PPO can compute per-token advantages.
- **Trainable versus frozen split.** Only two of the four models receive gradient updates during PPO: the actor ($\theta $) and the critic ($\omega $). Both the reference model ($\pi_{\text{ref}} $) and the reward model ($r_\phi $) remain frozen throughout training.
- **KL-regularized RLHF objective.** PPO maximizes expected preference reward penalized by divergence from the frozen reference policy:

$$\max_{\theta} \; \mathbb{E}_{x \sim \mathcal{D},\, y \sim \pi_\theta(\cdot \mid x)} \left[ r_\phi(x, y) - \beta \, D_{\text{KL}}\!\left(\pi_\theta(y \mid x) \,\Vert\, \pi_{\text{ref}}(y \mid x)\right) \right]$$

Here $\beta > 0$ controls the penalty strength. Because standard deep learning optimizers perform minimization, implementations minimize the negative of this objective.
- **Four phases of one PPO iteration.** Every outer training step executes four ordered stages:
  1. **Rollout generation:** Sample a batch of prompts $x$, generate responses $y$ autoregressively from the current policy (recorded as $\pi_{\text{old}}$), and store states $s_t$, chosen tokens $a_t$, and actor log-probabilities $\log \pi_{\text{old}}(a_t \mid s_t)$.
  2. **Reward and KL scoring:** Pass each $(x, y)$ pair through the frozen reward model $r_\phi$ and frozen reference model $\pi_{\text{ref}}$ to assemble per-token KL-adjusted rewards.
  3. **Advantage estimation:** Run the critic $V_{\text{old}}(s_t)$ across the sequence and compute per-token advantages $A_t$ (via Generalized Advantage Estimation) and return targets $R_t = A_t + V_{\text{old}}(s_t)$.
  4. **Mini-batch optimization:** Perform one or more epochs of mini-batch gradient steps updating the actor with the clipped PPO objective and the critic with squared-error value loss, then discard the rollout buffer and repeat.
- **Hardware and VRAM cost.** Standard full-parameter PPO holds four LLM-scale networks in GPU memory simultaneously, plus gradients and optimizer states for both trainable networks (actor and critic), activations, and generation KV caches. In practice, systems reduce this footprint using techniques such as LoRA adapters (sharing a single base backbone between actor and reference), model offloading, or critic-free algorithms like GRPO.

### Common Pitfalls

- **Confusing the reference model with the reward model.** The reference model outputs token log-probabilities for the KL divergence penalty; the reward model outputs a scalar preference score for the prompt-response pair.
- **Assuming the critic is frozen because it starts from the reward model.** Although the critic is commonly initialized from reward model weights, the critic is actively trained during PPO while the reward model stays frozen.
- **Thinking the reference model tracks the actor over time.** Updating $\pi_{\text{ref}}$ to match $\pi_\theta$ at every iteration would erase the long-run anchor to the original SFT distribution and allow cumulative drift.
- **Counting only model weights when estimating GPU memory.** For trainable networks, gradients, optimizer states (such as Adam first and second moments), activations, and KV caches often exceed raw weight memory by several multiples.

### ELI5

Four teammates work together in each practice round. One writes the answer (actor), one remembers how the team wrote on day one so the writer does not go off the rails (reference), one grades the finished answer (reward model), and one guesses at each word how well the answer will turn out (critic). Only the writer and the guesser practice and change their habits; the day-one example and the grader never change.

## Worked Examples

### Example 1: Weight Memory Budget for Four 7B Models

Assume all four models in full-parameter PPO have $7 \times 10^9$ parameters stored in 16-bit floating point ($2$ bytes per parameter). Using decimal gigabytes ($1\text{ GB} = 10^9\text{ bytes} $):

1. Weight memory per model:

$$7 \times 10^9 \text{ params} \times 2 \text{ bytes/param} = 14 \times 10^9 \text{ bytes} = 14\text{ GB}$$

2. Weight memory for all four models:

$$4 \times 14\text{ GB} = 56\text{ GB}$$

This $56\text{ GB}$ covers model weights alone. Training the actor and critic with mixed-precision AdamW additionally requires fp32 master weights ($4$ B/param), gradients ($2$ to $4$ B/param), and Adam first and second moments ($8$ B/param) for each trainable model, adding roughly $14$ to $16$ bytes per trainable parameter (another $98$ to $112\text{ GB}$ per trainable 7B model), plus forward activations and decoding KV caches.

### Example 2: Rollout Log-Probability Storage per Batch

Consider a rollout batch of $B = 64$ sampled responses, each $T = 500$ tokens long.

1. Actor log-probabilities $\log \pi_{\text{old}}(a_t \mid s_t)$ stored during rollout:

$$64 \times 500 = 32{,}000 \text{ scalar values}$$

2. Reference log-probabilities $\log \pi_{\text{ref}}(a_t \mid s_t)$ cached for the same tokens:

$$64 \times 500 = 32{,}000 \text{ scalar values}$$

3. Combined stored log-probabilities: $64{,}000$ scalars. In 32-bit float ($4$ bytes each), this buffer takes only $256\text{ KB}$, showing that VRAM is dominated by model parameters, optimizer states, activations, and KV caches rather than stored scalar log-probabilities.

## Practice Questions

**Q1.** Name the four models used in PPO for RLHF. For each model, state its initialization and whether its weights are trainable or frozen.

> **Answer:** The actor ($\pi_\theta $) is initialized from the SFT model and is trainable. The reference model ($\pi_{\text{ref}} $) is a frozen copy of the SFT model. The reward model ($r_\phi $) is pretrained on human preference rankings and stays frozen. The critic ($V_\omega $) is typically initialized from the reward model and is trainable. Thus, only the actor and critic are updated during PPO.

**Q2.** Explain why PPO in RLHF includes a frozen reference model alongside the reward model, and write the regularized objective.

> **Answer:** Because the reward model is an imperfect learned proxy, optimizing its score alone allows the policy to discover out-of-distribution hacks that score highly while producing poor text. Adding a KL divergence penalty against the frozen SFT reference model $\pi_{\text{ref}}$ constrains policy drift: $\max_\theta \mathbb{E}[r_\phi(x, y) - \beta \, D_{\text{KL}}(\pi_\theta(y \mid x) \,\Vert\, \pi_{\text{ref}}(y \mid x))]$. The reward model drives preference alignment while the reference model anchors fluency and coherence.

**Q3.** Why does counting only model weights underestimate the GPU memory needed for full-parameter PPO, and which two models account for most of the extra state?

> **Answer:** Weights are only one memory consumer. The actor and critic are trainable, so each also needs gradients, optimizer states (such as Adam first and second moments and fp32 master weights), and intermediate activations for backpropagation. Autoregressive rollout generation additionally needs key-value (KV) caches. The frozen reference and reward models need weights only, so the extra training state comes mostly from the actor and critic, and it often exceeds raw weight memory by several multiples.

**Q4.** Walk through the four phases of a single PPO iteration in RLHF and explain why the rollout phase must be repeated after each optimization step.

> **Answer:** First, during rollout, the actor generates responses for a batch of prompts while recording states, chosen tokens, and actor log-probabilities. Second, the frozen reward and reference models compute preference scores and token-level KL penalties. Third, the critic predicts state values to compute per-token advantages and return targets. Fourth, mini-batch gradient updates adjust the actor (clipped PPO loss) and critic (MSE value loss). The rollout phase must repeat because the actor weights change during optimization, so fresh trajectories must be sampled from the updated policy.

**Q5.** Analyze the behavior of the KL-regularized RLHF objective in the two extreme regimes $\beta = 0$ and very large $\beta \to \infty$.

> **Answer:** When $\beta = 0$, the KL penalty disappears and the actor maximizes raw reward model score $r_\phi(x, y)$ without restraint, maximizing the risk of reward hacking and linguistic degradation. When $\beta$ is very large, any deviation from $\pi_{\text{ref}}$ incurs a steep penalty, pinning $\pi_\theta \approx \pi_{\text{ref}}$ so the policy barely improves beyond the initial SFT model. Tuning $\beta$ balances alignment gain against drift protection.

---

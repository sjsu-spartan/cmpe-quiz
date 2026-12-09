# RLHF as a Reinforcement Learning Problem and Pipeline

> **Final exam weight:** Module 4, Post-Training Alignment: RLHF (PPO), GRPO and DPO: **20% of the exam** (post-midterm), the instructor's figure. Topic: RLHF and PPO, about **6.7% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M4 | phase=post | topic="RLHF and PPO" | weight=20.0% -->

## Overview

Reinforcement learning from human feedback (RLHF) frames language model alignment as a sequential decision-making problem. An autoregressive language model serves as the policy, each generated token is an action, a finished response is a trajectory, and a learned reward model supplies the scalar feedback that approximates human preference.

In the standard four-stage alignment pipeline (popularized by InstructGPT, Ouyang et al., 2022), a base model undergoes pretraining, supervised fine-tuning (SFT), reward modeling (RM), and reinforcement learning fine-tuning (typically with Proximal Policy Optimization, PPO). Only the final stage uses reinforcement learning; the first three stages rely on supervised objectives.

## Key Concepts

- **Policy ($\pi_\theta $).** The language model being aligned. Given a prompt $x$ and previously generated tokens $y_{<t}$, it outputs a categorical probability distribution $\pi_\theta(a_t \mid s_t)$ over the vocabulary to select the next token.
- **Action space ($\mathcal{A} $).** The discrete token vocabulary $\mathcal{V}$, commonly on the order of $50{,}000$ tokens (and up to $100{,}000+$ in newer tokenizers). Each decoding step selects one token $a_t \in \mathcal{V}$.
- **State / observation space ($\mathcal{S} $).** At generation step $t$, the state $s_t = (x, y_{<t})$ is the prompt concatenated with all tokens emitted before step $t$. Because sequences vary over a large vocabulary, the number of possible states grows exponentially as $|\mathcal{V}|^L$.
- **Reward signal ($R $).** The training reward combines a learned preference score $r_\phi(x, y)$ with a regularization term that penalizes policy drift from a frozen reference model (the KL divergence penalty).
- **Four-stage RLHF pipeline.** Alignment proceeds in four sequential stages:
  1. **Pretraining:** Next-token prediction over large text corpora to acquire broad language and world knowledge.
  2. **Supervised fine-tuning (SFT):** Imitation learning on curated prompt-response demonstrations written by human labelers so the model learns instruction-following format and style.
  3. **Reward modeling (RM):** Human labelers rank multiple candidate responses sampled for the same prompt. A reward model $r_\phi(x, y)$ is trained via supervised pairwise ranking loss to assign higher scalar scores to preferred responses.
  4. **RL fine-tuning (PPO):** Starting from the SFT model as the policy, the model generates responses, the frozen RM scores them, and PPO updates the policy weights to raise reward while staying close to the reference model.
- **Pairwise reward modeling objective.** Given a prompt $x$, a preferred response $y_w$, and a rejected response $y_l$, the standard Bradley-Terry ranking loss is:

$$\mathcal{L}_{\text{RM}}(\phi) = -\mathbb{E}_{(x, y_w, y_l)} \left[ \log \sigma\!\left(r_\phi(x, y_w) - r_\phi(x, y_l)\right) \right]$$

where $\sigma(z) = 1 / (1 + e^{-z})$ is the logistic sigmoid. Minimizing this loss increases the score margin $r_\phi(x, y_w) - r_\phi(x, y_l)$.
- **Why the reward model is frozen during RL.** The RM is trained once on preference rankings and then frozen before PPO begins. Keeping $r_\phi$ fixed provides a stationary scoring function for policy optimization rather than a moving target.
- **Standard tooling.** In practice, sequence-classification backbones from Hugging Face `transformers` (such as `AutoModelForSequenceClassification` with a single scalar output head) implement reward models, while libraries such as `trl` (`PPOConfig`, `PPOTrainer`) wrap rollout generation, KL computation, and PPO updates.
- **Alignment goals and algorithm choices.** Conversational alignment targets qualities such as helpfulness, truthfulness, and harmlessness. While the SFT, RM, and PPO sequence is a widely adopted pipeline, PPO is not the only alignment algorithm: alternatives include on-policy critic-free methods such as GRPO and off-policy direct methods such as DPO.

### Common Pitfalls

- **Confusing the reward model with the policy.** The reward model only scores prompt-response pairs; the language model policy generates the tokens and receives weight updates during RL.
- **Assuming PPO trains the reward model.** Reward modeling happens before RL using supervised pairwise rankings. During PPO, the reward model weights stay frozen.
- **Mixing up actions and states.** The action $a_t$ is the single next token chosen at step $t$. The state $s_t$ is the entire context sequence $(x, y_{<t})$ up to that step.
- **Conflating the KL penalty and PPO clipping.** Both regularize policy updates, but the KL penalty anchors the policy to the frozen SFT reference across the whole run, whereas PPO clipping bounds the probability ratio against the rollout policy within one batch update.
- **Treating PPO as the only alignment method.** Direct Preference Optimization (DPO) skips explicit reward modeling and online RL rollouts, and Group Relative Policy Optimization (GRPO) replaces the critic with group-normalized rewards.

### ELI5

Think of aligning a language model like coaching a writer. First, the writer reads millions of books (pretraining). Next, editors show the writer example articles to imitate (SFT). Then, editors rank pairs of the writer's drafts so a separate automated judge learns what good writing looks like (reward modeling). Finally, the judge is locked in place, and the writer practices writing new drafts, adjusting its habits to earn higher scores without drifting so far that it forgets how to write clear English (PPO).

## Worked Examples

### Example 1: Scale of the Language Model State Space

Suppose a language model uses a vocabulary of size $V = 50{,}000$ and processes contexts of length $L = 500$ tokens. Estimate the number of distinct token sequences $V^L$.

1. Compute the base-10 logarithm of the vocabulary size:

$$\log_{10}(V) = \log_{10}(50{,}000) = \log_{10}(5 \times 10^4) \approx 4.69897$$

2. Multiply by the sequence length $L = 500$:

$$\log_{10}(V^L) = 500 \times 4.69897 = 2349.485$$

3. Exponentiate back to base 10:

$$V^L = 10^{2349.485} = 10^{0.485} \times 10^{2349} \approx 3.05 \times 10^{2349}$$

This number vastly exceeds the number of atoms in the observable universe ($\sim 10^{80} $). Tabular RL methods that store a value or action distribution per state are impossible here; the policy must be a neural function approximator that generalizes across token sequences.

### Example 2: Four-Stage Pipeline Signals and Pairwise Reward Loss

The table below summarizes the learning paradigm and data source across the four stages of RLHF.

| Stage | Learning paradigm | Training signal | Data source |
| :--- | :--- | :--- | :--- |
| Pretraining | Supervised (self-supervised) | Next-token cross-entropy | Large unlabeled text corpora |
| SFT | Supervised | Demonstration imitation loss | Human-written prompt-response pairs |
| Reward modeling | Supervised | Pairwise ranking loss | Human preference rankings of sampled responses |
| PPO fine-tuning | Reinforcement learning | Frozen RM score minus KL penalty | Online policy rollouts scored by the RM |

To see how the reward modeling loss works numerically, consider a prompt $x$ with a preferred answer $y_w$ and a rejected answer $y_l$.

- **Correctly ordered scores:** Suppose $r_\phi(x, y_w) = 2.0$ and $r_\phi(x, y_l) = 0.5$. The margin is $\Delta = 2.0 - 0.5 = 1.5$. Then $\sigma(1.5) = 1 / (1 + e^{-1.5}) \approx 0.8176$, giving a small loss of $-\ln(0.8176) \approx 0.2014$.
- **Misordered scores:** Suppose $r_\phi(x, y_w) = 0.5$ and $r_\phi(x, y_l) = 2.0$. The margin is $\Delta = -1.5$. Then $\sigma(-1.5) \approx 0.1824$, giving a much larger loss of $-\ln(0.1824) \approx 1.7014$.

Gradient descent on $\mathcal{L}_{\text{RM}}(\phi)$ pushes $r_\phi(x, y_w)$ up and $r_\phi(x, y_l)$ down until the model's scalar scores agree with human rankings.

## Practice Questions

**Q1.** Map language model fine-tuning under RLHF to standard reinforcement learning components: policy, action space, state, and reward.

> **Answer:** The policy $\pi_\theta$ is the language model producing next-token distributions. The action space $\mathcal{A}$ is the token vocabulary $\mathcal{V}$ (typically around $50{,}000$ tokens), where each step chooses one token $a_t$. The state $s_t = (x, y_{<t})$ is the prompt concatenated with all tokens generated before step $t$. The reward combines the scalar preference score $r_\phi(x, y)$ from the frozen reward model with a KL divergence penalty that limits drift from the reference policy.

**Q2.** Explain why reward modeling precedes PPO in the RLHF pipeline, what supervision signal trains the reward model, and why the reward model is frozen during PPO.

> **Answer:** PPO requires a scalar reward for every generated response, which is too slow and expensive to obtain from live human annotators on every batch. Therefore, human labelers first rank candidate responses to the same prompt, and the reward model is trained via supervised pairwise ranking loss to predict those preferences. Freezing the reward model before PPO gives the policy optimizer a fixed evaluation target instead of a shifting objective.

**Q3.** What is the purpose of adding a policy-shift constraint to the reward signal during RLHF, and how do the KL penalty and PPO clipping differ in how they constrain the policy?

> **Answer:** Without a policy-shift constraint, the policy can over-optimize quirks in the learned reward model and produce degenerate text that scores highly but fails human judgment. The KL penalty anchors the active policy $\pi_\theta$ to the frozen SFT reference model $\pi_{\text{ref}}$ over the entire training run, whereas PPO clipping limits the probability ratio $\pi_\theta / \pi_{\text{old}}$ within a single batch update to keep each gradient step bounded.

**Q4.** With a vocabulary of $50{,}000$ tokens and a $500$-token sequence length, explain why tabular reinforcement learning fails for language models and what replaces it.

> **Answer:** The number of distinct $500$-token sequences is $50{,}000^{500} \approx 3.05 \times 10^{2349}$, which is vastly too large to enumerate or store in a state-action lookup table. Language model RLHF therefore uses parameterized deep neural networks (transformers) as function approximators for the policy, reward model, and value model so that learning generalizes across unseen token contexts.

**Q5.** A colleague claims that because InstructGPT used SFT, reward modeling, and PPO, PPO is the only way to align an LLM from preference data. Evaluate this claim.

> **Answer:** The claim is false. SFT followed by reward modeling and PPO is a classic, widely used alignment pipeline, but PPO is only one algorithm for optimizing preferences. Alternative methods include Group Relative Policy Optimization (GRPO), which remains on-policy but removes the learned value critic by normalizing rewards across groups of sampled responses, and Direct Preference Optimization (DPO), which trains off-policy directly on static preference pairs without fitting a separate reward model or running online rollouts.

---

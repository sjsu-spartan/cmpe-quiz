# Top-K Token Distributions, the GPU Bubble, and Rollout Engineering

> **Final exam weight:** Module 5, On-Policy Distillation, Agentic RL, PRMs and LoRA: **15% of the exam** (post-midterm), the instructor's figure. Topic: RLHF systems and rollout efficiency, about **3.8% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M5 | phase=post | topic="RLHF systems and rollout efficiency" | weight=15.0% -->

## Overview

Scaling dense on-policy distillation and reinforcement learning requires solving two systems bottlenecks. First, comparing next-token distributions across modern vocabularies of 128,000 or more tokens creates heavy memory and network transfer overhead unless distributions are compressed via Top-K truncation and re-normalization. Second, synchronous on-policy loops create severe hardware idling known as the GPU bubble, because training nodes wait for full global batches of rollouts before updating weights. Modern post-training stacks address this bubble through time-sharing colocation, asynchronous ring buffers, and micro-batch pipeline overlap.

## Key Concepts

- **Full-vocabulary distillation overhead.** Computing and transferring exact probability distributions across a full vocabulary (for example, $V = 128{,}000$ tokens) at every position of every long rollout consumes huge amounts of GPU memory and interconnect bandwidth.
- **Spiky LLM distributions.** At most decoding steps, language model next-token distributions are highly concentrated: over 99% of probability mass typically lies within the Top-10 to Top-50 tokens, while the vast tail holds probabilities near $10^{-8}$.
- **Top-K extraction and re-normalization.** Distillation pipelines commonly extract only the Top-K probabilities (for example, $K = 50$) and re-normalize them so they form a valid distribution summing to $1$:

$$
\tilde{p}_i = \frac{p_i}{\sum_{j \in \mathcal{T}_K} p_j}, \qquad i \in \mathcal{T}_K
$$

  This cuts memory and communication volume by a factor of $V / K$ (orders of magnitude) while preserving nearly all probability mass. Because tail truncation is an approximation, systems where tail calibration matters (and bandwidth permits) may still opt for full-vocabulary KL.
- **Inference engine log-probability APIs.** High-throughput serving engines such as vLLM expose `logprobs` to return Top-K log-probabilities during student rollout generation and `prompt_logprobs` to evaluate Top-K log-probabilities over an existing student sequence during the teacher's scoring pass, avoiding full-vocabulary tensor extraction from GPU memory.
- **Synchronous latency bottleneck and the global batch barrier.** In a naive synchronous on-policy RL loop, the training engine cannot begin computing losses or gradients until the inference engine finishes an entire global batch of rollouts (for example, 1,024 responses). Once the batch finishes, inference waits while training updates weights and broadcasts them back.
- **The GPU bubble.** This strict sequential barrier causes alternating idle periods: training GPUs sit idle during the rollout phase, and inference GPUs sit idle during the gradient update phase. Because rollout generation is often much slower than the update pass, overall cluster utilization drops sharply.
- **Time-sharing colocation.** Tailored for resource-constrained teams, colocation places the inference engine (such as vLLM) and the training engine (such as DeepSpeed or FSDP) on the same GPU pool and toggles between generation and update phases. This eliminates separate idle GPU pools and keeps rollouts strictly on-policy, at the cost of step latency and engine switching overhead.
- **Asynchronous ring buffers.** Tailored for large clusters, this architecture decouples dedicated inference nodes from dedicated training nodes via a ring buffer over high-speed interconnects and messaging layers (such as NCCL and Redis). Inference pushes finished micro-batches without blocking and training pulls continuously. Both pools stay busy, at the cost of slight **off-policy staleness** (rollouts come from slightly older policy weights), which PPO and GRPO tolerate through probability-ratio clipping.
- **Micro-batch pipeline overlap.** In advanced overlapped pipelines, intermediate tensors (logits and hidden states) stream across GPUs over high-bandwidth interconnects (such as NVLink) before full sequences finish, allowing the backward pass of micro-batch $A$ to overlap with the forward generation of micro-batch $B$. This targets cluster utilization above 80%, trading off higher systems and scheduling complexity.

### Common Pitfalls

- **Treating Top-K divergence as exact.** Dropping the vocabulary tail and re-normalizing approximates full-vocabulary KL; it is not identical when low-probability tokens matter.
- **Forgetting to re-normalize after Top-K truncation.** Raw Top-K probabilities sum to strictly less than $1$, which violates probability distribution assumptions in KL or JS divergence formulas.
- **Assuming asynchronous ring buffers remain strictly on-policy.** Decoupled producer-consumer queues introduce bounded policy lag (off-policy staleness), relying on ratio clipping to maintain stability.
- **Swapping vLLM log-probability flags.** Use `logprobs` when sampling student rollouts and `prompt_logprobs` when scoring the student's completed trajectory with the teacher.

### ELI5

If a restaurant kitchen waits until every dinner order of the night is cooked before the dishwasher starts washing a single plate, half the staff is always standing idle. Colocation has the same staff switch between cooking and washing; a ring buffer lets cooks drop finished plates onto a conveyor belt for dedicated dishwashers; pipeline overlap starts washing the first plates while the next course is still on the stove.

## Worked Examples

### Example 1: Memory reduction from Top-K extraction

Consider a model with vocabulary size $V = 128{,}000$ using Top-K truncation with $K = 50$:

- Fraction of vocabulary retained: $\frac{50}{128{,}000} = 0.000390625 \approx 0.0391\%$.
- Compression ratio: $\frac{128{,}000}{50} = 2{,}560\times$.

Storing and transmitting Top-50 logits/probabilities instead of full-vocabulary vectors reduces transfer volume by more than three orders of magnitude.

### Example 2: Re-normalizing a Top-K probability slice

Suppose the top $K = 3$ token probabilities at a step are $p_1 = 0.60$, $p_2 = 0.30$, and $p_3 = 0.05$, with the remaining $0.05$ mass spread across the tail:

1. Kept probability mass: $Z_K = 0.60 + 0.30 + 0.05 = 0.95$.
2. Re-normalized probabilities:
   - $\tilde{p}_1 = \frac{0.60}{0.95} = 0.6316$
   - $\tilde{p}_2 = \frac{0.30}{0.95} = 0.3158$
   - $\tilde{p}_3 = \frac{0.05}{0.95} = 0.0526$
3. Verification: $0.6316 + 0.3158 + 0.0526 = 1.0000$.

### Example 3: Quantifying the GPU bubble in a synchronous loop

Suppose a cluster is split into two equal-sized GPU pools (one dedicated to inference rollouts and one dedicated to training updates). Each step runs a 60-minute rollout phase followed sequentially by a 20-minute update phase:

- Total cycle time: $60 + 20 = 80\text{ min}$.
- Training pool idle fraction: $\frac{60}{80} = 75\%$.
- Inference pool idle fraction: $\frac{20}{80} = 25\%$.
- Overall cluster utilization across both pools:

$$
\text{Utilization} = \frac{60 + 20}{2 \times 80} = \frac{80}{160} = 50\%
$$

Half of the cluster's GPU-hours are lost solely to sequential synchronization barriers.

### Example 4: Global batch arithmetic with group rollouts

If a synchronous GRPO training step uses a global batch of $1{,}024$ generated responses and samples $G = 64$ rollouts per prompt, the number of distinct prompts processed per update step is:

$$
\frac{1{,}024\text{ responses}}{64\text{ rollouts/prompt}} = 16\text{ prompts}
$$

## Practice Questions

**Q1.** Why is full-vocabulary KL expensive in per-token distillation, and how does Top-K re-normalization mitigate it?

> **Answer:** Computing and transferring probabilities over 128,000+ vocabulary tokens at every sequence position consumes massive memory and interconnect bandwidth. Because LLM next-token distributions are spiky (over 99% of mass usually sits in the top 10 to 50 tokens), extracting only the Top-K probabilities (such as $K = 50$) and re-normalizing them cuts memory and transfer by orders of magnitude while preserving almost all distribution mass.

**Q2.** Explain why the kept Top-K probabilities must be re-normalized before computing KL divergence.

> **Answer:** Truncating the tail leaves the kept probabilities summing to less than $1$, and KL divergence is defined over valid probability distributions whose entries sum to $1$. Dividing each kept probability by the kept sum restores a valid distribution. The result is still an approximation of full-vocabulary KL, because the discarded tail can carry calibration signal.

**Q3.** Define the GPU bubble in synchronous on-policy RL, and explain which pool idles when and why overall cluster utilization drops.

> **Answer:** The GPU bubble is idle hardware time caused by a strict sequential barrier. Training GPUs wait for inference to finish an entire global batch of rollouts, and inference GPUs then wait while training updates weights and broadcasts them back. Because rollout generation is usually much slower than the update pass, the training pool idles for most of each cycle, and overall cluster utilization across both pools drops sharply.

**Q4.** Compare time-sharing colocation and asynchronous ring buffers in terms of target hardware scale, utilization, latency, and policy freshness.

> **Answer:** Time-sharing colocation runs inference (e.g., vLLM) and training (e.g., DeepSpeed) on the same GPUs, targeting resource-constrained teams; it eliminates separate idle pools and keeps rollouts strictly on-policy, at the cost of step latency and phase-switching overhead. Asynchronous ring buffers target large clusters by decoupling inference and training pools via NCCL/Redis queues; both pools run continuously at high throughput, at the cost of slight off-policy staleness that PPO and GRPO manage via probability-ratio clipping.

**Q5.** How does micro-batch pipeline overlap improve cluster utilization beyond naive synchronous execution, and what systems trade-off does it introduce?

> **Answer:** Micro-batch pipeline overlap streams intermediate tensors (logits and hidden states) across GPUs over high-bandwidth interconnects like NVLink before entire sequences finish, overlapping the backward pass of micro-batch $A$ with the forward rollout generation of micro-batch $B$. While this can push GPU utilization above 80%, it requires tight low-level synchronization, memory scheduling, and high-bandwidth interconnect topology.

---

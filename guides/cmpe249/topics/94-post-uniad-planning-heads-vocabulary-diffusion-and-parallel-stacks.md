# Post-UniAD Planning: Parallel Stacks, Vocabulary Scoring, and Diffusion

> **Final exam weight:** Module 6, End-to-End Autonomous Driving and vision-language-action (VLA) Models: **20% of the exam** (post-midterm), the instructor's figure. Topic: Post-UniAD planning paradigms, about **6.7% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

## Overview

Unified Autonomous Driving (UniAD) (Part 89) showed that a modular but differentiable stack can be trained from the planning loss, but it runs at only 1.8 frames per second (FPS). Lecture 25 gives one line for what came next: planning heads evolved along `Regression -> vocabulary -> diffusion -> RL`, and several systems attack UniAD's cost and its single-answer planner. The course deck names the methods without developing them, so this topic combines the deck's lines with the abstracts and introductions of the original papers, and it marks which is which. The four ideas are parallel task heads (PARA-Drive), the problem of multimodality and regression averaging, trajectory vocabulary scoring (VADv2 and Hydra Multi-target Distillation Policy (Hydra-MDP)), and diffusion planning (DiffusionDrive). It follows Part 89 and sits before the VLA topics in Parts 14 to 16.

## Key Concepts

### What the deck says (Lecture 25)

- Planning heads progress **Regression, then vocabulary, then diffusion, then reinforcement learning (RL)**.
- The Hydra-MDP, DriveZero, and OPTED methods bring back the privileged teacher to student idea from Learning by Cheating in 2025 to 2026.
- UniAD runs at 1.8 FPS on an A100, which motivated Vectorized Autonomous Driving (VAD), SparseDrive, and PARA-Drive.
- Evaluation concerns include ego-status shortcuts, evaluation protocols, and the NAVSIM and Bench2Drive benchmarks.
- A VLA stack outputs the plan from an action head that is either tokens or a flow or diffusion expert.

### From the original papers (not on the slides)

- **Parallel task heads: PARA-Drive** (Weng et al., NVIDIA, CVPR 2024).
  - It studies the design space of end-to-end modular stacks along three axes: module necessity, placement, and information flow.
  - Findings: state-of-the-art performance is possible with sequential, hybrid, or fully parallel designs. Planning can reach state-of-the-art using only bird's-eye view (BEV) features as input (with proper auxiliary tasks and high-level commands). Modules that are redundant when placed sequentially can be complementary when placed in parallel.
  - PARA-Drive is a fully parallel architecture: perception, prediction, and mapping heads co-train the BEV features, and planning reads those features without waiting for upstream outputs. Reported benefits: nearly $3\times$ faster runtime, and up to a 28.8 percent reduction in L2 error and a 43.3 percent reduction in collision rate on nuScenes.
- **Multimodality and regression averaging.** Several actions can all be reasonable in the same scene, such as keeping the lane or overtaking, or yielding or overtaking. A deterministic regressor trained with an L2 or L1 loss predicts a single trajectory. When the feasible solutions form a non-convex set, the regressor can output an intermediate action that matches none of the real modes (VADv2 paper). For example, if half of the demonstrations pass an obstacle on its left and half on its right, a regressor can learn the average and drive straight at the obstacle.
- **Trajectory vocabulary scoring: VADv2** (Jiang et al.; the lecture 26 deck labels it the original 2024 formulation).
  - Model the policy as a distribution $p(a \mid o)$ over actions given observations.
  - Discretize the continuous planning action space into a large planning vocabulary of candidate trajectories, tokenize it into planning tokens, and let those tokens interact with scene tokens to output a probability for each candidate.
  - Supervise the distribution from mass driving demonstrations, then sample one high-scoring action. Each action token is a complete trajectory, so motion is physically feasible and planning is one-shot.
  - Advantages the paper lists: modeling a score for each action is simpler than regressing the one optimal action, it outputs multi-mode plans, and it is easy to combine with rule-based or optimization-based planning because extra candidates can be added to the vocabulary.
- **Multi-target distillation over a vocabulary: Hydra-MDP** (Li et al., NVIDIA, 1st place in the NAVSIM challenge at CVPR 2024).
  - A teacher-student model with multiple teachers, human and rule-based. The student has a multi-head decoder that learns diverse trajectory candidates tailored to different evaluation metrics.
  - With knowledge from the rule-based teachers, the student learns how the environment influences planning end to end, instead of relying on non-differentiable post-processing.
- **Diffusion planning: DiffusionDrive** (Liao et al., CVPR 2025).
  - A diffusion policy models multi-mode action distributions, but vanilla diffusion needs many denoising steps, which is too slow for driving.
  - DiffusionDrive uses a truncated diffusion policy: it starts from anchored Gaussians around prior multi-mode trajectory anchors and truncates the schedule, so denoising begins from the anchors instead of pure noise. A cascade diffusion decoder interacts with scene context.
  - Reported: a $10\times$ reduction in denoising steps versus vanilla diffusion, good diversity and quality in 2 steps, $88.1$ PDMS on NAVSIM with a ResNet-34 backbone, at $45$ FPS on an RTX 4090.

### Comparing the three planning heads

| Head | What the network outputs | Handles several valid actions? | Typical cost |
| :--- | :--- | :--- | :--- |
| Regression | One trajectory | No: can average modes | Cheapest |
| Vocabulary scoring | A score for each of many fixed trajectories | Yes: ranks candidates | One forward pass, large vocabulary |
| Diffusion | Samples refined from noise or anchors | Yes: samples modes | Several denoising steps, reduced by truncation |

### ELI5

Imagine a car that must pass a parked truck, and human drivers go either left or right, half and half. A car trained to copy "the average driver" learns to go straight into the truck. Vocabulary scoring hands the car a long menu of ready-made paths and asks it to score each one, so it can pick "left" or "right". Diffusion starts from a rough sketch of a few typical paths and cleans one up in a couple of steps. PARA-Drive is about speed: let the helpers (map reader, object tracker) all work at the same time instead of passing notes down a line.

## Worked Examples

**Regression averaging.** Suppose demonstrations pass an obstacle at lateral offsets of $-2\text{ m}$ (left) and $+2\text{ m}$ (right) with equal frequency. An $L_2$ regressor converges to the mean:

$$
\hat y = \tfrac12(-2) + \tfrac12(+2) = 0\text{ m}
$$

which is straight into the obstacle. A vocabulary scorer instead assigns high probability to the $-2\text{ m}$ and $+2\text{ m}$ candidates and low probability to $0\text{ m}$, then samples one of the two good options.

**Vocabulary size and scoring cost.** A vocabulary of $V = 4096$ candidate trajectories needs $V$ scores per frame. The scorer is one forward pass, but the output layer and any per-candidate interaction grow linearly with $V$. Doubling the vocabulary to $8192$ doubles the number of scores, so the vocabulary size is a coverage-versus-cost tradeoff. The $4096$ is an illustrative number for this example, not a figure from the papers.

**Diffusion step reduction.** If a vanilla diffusion policy used $20$ denoising steps, a $10\times$ reduction gives $2$ steps, which matches DiffusionDrive's reported 2-step setting. The $20$ is an assumed baseline for the arithmetic, since the paper states the ratio and the 2-step result.

**Frame time from FPS.**

$$
\frac{1000}{45} \approx 22.2\text{ ms (DiffusionDrive on an RTX 4090)}, \qquad \frac{1000}{1.8} \approx 555.6\text{ ms (UniAD on an A100)}
$$

The graphics processing units (GPUs) differ, so this comparison shows the order of magnitude and is not a controlled speed test. The two FPS figures come from different papers and hardware.

**PARA-Drive speedup.** A nearly $3\times$ speedup from a baseline of $1.8$ FPS would give about $5.4$ FPS if the baseline were UniAD. This is an illustration of what "$3\times$" means, since the paper compares against its own sequential baselines and not against UniAD's 1.8 FPS.

## Practice Questions

**Q1.** Explain regression averaging and why it is dangerous in a driving planner.

> **Answer:** When several different actions are valid in the same scene, an $L_2$ or $L_1$ regressor learns an average. If the valid solutions form a non-convex set, such as passing an obstacle on the left or the right, the average can be an action that matches no real mode, such as driving straight into the obstacle. VADv2 describes this as producing an intermediate action with potential safety risks.

**Q2.** Describe the core idea of trajectory vocabulary scoring, using VADv2 as the example.

> **Answer:** VADv2 models $p(a \mid o)$, a distribution over candidate actions given the scene. It discretizes the continuous action space into a large vocabulary of complete trajectories, tokenizes it, lets the planning tokens interact with scene tokens to produce a probability per candidate, and samples a high-scoring one. This handles multiple valid options, gives multi-mode output, and combines easily with rule-based planning.

**Q3.** How does PARA-Drive speed up end-to-end driving relative to UniAD-style stacks?

> **Answer:** UniAD-style stacks run perception, prediction, and planning in a sequence with heavy dependencies, which limits speed (UniAD runs at 1.8 FPS). PARA-Drive runs the heads in parallel, co-training BEV features through perception, prediction, and mapping heads, and planning reads those BEV features directly. The paper reports nearly $3\times$ faster runtime without losing interpretability, and shows that modules redundant in sequence can be complementary in parallel.

**Q4.** Why does DiffusionDrive truncate the diffusion schedule, and what does it gain?

> **Answer:** Vanilla diffusion policies need many denoising steps, which is too slow for driving. DiffusionDrive starts from Gaussians anchored around prior multi-mode trajectory anchors and truncates the schedule, so denoising begins near plausible trajectories instead of pure noise. This gives a $10\times$ reduction in denoising steps with good diversity and quality in 2 steps, $88.1$ PDMS on NAVSIM, and $45$ FPS on an RTX 4090.

**Q5.** Place regression, vocabulary scoring, and diffusion on the course's planning-head progression and say what limitation each step addresses.

> **Answer:** The deck's progression is Regression, then vocabulary, then diffusion, then RL. Vocabulary scoring addresses the single-answer averaging problem of regression by scoring many candidates. Diffusion addresses the fixed, finite vocabulary and generates diverse samples, at the cost of denoising steps that truncation reduces. The deck names RL as the next step but gives no detail.

# Planning Action Distributions: Regression Averaging, Vocabulary Scoring, and Diffusion Training

> **Final exam weight:** Module 6, End-to-End Autonomous Driving and vision-language-action (VLA) Models: **20% of the exam** (post-midterm), the instructor's figure. Topic: Post-UniAD planning paradigms, about **6.7% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

## Overview

Lecture 26 opens its research-methods section with a slide called "After Unified Autonomous Driving (UniAD): three design decisions". The three axes are scene representation (which evidence reaches the planner), action distribution (how valid alternatives are represented), and training and validation (where labels and outcome feedback come from). This topic covers the second axis, plus the Parallelized Modular Autonomous Driving (PARA-Drive) slide that sits next to it. The deck's own caution applies to all of it: an end-to-end label alone does not identify the model's representation, decoder, or training method.

Part 94 already covers the papers behind these slides (PARA-Drive, VADv2, Hydra Multi-target Distillation Policy (Hydra-MDP), DiffusionDrive) and their reported numbers. This note stays on the slides and adds the arithmetic the slides only hint at: why a squared-error regressor lands on the mean of two valid maneuvers, how a softmax over candidate scores and a hard collision filter pick a trajectory, how a diffusion training pair is built from the forward noising equation, and what a truncated schedule saves. Every figure in the worked examples is either computed here or marked illustrative. Any figure from the DiffusionDrive paper itself is attributed to Part 94, not to the deck.

## Key Concepts

### What the deck says (Lecture 26, slides 27 to 36)

- **Three design decisions** (slide 27). Scene representation, action distribution (regression, vocabulary scoring, diffusion or flow), and training and validation (imitation, privileged scoring, simulation, reinforcement learning (RL)).
- **PARA-Drive** (slide 31, Weng et al., CVPR 2024).
  - The architectural test varies which modules exist, what they pass, and whether planning waits for their outputs.
  - The parallel alternative: map, motion, occupancy, and planning heads share bird's-eye view (BEV) features, and auxiliary task losses shape those features.
  - The deck's takeaway: a module can improve training even when its decoded output is absent from the planning path.
- **Multiple valid maneuvers and regression averaging** (slide 32).
  - Teaching example: two valid lateral targets, $-2$ m and $+2$ m, appear equally often under the available context.
  - Squared-error regression prefers their mean, $0$ m, and the mean can fall inside an obstacle.
  - Commands remove some ambiguity but not all. A distribution needs mode coverage and good selection.
  - Predicting more hypotheses helps only if the model covers and ranks the relevant alternatives.
- **VADv2 and Hydra-MDP** (slide 33).
  - A trajectory vocabulary turns continuous planning into candidate evaluation: $\tau^* = \text{Select}(\{\tau_i\}, \{\text{score}_\theta(\tau_i, \text{observations})\})$.
  - VADv2: construct representative full trajectories, condition candidate scores on scene tokens, learn from demonstrations and scene constraints.
  - Hydra-MDP: evaluate candidates with privileged scene information, train metric-specific score heads from those labels, and rank candidates from sensor features at deployment.
  - The deck's one-line summary: the candidate set controls what can be chosen, and the scorer controls which candidate wins.
- **Diffusion planning training target** (slide 35).
  - Forward noising: $z_k = \sqrt{\bar\alpha_k}\, x + \sqrt{1 - \bar\alpha_k}\, \varepsilon$.
  - Training pair: flatten a future trajectory into a vector $x$, sample Gaussian noise $\varepsilon$ and a noise level $k$, build the noisy trajectory $z_k$.
  - Learned denoising: condition on scene and navigation features $c$, predict $\varepsilon$, $x$, or another equivalent parameterization, and use the target that matches that parameterization.
  - Caution: noise levels index generation, while waypoint timestamps index future driving. They are different axes.
- **DiffusionDrive** (slide 36, Liao et al., CVPR 2025).
  - Summary line: structured prior, short denoising schedule, candidate selection.
  - Why change vanilla diffusion: many denoising evaluations add latency, different samples can collapse to similar maneuvers, and pure fixed anchors limit continuous adaptation.
  - How sampling changes: use multimodal anchors as structured priors, train a truncated diffusion schedule, and refine candidate geometry with scene-conditioned decoding.
  - Caution: the sampling distribution must match training. Arbitrarily deleting denoising steps is a different experiment.

### Regression averaging, derived

For modes at $-2$ m with probability $p$ and $+2$ m with probability $1-p$, the expected squared error of a single prediction $y$ is:

$$
J(y) = p\,(y + 2)^2 + (1 - p)\,(y - 2)^2
$$

The derivative and its zero are:

$$
J'(y) = 2p\,(y + 2) + 2(1 - p)\,(y - 2) = 2y + 8p - 4 = 0 \quad\Rightarrow\quad y^* = 2 - 4p
$$

Since $J''(y) = 2 > 0$, this is the minimum. It equals the mean $-2p + 2(1-p)$ of the target distribution. The deck's case is $p = 0.5$, which gives $y^* = 0$. The minimum value of $J$ is the variance of the targets:

$$
J(y^*) = 16\,p\,(1 - p)
$$

- The value is $4$ at $p = 0.5$ and $3.36$ at $p = 0.3$.
- The loss is lowest at the mean, even though the mean may be the one place the car cannot go. A low training loss does not mean a feasible plan.

Background, not on the slides: a mean absolute error ($L_1 $) loss has a median as its minimizer instead. At $p = 0.5$ every $y$ between $-2$ and $+2$ ties, and at $p = 0.3$ the median is $+2$. $L_1$ can avoid the average in a skewed case, but it does not give a distribution over modes, which is the deck's point.

### Vocabulary selection

- A vocabulary is a fixed list of $N$ full trajectories $\{\tau_i\}$. A scorer assigns each a real number $s_i = \text{score}_\theta(\tau_i, \text{observations})$.
- A softmax turns scores into a distribution, and a selector picks from it:

$$
P(\tau_i) = \frac{e^{s_i}}{\sum_{j} e^{s_j}}
$$

- Two failure sources are separate. If no candidate passes the obstacle safely, no scorer can fix it (coverage). If a safe candidate exists but scores below an unsafe one, the selector picks the unsafe one (scoring).
- Hard rule-based filtering is background, not on the slides. Part 94 notes that VADv2 lists easy combination with rule-based planning as an advantage. Removing a failing candidate and renormalizing the softmax over the rest is one way to do it.
- Hydra-MDP's metric-specific heads (deck) can be read as several such $s_i$ values per candidate, one per evaluation metric. How the heads are combined into one ranking is not on the slide, so this note does not assume a combination rule.

### Forward noising and recovery

With $a = \sqrt{\bar\alpha_k}$ and $b = \sqrt{1 - \bar\alpha_k}$, so that $a^2 + b^2 = 1$:

$$
z_k = a\,x + b\,\varepsilon
$$

Given $z_k$ and the true $\varepsilon$, $x$ is recovered exactly. Given $z_k$ and $x$, $\varepsilon$ is recovered:

$$
x = \frac{z_k - b\,\varepsilon}{a}, \qquad \varepsilon = \frac{z_k - a\,x}{b}
$$

- The deck's phrase "predict $\varepsilon$, $x$, or another equivalent parameterization" means these are the same information. A network that predicts $\hat\varepsilon$ gives $\hat x = (z_k - b\,\hat\varepsilon)/a$.
- An error $\delta$ in $\hat\varepsilon$ becomes an error of $(b/a)\,\delta$ in $\hat x$. This ratio grows as $\bar\alpha_k$ falls, so recovering $x$ from heavily noised input is harder. This is background, not on the slides.
- At inference the true $\varepsilon$ is not known. It is predicted by the network, conditioned on $c$.
- Two indices appear in a trajectory model and must not be mixed up. The noise index $k$ says how corrupted $z_k$ is. The waypoint index $t$ says which future time a coordinate belongs to. A flattened trajectory $x \in \mathbb{R}^{2T}$ holds $T$ waypoints, and every one of them is noised at the same level $k$ in a training pair.

### Truncated schedule

- A vanilla schedule starts denoising from pure noise at the highest level $K$. A truncated schedule starts from a lower level $K'$, using an anchor-based prior as the starting point instead of pure noise.
- If one network evaluation is used per noise level, the number of denoising evaluations scales with the starting level, so the ratio is $K / K'$.
- The deck says the truncated schedule is trained. Training and sampling must use the same distribution over starting levels and starting points. Cutting steps from a model trained on the full schedule is a different experiment.
- The deck gives no step counts or speeds. For the paper's reported figures (a $10\times$ reduction, 2 steps, 88.1 PDMS, 45 frames per second (FPS)), see Part 94.

### ELI5

A regression planner is like asking two friends to pick left or right around a rock and then walking the average, which is straight into the rock. A vocabulary planner prints a menu of paths, scores each one, and walks the best one that is not blocked. A diffusion planner scribbles noise over a real path, learns to clean it up, and a shortcut starts the cleaning from a rough sketch so it needs fewer passes.

## Worked Examples

**Regression averaging with unequal modes.** Modes at $-2$ m (probability $p$) and $+2$ m (probability $1-p$). The minimizer is $y^* = 2 - 4p$.

- $p = 0.5$: $y^* = 2 - 2 = 0$ m. This matches the deck: $\tfrac12(0+2)^2 + \tfrac12(0-2)^2 = 2 + 2 = 4$.
- $p = 0.3$: $y^* = 2 - 1.2 = 0.8$ m. Direct check of the mean: $-2(0.3) + 2(0.7) = -0.6 + 1.4 = 0.8$.
- $p = 0.7$: $y^* = 2 - 2.8 = -0.8$ m, the mirror image.

Loss at the mean versus at a mode, for $p = 0.5$:

$$
J(0) = 0.5(2)^2 + 0.5(-2)^2 = 2 + 2 = 4, \qquad J(-2) = 0.5(0)^2 + 0.5(-4)^2 = 8, \qquad J(+2) = 0.5(4)^2 + 0.5(0)^2 = 8
$$

So the mean has half the squared-error loss of either mode, and it is the point the deck warns about. For $p = 0.3$:

$$
J(0.8) = 0.3(2.8)^2 + 0.7(-1.2)^2 = 0.3(7.84) + 0.7(1.44) = 2.352 + 1.008 = 3.36
$$

$$
J(+2) = 0.3(4)^2 + 0.7(0)^2 = 4.8, \qquad J(-2) = 0.3(0)^2 + 0.7(-4)^2 = 11.2
$$

The formula $16\,p\,(1-p) = 16(0.3)(0.7) = 3.36$ agrees. Illustrative obstacle (an assumption for the arithmetic, not from the deck): if an obstacle blocks lateral offsets between $-1$ m and $+1$ m, then $0$ m and $0.8$ m are both inside it, and both predictions are infeasible. Only $-2$ m and $+2$ m are free.

**Vocabulary scoring with a collision filter.** A toy vocabulary of five trajectories with made-up scores (illustrative, not from any paper). The first candidate goes straight through the obstacle.

| Candidate | Description | Score $s_i$ | $e^{s_i}$ | $P$ (softmax) |
| :--- | :--- | ---: | ---: | ---: |
| $\tau_1$ | straight ahead (collides) | 2.0 | 7.3891 | 0.4631 |
| $\tau_2$ | pass left, $-2$ m | 1.5 | 4.4817 | 0.2809 |
| $\tau_3$ | pass right, $+2$ m | 1.0 | 2.7183 | 0.1704 |
| $\tau_4$ | brake to a stop | 0.0 | 1.0000 | 0.0627 |
| $\tau_5$ | sharp swerve | $-1.0$ | 0.3679 | 0.0231 |

The sum of exponentials is $7.3891 + 4.4817 + 2.7183 + 1.0000 + 0.3679 = 15.9569$. Each probability is $e^{s_i}$ divided by $15.9569$. For example $7.3891 / 15.9569 = 0.4631$. The probabilities add to $1.0000$ up to rounding.

- Argmax picks $\tau_1$, the colliding candidate, with probability $0.4631$. The set is fine (safe candidates exist), but the scorer ranks an unsafe one first. This is the deck's "scorer controls which candidate wins".
- Apply a hard filter that removes $\tau_1$ and renormalize over the remaining four. The new sum is $15.9569 - 7.3891 = 8.5679$.
- New probabilities: $\tau_2$: $4.4817 / 8.5679 = 0.5231$. $\tau_3$: $2.7183 / 8.5679 = 0.3173$. $\tau_4$: $1.0 / 8.5679 = 0.1167$. $\tau_5$: $0.3679 / 8.5679 = 0.0429$. These add to $1.0000$.
- Argmax now picks $\tau_2$ (pass left). The ratio between $\tau_2$ and $\tau_3$ is unchanged, $4.4817 / 2.7183 = 1.649 = e^{0.5}$, because the filter only removes mass and renormalizes.
- If the vocabulary had no candidate that passes the obstacle (coverage failure), the filter would leave only unsafe options or none. No scorer or filter can fix a missing candidate.

**Forward noising numbers.** Take $x = 2.0$ and $\varepsilon = 1.0$ (one coordinate of a flattened trajectory, in meters, as a toy value).

| $\bar\alpha_k$ | $a = \sqrt{\bar\alpha_k}$ | $b = \sqrt{1 - \bar\alpha_k}$ | $z_k = a(2.0) + b(1.0)$ |
| :--- | ---: | ---: | ---: |
| 0.81 | 0.9 | $\sqrt{0.19} = 0.43589$ | $1.8 + 0.43589 = 2.23589$ |
| 0.25 | 0.5 | $\sqrt{0.75} = 0.86603$ | $1.0 + 0.86603 = 1.86603$ |
| 0.01 | 0.1 | $\sqrt{0.99} = 0.99499$ | $0.2 + 0.99499 = 1.19499$ |

As $\bar\alpha_k$ falls, the signal weight $a$ falls and the noise weight $b$ rises. The weights satisfy $a^2 + b^2 = 0.81 + 0.19 = 1$, $0.25 + 0.75 = 1$, $0.01 + 0.99 = 1$.

Recovering $x$ at $\bar\alpha_k = 0.81$ from $z_k = 2.23589$ and the true $\varepsilon = 1.0$:

$$
x = \frac{2.23589 - 0.43589(1.0)}{0.9} = \frac{1.8}{0.9} = 2.0
$$

The same recovery works at the other levels: $(1.86603 - 0.86603)/0.5 = 2.0$ and $(1.19499 - 0.99499)/0.1 = 2.0$.

Equivalent epsilon parameterization. Suppose the network sees $z_k = 2.23589$ at $\bar\alpha_k = 0.81$ and outputs $\hat\varepsilon$. Then $\hat x = (2.23589 - 0.43589\,\hat\varepsilon)/0.9$.

- If $\hat\varepsilon = 1.0$, then $\hat x = 2.0$.
- If $\hat\varepsilon = 0.9$ (an error of $0.1$), then $\hat x = (2.23589 - 0.39230)/0.9 = 2.0484$, an error of $0.0484 = 0.1 \times 0.43589 / 0.9$.
- The same $0.1$ error in $\hat\varepsilon$ costs $0.1 \times 0.86603 / 0.5 = 0.1732$ in $\hat x$ at $\bar\alpha_k = 0.25$, and $0.1 \times 0.99499 / 0.1 = 0.995$ at $\bar\alpha_k = 0.01$.

The same arithmetic applies per coordinate. A three-coordinate vector $x = (0.5, 1.0, 1.5)$ with $\varepsilon = (1, -1, 0)$ at $\bar\alpha_k = 0.81$ becomes $z_k = (0.9(0.5) + 0.43589,\ 0.9(1.0) - 0.43589,\ 0.9(1.5)) = (0.88589,\ 0.46411,\ 1.35)$. All three entries share the same $k$. The entry position is the waypoint (or coordinate) index, not the noise index.

**Truncated schedule count (illustrative values).** Suppose a vanilla schedule has $K = 1000$ noise levels and a truncated schedule starts at level $K' = 50$. These are illustrative numbers chosen for the arithmetic, not values from the deck or the DiffusionDrive paper. If each level costs one network evaluation:

$$
\frac{K}{K'} = \frac{1000}{50} = 20 \quad\text{times fewer steps}
$$

That is $50$ evaluations instead of $1000$. Note that "$950$ fewer" and "$20$ times fewer" are different statements. The deck states no step counts. The paper's reported ratio is in Part 94. In practice, vanilla samplers often use fewer than one step per training level, so the real ratio depends on the sampler. The deck's caution still holds: if the model was trained on the full schedule, starting at level 50 means the sampler sees inputs unlike anything it was trained to denoise from that start, so the result is a new experiment and needs its own training run.

## Practice Questions

**Q1.** In the deck's example, two valid lateral targets $-2$ m and $+2$ m appear equally often. Show why squared-error regression predicts $0$ m, and say why the low loss at that prediction does not make it a good plan.

> **Answer:** Minimize $J(y) = \tfrac12(y+2)^2 + \tfrac12(y-2)^2$. The derivative is $(y+2) + (y-2) = 2y$, which is zero at $y = 0$, the mean of the targets. The mean has a lower loss than either target, but the loss only measures distance to demonstrations. The mean can lie inside an obstacle, which is the deck's warning.

**Q2.** Modes sit at $-2$ m with probability $0.3$ and $+2$ m with probability $0.7$. How does the squared-error prediction change compared with the equal case, and does it become a feasible maneuver?

> **Answer:** The minimizer is the mean, $2 - 4p$, so it shifts toward the more probable $+2$ m mode (to $0.8$ m in the note). It still lies between the two modes, so it is not one of the valid maneuvers and can still fall inside an obstacle. Its loss is still lower than at either mode.

**Q3.** A vocabulary planner scores candidates and a softmax turns the scores into probabilities. What does a hard collision filter with renormalization do, and can it fix a coverage failure?

> **Answer:** The filter removes the failing candidate and renormalizes the softmax over the rest, so the remaining ratios are unchanged and the former runner-up becomes the argmax. It cannot fix a coverage failure, because if no safe candidate is in the set there is nothing safe to select.

**Q4.** Write the forward noising equation, say what happens to its two weights as $\bar\alpha_k$ falls, and explain why predicting $\varepsilon$ is equivalent to predicting $x$.

> **Answer:** $z_k = \sqrt{\bar\alpha_k}\,x + \sqrt{1-\bar\alpha_k}\,\varepsilon$. As $\bar\alpha_k$ falls the signal weight falls and the noise weight rises, and their squares sum to 1. Given $z_k$ and the weights, $x = (z_k - b\,\varepsilon)/a$ and $\varepsilon = (z_k - a\,x)/b$, so each can be solved from the other and a network that predicts one gives the other.

**Q5.** State the two cautions the deck gives for diffusion planning, and say what a truncated schedule from level 50 of an illustrative 1000-level schedule saves.

> **Answer:** First, noise levels $k$ index generation while waypoint timestamps index future driving, so they are different axes. Second, the sampling distribution must match training, so arbitrarily deleting denoising steps is a different experiment. Starting at level 50 instead of 1000 needs $1000/50 = 20$ times fewer evaluations if one evaluation is used per level. The 1000 and 50 are illustrative, not deck or paper figures.

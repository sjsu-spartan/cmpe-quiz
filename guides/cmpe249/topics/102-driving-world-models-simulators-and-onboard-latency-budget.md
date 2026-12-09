# Driving World Models, Simulators, and the Onboard Latency Budget

> **Final exam weight:** Module 6, End-to-End Autonomous Driving and VLA Models: **20% of the exam** (post-midterm), the instructor's figure. Topic: Multimodal LLM and VLA driving, about **6.7% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M6 | phase=post | topic="Multimodal LLM and VLA driving" | weight=20.0% -->

## Overview

Part 101 covered how VLA driving models decode actions. This topic covers what surrounds the policy: the time it may take to run on the car, and the generative models used to train and test it. Part 86 listed the industry shift and Part 87 compared the stack paradigms. The Lecture 26 deck adds a latency formula and shows the different roles that "world model" plays. Its latency slide splits the cost into four terms, and its XPENG, Waymo, and Tesla slides show three different uses of a generative model next to a driving policy.

The central point of the deck is that a simulator, a predictive representation, and a deployed policy do different jobs, and that data coverage, action learning, and deployment engineering improve the same driving loop. Dated claims (2026 reports, blogs, and updates) are attributed to the deck. The slides give no latency numbers, so every millisecond figure below is an illustrative input chosen for the arithmetic.

## Key Concepts

- **Latency budget (deck p25, NVIDIA Alpamayo 2 Edge workflow).** The deck's formula has four terms.

$$
t_{\text{total}} = t_{\text{sensor}} + t_{\text{reason}} + t_{\text{action}} + t_{\text{runtime}}
$$

  - Sensor encoding, context and reasoning, action sampling, and runtime overhead.
  - For a diffusion action expert with $K$ steps of $t_{\text{step}}$ each, the action term is $t_{\text{action}} = K \cdot t_{\text{step}}$.
  - Frame rate follows from the total: $f = 1000 / t_{\text{total}}$ with $t$ in milliseconds.
- **Reduce computation where it helps (deck p25).**
  - Distill useful scene reasoning from a larger teacher.
  - Use adaptive reasoning for cases that need more deliberation.
  - Optimize visual inputs, kernels, precision, and decoding.
- **Preserve measurable behavior (deck p25).**
  - Post-train with action-dependent simulation feedback.
  - Measure complete pixel-to-trajectory latency on target hardware.
  - Track planning quality as reasoning and sampling budgets change.
- **Closing line of p25.** Reducing diffusion steps addresses only one part of the deployment cost. This links to Part 94, where DiffusionDrive shortens the denoising schedule, and to the deck's p16 warning that deleting steps arbitrarily is a different experiment.
- **XPENG X-World (March 2026 technical report; deck p28).** A controllable multi-camera video simulator.
  - Camera history and proposed actions condition future multi-view video.
  - Agents, road structure, camera geometry, and appearance can guide generation.
  - The policy supplies future ego actions. The deck says X-World supports VLA development and evaluation.
- **XPENG X-Mind (June 2026 technical overview; deck p29).** Predict compact futures before planning.
  - Reason: pixels contain texture that may be irrelevant to the next maneuver, and a compact future sketch can emphasize traffic evolution.
  - Idea: embed a predictive world model within the driving model, use recurrent block diffusion to refine a compact sketch, and condition planning on the anticipated physical future.
  - The deck's contrast: X-World generates simulator observations, while X-Mind supplies predictive representations to a planner.
- **Waymo World Model (February 2026 disclosure; deck p30).** Action-controlled, multi-sensor simulation adapted from Genie 3.
  - Control actions, scene layouts, and language-based variations. Generate aligned camera and lidar observations.
  - Lessons on the slide: a simulator must match the policy's sensor interface, controlled variants help repeat and extend difficult scenarios, and policy validation still needs reliable consequence measurements.
  - The deck: a generative simulator and the deployed driving policy have different jobs.
- **Tesla public principles (deck p31).** The slide focuses on the data and optimization loop and does not infer a V15 block diagram.
  - Loop: collect informative cases, build supervision, train, evaluate, target the next failures.
  - Data and evaluation: mine fleet clips that expose failure modes, combine observations across time for richer supervision, use regression suites, simulation, and hardware-aware testing.
  - Policy improvement: Tesla publicly reports an upgraded RL training stage. Its update also discusses encoder and inference improvements.
  - Exact V15 losses and the full action decoder remain unspecified. This topic says nothing about Tesla internals beyond these slide statements.
- **V15 Reality View (deck p32).** A short case in generative visualization. A conditional generator can synthesize a coherent virtual camera view. The deck asks students to compare temporal consistency, geometry, and display latency with driving behavior after learning the principles.
- **Closing statement (deck p31).** Data coverage, action learning, and deployment engineering improve the same driving loop.
- **Regression suites (background, not on the slides).** A fixed set of replayed clips with a pass criterion. Pass rate is $k / n$ for $k$ passes of $n$ clips, and its sampling uncertainty shrinks only as $n$ grows.

### Common Pitfalls

- **Equating a simulator with a world model inside the planner.** The deck's X-World (observations for development and evaluation) and X-Mind (predictive representations read by a planner) are different roles.
- **Treating the diffusion step count as the whole latency story.** Sensor encoding, reasoning, and runtime overhead sit outside it.
- **Measuring only the model.** The deck says to measure complete pixel-to-trajectory latency on target hardware.
- **Trusting a simulator that does not match the sensor interface.** The Waymo slide says the simulator must match the policy's sensor interface, and validation still needs reliable consequence measurements.
- **Reading V15 loss or decoder details into the Tesla slide.** The deck says they remain unspecified.
- **Claiming a gain from two more passed clips out of 50.** The sample is small (see Example 2).

### ELI5

A car has only a fraction of a second to decide, and every step of thinking uses part of that time. To get faster you look at all the steps, not just the one that sounds slow. Practice videos made by a computer can help the car train and get tested, but a practice video is not the same as the car's own brain. A second computer trick, where the car imagines the next few seconds, is another job again.

## Worked Examples

### Example 1: Latency budget (illustrative numbers, not from the deck)

Inputs: sensor encoding 18 ms, context and reasoning 35 ms, action sampling 4 diffusion steps at 3 ms per step, runtime overhead 5 ms.

Baseline total:

- Action sampling: $4 \times 3 = 12$ ms.
- Total: $18 + 35 + 12 + 5 = 70$ ms.
- Frame rate: $1000 / 70 \approx 14.3$ frames per second.
- Reasoning share: $35 / 70 = 50.0\%$. Action sampling share: $12 / 70 \approx 17.1\%$.

Option A: cut diffusion steps from 4 to 2.

- New action term: $2 \times 3 = 6$ ms, saving $12 - 6 = 6$ ms.
- New total: $70 - 6 = 64$ ms, about $1000 / 64 \approx 15.6$ FPS.
- Saving as a fraction of the baseline: $6 / 70 \approx 8.6\%$.

Option B: halve the reasoning time.

- New reasoning term: $35 / 2 = 17.5$ ms, saving $17.5$ ms.
- New total: $70 - 17.5 = 52.5$ ms, about $1000 / 52.5 \approx 19.0$ FPS.
- Saving: $17.5 / 70 = 25.0\%$.

Comparison: Option B saves $17.5 / 6 \approx 2.9$ times as much as Option A. This is the deck's closing line on p25 in numbers: reducing diffusion steps addresses only one part of the cost.

Check against a 100 ms budget (10 Hz):

- Baseline 70 ms is under 100 ms with $100 - 70 = 30$ ms of margin. No item must change.
- Stress case (illustrative): adaptive reasoning for a hard scene grows the reasoning term to 80 ms. The total becomes $18 + 80 + 12 + 5 = 115$ ms, which is $15$ ms over budget.
- Option A alone saves 6 ms, leaving $115 - 6 = 109$ ms, still over.
- Reasoning must drop by at least 15 ms, for example from 80 ms to 65 ms or lower. Halving it to 40 ms gives $18 + 40 + 12 + 5 = 75$ ms, which fits.
- Other items that could be cut: sensor encoding through optimized visual inputs, runtime overhead through kernels and precision, per the p25 list.

Limit: these terms were assumed. Real values come only from measuring on the target hardware.

### Example 2: A regression-suite change

A policy passes 47 of 50 replayed failure clips before a change and 49 of 50 after.

- Before: $47 / 50 = 0.94$, which is $94\%$.
- After: $49 / 50 = 0.98$, which is $98\%$.
- Difference: $98 - 94 = 4$ percentage points, which is 2 more clips.

Is that a reliable gain? With only 50 clips, two clips decide the result. Background, not on the slides: a Wilson or binomial confidence interval on each pass rate would be wide at $n = 50$, wide enough that the before and after intervals overlap. A p-value is not computed here. The practical reading is that this result is a hint to investigate, not evidence of improvement. More clips, a repeated run with different seeds, and a check that the clips did not leak into training would strengthen the claim.

### Example 3: Roles of generative models around a driving policy

Built from the deck's X-World, X-Mind, and Waymo slides.

| Role | What it produces | Used for | Deck example |
| :--- | :--- | :--- | :--- |
| Simulator | Future multi-view or multi-sensor observations given actions | Development, evaluation, repeating hard scenarios | XPENG X-World, Waymo World Model |
| Predictive representation | A compact future sketch inside the driving model | Conditioning the planner on the anticipated future | XPENG X-Mind |
| Deployed policy | A trajectory from current observations | Driving the vehicle | The VLA policies in Part 101 |

A short test: a simulator must match the policy's sensor interface (Waymo, camera and lidar), so a camera-only simulator cannot validate a policy that reads lidar. A predictive representation is read by the planner, so it must run inside the latency budget of Example 1. The deployed policy is the thing being measured, so it is not replaced by either.

## Practice Questions

**Q1.** Write the deck's latency formula and say what the four terms are.

> **Answer:** Total latency equals sensor encoding plus context and reasoning plus action sampling plus runtime overhead. For a diffusion action expert, the action sampling term is the number of steps times the time per step.

**Q2.** For a diffusion action expert with $K$ steps, how is the action sampling term computed, and how does the frame rate follow from the total latency?

> **Answer:** The action term is $K$ times the time per step, because the steps run one after another. With one plan per cycle, the frame rate is $1000 / t_{\text{total}}$ with the time in milliseconds, so lowering any of the four terms raises the rate.

**Q3.** Why does the deck say that reducing diffusion steps addresses only one part of the deployment cost, and which term should you look at first?

> **Answer:** Fewer steps shorten only the action sampling term. Sensor encoding, context and reasoning, and runtime overhead are separate terms in the sum. The largest term gives the largest saving for the same fractional cut, which in the note's illustrative pipeline is reasoning, so measure all four terms on the target hardware before optimizing one.

**Q4.** Name the two XPENG systems on the deck and state how their roles differ.

> **Answer:** X-World is a controllable multi-camera video simulator that generates future observations conditioned on camera history and proposed actions, supporting VLA development and evaluation. X-Mind embeds a predictive world representation inside the driving model so the planner can read a compact predicted future. X-World generates simulator observations, X-Mind supplies predictive representations.

**Q5.** A policy passes slightly more replayed clips after a change, in a suite of 50 clips. Does that show a reliable gain?

> **Answer:** Not by itself. With only 50 clips, a couple of clips decide the result, and a Wilson or binomial interval on each pass rate would be wide and overlap (background, not on the slides). It is a hint to investigate. More clips, repeated runs, and a leakage check would strengthen the claim.

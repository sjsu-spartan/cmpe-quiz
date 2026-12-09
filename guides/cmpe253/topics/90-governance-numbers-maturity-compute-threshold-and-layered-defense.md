# Governance Numbers: Maturity Roll-Up, Compute Threshold, and Layered Defense

## Overview

Slides 35 to 39 of the Numerical Companion (cited as "slide N") put numbers on the Deep Dive's governance material and combine the layers. Slide 35 turns the NIST AI RMF maturity scores into a weighted gap list. Slide 36 compares three ways of rolling the four function scores into one number. Slide 37 derives each score from five evidence items. Slide 38 tests which training runs cross the 10^25 FLOP threshold for presumed systemic risk under the EU AI Act. Slide 39 multiplies five illustrative miss rates into one defense-in-depth number.

Weights, targets, evidence items, and miss rates are illustrative, as the slides state. Topic 66 covers the NIST AI RMF and ISO 42001 maturity scoring, and topic 67 covers the defense-in-depth stack and frontier general-purpose AI. This topic covers the arithmetic.

## Key Concepts

- **Weighted maturity (slide 35).** Scores (0 not started to 4 optimized): GOVERN 3, MAP 2, MEASURE 2, MANAGE 1, with weights 0.30, 0.20, 0.25, 0.25 and a target of 3 for each. Weighted score = 0.30 x 3 + 0.20 x 2 + 0.25 x 2 + 0.25 x 1 = 2.05. The plain mean is 2.0.
- **Gap list (slide 35).** Gap x weight: GOVERN 0.00, MAP 0.20, MEASURE 0.25, MANAGE 0.50. MANAGE is the first priority.
- **Aggregation methods (slide 36).** For (2, 2, 2, 2), (3, 2, 2, 1), and (4, 3, 1, 0) the mean is 2.0 in all three cases and the minimum is 2, 1, and 0. The slide reports geometric means 2.00, 1.91, and 1.51. A plain geometric mean of (3, 2, 2, 1) is 12^(1/4) = 1.86, and of (4, 3, 1, 0) it is 0. The slide's values are reproduced by the geometric mean of (score + 1) minus 1: 72^(1/4) - 1 = 1.91 and 40^(1/4) - 1 = 1.51. The slide does not state this shift, so its "geometric" column is not the plain geometric mean.
- **Evidence-based scores (slide 37).** Five 0 to 4 evidence items per function: GOVERN [3, 3, 4, 2, 3], MAP [2, 3, 2, 1, 2], MEASURE [2, 2, 3, 1, 2], MANAGE [1, 2, 1, 0, 1]. Means 3.0, 2.0, 2.0, 1.0 (recomputed) with minimums 2, 1, 1, 0. The overall mean is 2.0 and the label is "Developing" (index 2). The item at 0 in MANAGE (the slide suggests no tabletop exercise) is what a minimum exposes.
- **Compute threshold (slide 38).** The slide's training-compute values are reproduced by C = 6 x N x D FLOPs (N parameters, D tokens). This formula is inferred from the numbers, since the extracted slide text does not show it. GPU-days use an H100 dense BF16 peak of 989 TFLOP/s at 40% utilization, as the slide states. Results: 7B x 2T 8.4e22 (2,458 GPU-days), 175B x 3T 3.2e24 (92,160), 70B x 15T 6.3e24 (184,319), 400B x 15T 3.6e25 (1,053,252), 1T x 20T 1.2e26 (3,510,841). Only the last two reach 10^25. The threshold itself is 10^25 / (989e12 x 0.4 x 86,400) = 292,570 GPU-days, or 29.3 days on 10,000 GPUs. The slide cites EU AI Act Article 51 for the presumption.
- **Defense in depth (slide 39).** Miss rates: content signals 0.40, agent guardrails 0.25, supply-chain signing 0.10, attestation 0.05, governance response 0.50. Survivors per million: 400,000, 100,000, 10,000, 500, 250. The product is 0.00025. The slide's caveat: independence is assumed and every attack must cross every layer. A prompt injection does not touch signing or attestation.

### ELI5

An average hides a weak spot. A team that is good at four things and absent at one can have the same average as a team that is middling at everything, so a roll-up that punishes the weakest score (the minimum) shows the hole. For the compute rule, you multiply model size by training data to estimate how much arithmetic the run took and compare it to a fixed line. For the layers, each layer lets some attacks through, and the survivors of one layer face the next. That only works when attacks have to go through all of the layers.

## Worked Examples

**Example 1: Weighted score and gaps.** 0.90 + 0.40 + 0.50 + 0.25 = 2.05. Gaps to target 3 are 0, 1, 1, 2, so gap x weight is 0, 0.20, 0.25, 0.50.

**Example 2: Three roll-ups for the deck's organization B (3, 2, 2, 1).** Mean 2.0. Minimum 1. Shifted geometric mean 72^(1/4) - 1 = 1.913. Plain geometric mean 12^(1/4) = 1.861. The four numbers differ, and which one the slide used has to be inferred.

**Example 3: Lopsided organization C (4, 3, 1, 0).** Mean 2.0, minimum 0, plain geometric mean 0, shifted geometric mean 1.51. The mean equals the balanced organization A, the minimum does not.

**Example 4: Compute for a 400B model on 15T tokens.** C = 6 x 4e11 x 1.5e13 = 3.6e25. This is 3.6 times the threshold. GPU-days = 3.6e25 / (3.956e14 x 86,400) = 1,053,252.

**Example 5: A run below the line.** 70B x 15T: C = 6.3e24, which is 0.63 of the threshold. Reaching 10^25 would need about 1.6 times the compute. GPU-days 184,319.

**Example 6: Defense in depth.** 1,000,000 x 0.40 = 400,000. x 0.25 = 100,000. x 0.10 = 10,000. x 0.05 = 500. x 0.50 = 250. The overall survival rate is 0.025%.

## Practice Questions

**Q1.** An organization has function scores (3, 3, 1, 1). Compute the mean, the minimum, and the shifted geometric mean (geometric mean of score plus 1, minus 1), and say which roll-up exposes the weakness.

> **Answer:** Mean 2.0, minimum 1. Shifted geometric mean = (4 x 4 x 2 x 2)^(1/4) - 1 = 64^(1/4) - 1 = 2.83 - 1 = 1.83. The minimum shows the weakest function directly (1). The shifted geometric mean also falls below the mean, to 1.83, but the minimum is more direct.

**Q2.** A run uses 30 billion parameters and 10 trillion tokens. Compute the training compute (6ND), whether it crosses 10^25 FLOPs, and the GPU-days at the slide's assumptions.

> **Answer:** C = 6 x 3e10 x 1e13 = 1.8e24 FLOPs, which is 0.18 of the threshold, so it does not cross. GPU-days = 1.8e24 / (989e12 x 0.4 x 86,400) = 52,663. The run would need 5.6 times the compute to reach 10^25.

**Q3.** The slide's governance example has no target gap in GOVERN. If MANAGE rises from 1 to 2 and nothing else changes, compute the new weighted score and the new first priority.

> **Answer:** The weighted score becomes 0.90 + 0.40 + 0.50 + 0.50 = 2.30. Gaps x weights: GOVERN 0, MAP 0.20, MEASURE 0.25, MANAGE 0.25 x 1 = 0.25. MEASURE and MANAGE tie at 0.25.

**Q4.** A prompt-injection attack never touches the signing or attestation layers. Using the slide 39 miss rates, compute the survivors per million when only the content, guardrail, and governance layers apply.

> **Answer:** 1,000,000 x 0.40 x 0.25 x 0.50 = 50,000. This is 200 times the 250 survivors for the full stack, so the five-layer figure overstates protection for this attack.

**Q5.** Slide 36 reports a geometric mean of 1.91 for the scores (3, 2, 2, 1). State what the plain geometric mean is, and what calculation reproduces the slide.

> **Answer:** The plain geometric mean is 12^(1/4) = 1.86. The slide's 1.91 is reproduced by taking the geometric mean of (score + 1) and subtracting 1: 72^(1/4) - 1 = 1.913. The same shift gives 1.51 for (4, 3, 1, 0), where the plain geometric mean is 0. The shift is not stated on the slide, so a reader should not quote 1.91 as a plain geometric mean.

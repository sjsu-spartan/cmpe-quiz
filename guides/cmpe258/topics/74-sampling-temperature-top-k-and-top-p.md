# Sampling: Temperature, Top-k, and Top-p

> **Final exam weight:** Module 3, Encoder-Decoder vs. Decoder-Only LLMs, Evaluation, Scaling Laws and Decoding: **15% of the exam** (post-midterm), the instructor's figure. Topic: Decoding strategies, about **3.8% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M3 | phase=post | topic="Decoding strategies" | weight=15.0% -->

## Overview

For open-ended text, the most likely string is not what a human would write. Holtzman et al. (ICLR 2020) showed that the most likely string fails to match the uncertainty of human text, and the fix is to sample instead of searching. Lecture 20 covers the three knobs used in practice: top-k, top-p (nucleus), and temperature. This topic follows Part 73 and finishes the decoding bullet of the outline.

## Key Concepts

- **Top-k sampling.** Sample only from the $k$ most probable tokens.
  - Larger $k$ gives more diverse but riskier output. Smaller $k$ gives safer but more generic output. $k = 1$ is greedy.
  - **Weakness** (deck): the distribution changes at every step. When it is flat, a small $k$ removes many viable options. When it is peaked, a large $k$ lets too many unlikely options through.
- **Top-p (nucleus) sampling.** Sample from the smallest set of tokens whose cumulative probability exceeds $p$.
  - It adapts the number of candidates to the shape of the distribution: few tokens when the model is confident, more when it is uncertain.
  - Low $p$ (for example $0.1$) is focused and less random. High $p$ (for example $0.9$) allows more varied output. The deck calls it the industry standard.
- **Combined use.** Top-k $= 50$ with top-p $= 0.9$ first narrows to the top 50 tokens, then selects from those until the cumulative probability reaches 90 percent. Top-k acts as a coarse safety net before top-p.
- **Temperature.** Divide the logits by a temperature $\tau$ before the softmax:

$$
P_\tau(w) = \frac{\exp(z_w / \tau)}{\sum_{v} \exp(z_v / \tau)}
$$

  - $\tau > 1$: differences shrink and the distribution becomes more uniform, so output is more diverse.
  - $0 < \tau < 1$: differences grow and the distribution becomes spikier, so output is less diverse. $\tau \to 0$ puts nearly all probability on the largest logit, equivalent to greedy. $\tau \to \infty$ gives a uniform distribution, $1/n$ for every token, which is useless.
  - Practical guidance in the deck: low $\tau$ for code and math (rigid), $\tau$ near 1 for brainstorming (creative). The default for GPT-4 is given as 1. Temperature can be applied with beam search as well as sampling.
- **Softmax recap.** It normalizes a vector of real numbers into a probability distribution that sums to 1.
- **A correction to two slides.** The deck's softmax pages say that if both inputs are below 1 their differences are reduced, and if at least one is above 1 the differences are amplified. That is not what softmax does. Softmax depends only on the differences between logits: adding a constant to every logit changes nothing (shift invariance). For example $[0.1, 0.2]$ and $[2.0, 2.1]$ both give $[0.475, 0.525]$. What changes the outcome is scaling the logits, and that is exactly what temperature does. Use temperature, not the size of the inputs, to explain sharpening and flattening.
- **Choosing a method** (deck summary): top-p is the standard for chat. Temperature is the foundation that is set first. Top-k is a coarse filter and safety net. Beam search is a niche tool for translation and strict formal proofs.

### ELI5

The model gives every possible next word a ticket count. Greedy always picks the biggest pile. Top-k says only draw from the $k$ biggest piles. Top-p says take the biggest piles until you have covered 90 percent of all tickets, so you take few piles when one word dominates and many when it is a toss-up. Temperature is a dial that makes the piles more equal (hot, creative) or more lopsided (cold, safe).

## Worked Examples

**Temperature on logits $[2, 1, 0.5]$.**

| $\tau$ | Probabilities |
| :--- | :--- |
| 0.2 | $[0.993, 0.007, 0.001]$ |
| 0.5 | $[0.844, 0.114, 0.042]$ |
| 1.0 | $[0.629, 0.231, 0.140]$ |
| 2.0 | $[0.481, 0.292, 0.227]$ |
| 100 | $[0.336, 0.333, 0.331]$ |

Low temperature approaches greedy and very high temperature approaches uniform ($1/3$ each).

**Temperature is gap scaling.** Dividing $[2, 1, 0.5]$ by $\tau = 2$ gives $[1, 0.5, 0.25]$, and softmax of that equals the $\tau = 2$ row above ($0.481, 0.292, 0.227 $).

**Top-p adapts, top-k does not.** Take $p = 0.8$.

| Distribution | Probabilities | Tokens kept by top-p | Tokens kept by top-k with $k = 3$ |
| :--- | :--- | :--- | :--- |
| Peaked | $[0.90, 0.05, 0.03, 0.01, 0.01]$ | 1 | 3 |
| Flat | $[0.25, 0.25, 0.20, 0.15, 0.15]$ | 4 | 3 |

**Renormalization.** For $[0.5, 0.3, 0.1, 0.06, 0.04]$ and $p = 0.85$, the nucleus is the top three tokens (cumulative $0.9 > 0.85$). Renormalizing gives $[0.556, 0.333, 0.111]$. Top-k with $k = 2$ gives $[0.625, 0.375]$.

**Shift invariance.** $[0.1, 0.2]$, $[2.0, 2.1]$, and $[50.0, 50.1]$ all give $[0.475, 0.525]$.

## Practice Questions

**Q1.** Compare top-k and top-p and explain why top-p is usually preferred.

> **Answer:** Top-k keeps a fixed number of tokens, which is too restrictive when the distribution is flat and too permissive when it is peaked. Top-p keeps the smallest set whose cumulative probability exceeds $p$, so the number of candidates adapts to the model's confidence.

**Q2.** State the temperature formula and describe the limits $\tau \to 0$ and $\tau \to \infty$.

> **Answer:** $P_\tau(w) = \exp(z_w/\tau)/\sum_v \exp(z_v/\tau)$. As $\tau \to 0$ the largest logit dominates and the choice becomes greedy. As $\tau \to \infty$ every probability approaches $1/n$, a uniform and useless distribution.

**Q3.** The deck says softmax amplifies differences when an input exceeds 1. Explain why that is not accurate, and what actually changes the sharpness.

> **Answer:** Softmax is shift-invariant, so only differences between logits matter, not their size. For example $[0.1, 0.2]$ and $[2.0, 2.1]$ give identical outputs. Sharpness changes when the logits are scaled, which is what temperature does.

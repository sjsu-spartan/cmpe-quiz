# Inference-Aware Over-Training and the Token-to-Parameter Ratio

> **Final exam weight:** Module 3, Encoder-Decoder vs. Decoder-Only LLMs, Evaluation, Scaling Laws and Decoding: **15% of the exam** (post-midterm), the instructor's figure. Topic: Scaling laws and data engineering, about **3.8% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M3 | phase=post | topic="Scaling laws and data engineering" | weight=15.0% -->

## Overview

Chinchilla tells you how to spend a training budget. It says nothing about what happens after training, when the model is served. Lecture 20 argues that this changes the answer: training cost is paid once, while inference cost is paid on every token, forever. So a team that expects heavy use should deliberately over-train a smaller model on far more tokens than the Chinchilla ratio suggests. This topic follows Part 70 and ends the scaling-law material before pre-training data engineering (Part 72).

## Key Concepts

- **Core reality** (deck). Training is paid once. Inference is paid per token served, indefinitely.
- **Strategy.** Because a model trained once may be served billions of times, it can be economical to over-train a smaller model on many more tokens than $D \approx 20N$.
- **Trade-off.** Loss keeps falling with more data, but more slowly than at the compute-optimal point. In return you get a smaller model that is much cheaper to run at inference.
- **Lifetime cost** (deck formula):

$$
\text{lifetime FLOPs} \approx 6\,N\,D_{\text{train}} + 2\,N\,D_{\text{served}}
$$

  - The first term is training and the second is serving. At large $D_{\text{served}}$, minimize $N$ and pay for it with more $D_{\text{train}}$.
- **Historical ratios** (deck table).

| Model | Parameters $N$ | Training tokens $D$ | $D/N$ |
| :--- | :--- | :--- | :--- |
| GPT-3 (2020) | 175B | 300B | 1.7 |
| Chinchilla (2022) | 70B | 1.4T | 20 |
| Llama 2 7B (2023) | 7B | 2T | about 290 |
| Llama 3 8B (2024) | 8B | about 15T | about 1,900 |
| Qwen3-0.6B (2025) | 0.6B | 36T (family) | about 60,000 |
| the course's own small model | 11M | 49M | 4.5 |

- **Data bottleneck.** Because models are hungry for tokens, acquiring enough data becomes the primary bottleneck (see Part 72).

### ELI5

Building a car costs money once, but fuel costs money on every trip. If you expect to drive a million trips, it is smarter to spend extra effort building a small, efficient car than a big one that is only slightly better. Over-training is the AI version: spend more on training so the model is small and cheap to use every day.

## Worked Examples

**How far above Chinchilla.** Against the ratio of 20: Llama 2 7B is $286/20 \approx 14$ times above it, Llama 3 8B is $1875/20 \approx 94$ times above, and Qwen3-0.6B is $60{,}000/20 = 3{,}000$ times above.

**Ratios from the table.** $2\text{T}/7\text{B} \approx 286$. $15\text{T}/8\text{B} \approx 1{,}875$. $36\text{T}/0.6\text{B} = 60{,}000$.

**Lifetime compute, illustrative.** Take a 7B model trained on $2\times 10^{12}$ tokens and served for $10^{13}$ tokens (the served volume is an assumption for this example):

$$
6ND_{\text{train}} = 8.4\times 10^{22}, \qquad 2ND_{\text{served}} = 1.4\times 10^{23}
$$

Serving is $1.4\times 10^{23}/(2.24\times 10^{23}) \approx 62.5$ percent of lifetime compute. For a 70B model trained on $1.4\times 10^{12}$ tokens and served for the same volume, training is $5.88\times 10^{23}$ and serving is $1.4\times 10^{24}$, so serving is about 70 percent.

**Break-even.** Serving equals training when $2ND_{\text{served}} = 6ND_{\text{train}}$, so $D_{\text{served}} = 3D_{\text{train}}$, independent of $N$. For $D_{\text{train}} = 2\text{T}$ that is $6\text{T}$ served tokens.

## Practice Questions

**Q1.** Why does inference cost change the optimal training recipe?

> **Answer:** Training cost is paid once but inference cost is paid on every served token. If a model will be used heavily, a smaller model that is over-trained on many more tokens costs less to serve, which can outweigh the extra training cost.

**Q2.** Write the lifetime FLOPs formula and say what each term depends on.

> **Answer:** $\text{lifetime FLOPs} \approx 6ND_{\text{train}} + 2ND_{\text{served}}$. The first term scales with the tokens used in training and the second with the tokens served. When $D_{\text{served}}$ is large, reducing $N$ saves the most.

**Q3.** Compute the tokens-per-parameter ratio for Llama 2 7B (2T tokens) and say how it compares with Chinchilla's.

> **Answer:** $2\times 10^{12}/7\times 10^{9} \approx 286$, about 14 times Chinchilla's ratio of 20.

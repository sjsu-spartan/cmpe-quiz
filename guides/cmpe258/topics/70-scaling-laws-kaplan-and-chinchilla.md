# Scaling Laws: Kaplan and Chinchilla

> **Final exam weight:** Module 3, Encoder-Decoder vs. Decoder-Only LLMs, Evaluation, Scaling Laws and Decoding: **15% of the exam** (post-midterm), the instructor's figure. Topic: Scaling laws and data engineering, about **3.8% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M3 | phase=post | topic="Scaling laws and data engineering" | weight=15.0% -->

## Overview

Scaling laws answer a planning question: given a fixed training budget, how big should the model be and how many tokens should it see? Lecture 20 presents two answers. Kaplan et al. (OpenAI, 2020) found smooth power laws and recommended growing parameters much faster than data. Chinchilla (Hoffmann et al., 2022) corrected the recipe and found that parameters and tokens should grow together, at about 20 tokens per parameter. This topic follows the evaluation metrics (Parts 49 to 51) and leads into inference-aware over-training (Part 71).

## Key Concepts

- **Three quantities.** Parameters $N$, training tokens $D$, and training compute $C$. The deck uses the accounting $C = 6ND$.
- **Kaplan et al. (2020).** Test loss falls as a smooth power law in each quantity, across about 7 orders of magnitude:

$$
L(N) = \left(\frac{N_c}{N}\right)^{\alpha_N}, \qquad L(D) = \left(\frac{D_c}{D}\right)^{\alpha_D}, \qquad \alpha_N \approx 0.076,\ \alpha_D \approx 0.095
$$

  - Recommendation: large models are sample-efficient, so at a fixed compute budget scale parameters much faster than tokens, $N \propto C^{0.73}$.
  - Compute-optimal training under this view stops before full convergence.
  - Result named in the deck: GPT-3 has 175B parameters trained on 300B tokens, which is $300/175 \approx 1.7$ tokens per parameter.
- **Chinchilla (2022).**
  - The deck's account of Kaplan's flaw: it used a fixed cosine learning-rate schedule, which artificially penalized shorter and smaller runs, so under-trained short runs looked worse than they should.
  - Parametric loss, minimized under the compute constraint $6ND = C$:

$$
L(N, D) = E + \frac{A}{N^{\alpha}} + \frac{B}{D^{\beta}}
$$

  - Finding: the exponents $\alpha$ and $\beta$ are roughly equal, about $0.5$, so parameters and tokens should grow proportionally.
  - Rule of thumb: $D \approx 20N$, about 20 training tokens per parameter.
  - Result: Chinchilla (70B parameters, 1.4T tokens) used the same compute as Gopher (280B parameters) and clearly outperformed it. The industry shifted toward smaller, data-heavier models.
- **Side by side.** For a 10 times larger compute budget, Kaplan's $N \propto C^{0.73}$ gives $N$ about $5.4\times$ larger, and the implied token count $D \propto C^{0.27}$ about $1.9\times$ larger. Chinchilla's equal exponents give both $N$ and $D$ about $3.2\times$ larger.

### ELI5

You have a fixed amount of money to build a student. Kaplan said spend most of it on a bigger brain and let it read relatively little. Chinchilla said a bigger brain that has not read enough is wasted, so grow the brain and the reading together: roughly 20 words read for every connection in the brain.

## Worked Examples

**Tokens per parameter.** GPT-3: $300\text{B} / 175\text{B} \approx 1.71$. Chinchilla: $1.4\text{T} / 70\text{B} = 20$.

**Compute from the rule.** For Chinchilla, $C = 6ND = 6 \times 70\times 10^{9} \times 1.4\times 10^{12} \approx 5.88\times 10^{23}$ FLOPs.

**Same compute, bigger model.** At that compute a 280B-parameter model can see only

$$
D = \frac{C}{6N} = \frac{5.88\times 10^{23}}{6 \times 280\times 10^{9}} = 3.5\times 10^{11}\text{ tokens}
$$

which is $D/N = 1.25$ tokens per parameter, far below the Chinchilla ratio of 20. This is derived arithmetic from $C = 6ND$, not a figure stated for Gopher in the deck.

**Compute-optimal size.** With $D = 20N$, $C = 6N(20N) = 120N^2$, so $N = \sqrt{C/120}$. For $C = 5.88\times 10^{23}$ this gives $N = 7.0\times 10^{10}$, which recovers the 70B model.

**Kaplan loss scaling.** With $\alpha_N = 0.076$, doubling $N$ multiplies the loss by $2^{-0.076} \approx 0.949$, about 5.1 percent lower. A 10 times larger $N$ multiplies it by $10^{-0.076} \approx 0.84$.

## Practice Questions

**Q1.** State the Kaplan and Chinchilla recommendations for splitting a fixed compute budget.

> **Answer:** Kaplan: scale parameters much faster than tokens, $N \propto C^{0.73}$, and stop before convergence. Chinchilla: grow parameters and tokens proportionally, about $D \approx 20N$, because the loss exponents for $N$ and $D$ are roughly equal.

**Q2.** Why did the Chinchilla authors say Kaplan's result was biased?

> **Answer:** The deck says Kaplan used a fixed cosine learning-rate schedule, which penalized shorter training runs, so under-trained runs looked worse and the recipe favored bigger models seeing fewer tokens.

**Q3.** Explain how $C = 6ND$ and $D = 20N$ together determine the compute-optimal model size and token count.

> **Answer:** Substituting $D = 20N$ into $C = 6ND$ gives $C = 120N^2$, so $N = \sqrt{C/120}$ and $D = 20N$. Both grow as the square root of the budget, which is the proportional growth Chinchilla recommends.

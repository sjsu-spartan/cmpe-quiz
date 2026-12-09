# Algorithm 12: Laplace Mechanism (Differential Privacy)

## Overview

The Laplace mechanism is the standard way to achieve epsilon-differential privacy for numeric queries: instead of releasing the true result of a query over a dataset, the mechanism adds random noise drawn from a Laplace distribution centered at zero, so that the released answer is close to the truth but not exact. The amount of noise is calibrated using two quantities: the sensitivity of the query, which measures how much the true answer could change if a single individual's data were added or removed, and the privacy budget epsilon, which controls how much privacy loss is tolerated. The noise scale b is computed as the sensitivity divided by epsilon, and the released answer is the true query result plus a sample from Lap(0, b).

The central idea that this algorithm is built to test is a counterintuitive direction: a smaller epsilon means stronger privacy, and stronger privacy requires more noise, not less. Epsilon is a privacy loss budget, so a smaller budget means it is harder to detect whether any single person's data was included in the computation, and achieving that requires obscuring the true answer more aggressively. Because noise scale b equals sensitivity divided by epsilon, shrinking epsilon in the denominator makes b larger. Concretely, an epsilon of 0.1 (strict privacy) produces b = 1/0.1 = 10, a large, noisy result, while an epsilon of 10 (weak privacy) produces b = 1/10 = 0.1, a tiny amount of noise. This is the fundamental privacy-utility tradeoff underlying all of differential privacy: better privacy guarantees cost accuracy, and that cost is paid in the form of larger noise.

The mechanism also governs what happens when a privacy budget has to be spent across multiple queries rather than just one. If a fixed total epsilon_total must answer n independent queries against the same dataset, the common approach is to split the budget equally, so that each individual query receives epsilon_each = epsilon_total / n. Because each query now operates with a smaller epsilon than the full budget would have allowed, each individual answer carries more noise than it would if the entire budget had been spent on a single query. This is the mechanical consequence of sequential composition: spreading a fixed privacy budget across more queries necessarily degrades the accuracy of each one.

In a threat intelligence or data governance context, the Laplace mechanism is the concrete tool behind claims like "this statistic was released with differential privacy," and understanding the epsilon-to-noise relationship is what lets an analyst or auditor sanity-check whether a stated privacy guarantee is actually meaningful. A system that advertises "epsilon = 10" is not offering strong privacy protection even though the number sounds larger; a correct read of the formula shows that this produces very little noise and therefore weak protection, which is exactly the kind of misleading framing this algorithm is designed to help someone catch.

## Key Concepts

- **What it does:** Adds calibrated noise to a query result so that one person's inclusion or exclusion in the dataset barely changes the answer. Provides epsilon-differential privacy.
- **Key formulas:**

$$
\begin{aligned}
\Delta f_{\text{count}} &= 1 \\
\Delta f_{\text{range}} &= \max(x) - \min(x) \\
b &= \frac{\Delta f}{\epsilon} \\
\tilde{f}(D) &= f(D) + \text{Lap}(0, b)
\end{aligned}
$$

- **Sequential composition** (splitting a fixed total budget across n queries on the same dataset):

$$
\epsilon_{\text{each}} = \frac{\epsilon_{\text{total}}}{n}
$$

- **The trap:** Smaller epsilon means more noise, not less. Epsilon is the privacy loss budget; a smaller budget means stronger privacy, which requires more noise. Do not confuse the direction: ε = 0.1 → b = 10 (loud/noisy), ε = 1 → b = 1 (medium), ε = 10 → b = 0.1 (quiet/accurate).
- **Why smaller epsilon means more noise:** Differential privacy budget epsilon controls sensitivity to one person's data. The smaller the budget, the harder it is to detect that one person. Laplace noise scale is b = Delta f / epsilon. If epsilon = 0.1 (strict privacy), b = 1/0.1 = 10 (huge noise). If epsilon = 10 (weak privacy), b = 1/10 = 0.1 (tiny noise). Smaller epsilon means larger b means more noise. Stricter privacy (smaller epsilon) requires obscuring the answer more (larger noise) to make it hard to infer the presence of any one individual. This is the fundamental privacy-utility tradeoff: better privacy costs more noise and less accurate answers.
- **Distribution properties:** The Laplace distribution with scale b has mean 0 and variance 2*b^2. Noise samples are symmetric around 0.
- **Common mistake:** Confusing smaller epsilon with smaller noise. It helps to keep three reference points memorized: epsilon = 0.1 gives b = 10 (loud), epsilon = 1 gives b = 1 (medium), epsilon = 10 gives b = 0.1 (quiet).

## Worked Examples

**Worked example 1 (Single query):**
- Query: "How many people from ZIP 90210 have the disease?"
- True count: 42 people
- Sensitivity: Delta f = 1 (adding or removing one person changes the count by 1)
- Privacy budget: epsilon = 0.5 (moderate privacy)
- Noise scale: b = 1 / 0.5 = 2.0
- Laplace sample: draw noise ~ Lap(0, 2.0), e.g., noise = +1.7
- Released answer: 42 + 1.7 = 43.7

What if epsilon = 5 instead (weak privacy)?
- b = 1 / 5 = 0.2 (much smaller noise)
- Released answer is approximately 42.1 (closer to the true value, weaker privacy)

What if epsilon = 0.1 instead (strong privacy)?
- b = 1 / 0.1 = 10 (large noise)
- Released answer is approximately 42 + 8.3 = 50.3, or could be 33 in another draw (less accurate but privacy-preserving)

**Worked example 2 (Sequential composition):**
- Total privacy budget: epsilon_total = 1.0
- Need to answer 5 independent count queries on the SAME dataset
- Split budget equally: epsilon_each = 1.0 / 5 = 0.2
- For each query: b = 1 / 0.2 = 5.0 (large noise per query)
- Each answer is noisier than it would be if all the budget were spent on a single query (which would give b = 1.0)

## Practice Questions

**Q1.** A count query has sensitivity Delta f = 1 and is answered with privacy budget epsilon = 0.25. What is the Laplace noise scale b?

> **Answer:** b = Delta f / epsilon = 1 / 0.25 = 4.0. This is a fairly strict privacy budget, so the noise scale is correspondingly large.

**Q2.** A range query returns values between 10 and 95. The privacy budget is epsilon = 2.0. What is the sensitivity Delta f and the resulting noise scale b?

> **Answer:** For a range query, Delta f = max(x) - min(x) = 95 - 10 = 85. Noise scale b = Delta f / epsilon = 85 / 2.0 = 42.5. Range queries typically need much larger noise scales than count queries because their sensitivity is much larger than 1.

**Q3.** A total privacy budget of epsilon_total = 3.0 must be split evenly across 6 independent count queries on the same dataset. What is epsilon_each, and what is the resulting noise scale b for each query?

> **Answer:** epsilon_each = epsilon_total / n = 3.0 / 6 = 0.5. Noise scale per query: b = Delta f / epsilon_each = 1 / 0.5 = 2.0.

**Q4.** Compare two scenarios for a single count query with Delta f = 1: Scenario A uses epsilon = 0.05 (very strict privacy), and Scenario B uses epsilon = 20 (very weak privacy). Compute b for each and state which scenario produces answers closer to the true count.

> **Answer:** Scenario A: b = 1 / 0.05 = 20.0 (very large noise). Scenario B: b = 1 / 20 = 0.05 (very small noise). Scenario B produces answers much closer to the true count because its larger epsilon corresponds to a much smaller noise scale, at the cost of providing much weaker privacy protection than Scenario A.

**Q5.** A total privacy budget of epsilon_total = 0.6 must be split evenly across 3 independent count queries on the same dataset. Compute epsilon_each and the per-query noise scale b, then compare that per-query b to the noise scale that would result if the entire 0.6 budget had been spent on just one query.

> **Answer:** epsilon_each = 0.6 / 3 = 0.2. Per-query noise scale: b = 1 / 0.2 = 5.0. If the full budget of 0.6 had instead been spent on a single query, the noise scale would have been b = 1 / 0.6 = 1.667. Splitting the budget across 3 queries triples the noise scale for each individual answer (5.0 versus 1.667), which is the mechanical cost of sequential composition: spreading a fixed budget across more queries degrades the accuracy of every individual answer.

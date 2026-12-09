# Algorithm 6: Active-Learning Model Extraction

## Overview

Model extraction is an attack in which an adversary trains a substitute model to mimic a target model by repeatedly querying the target's API and using the returned labels as training data. The naive version of this attack, random sampling, wastes most of its query budget on points the substitute could already classify correctly. Active-learning extraction fixes this by choosing queries strategically: it targets the points closest to the substitute's current decision boundary, since those are the points the substitute is least sure about.

The core intuition is that a point deep inside a region the substitute already classifies confidently (say, far into "class A" territory) tells the attacker nothing new if it comes back labeled "A". The substitute predicted that outcome already. A point sitting near the boundary, where the substitute's score is close to zero, is genuinely ambiguous. Querying it and learning the true label directly corrects or sharpens the attacker's estimate of where the real boundary lies. In effect, the attacker is asking the target model to resolve exactly the cases where the substitute is most confused, which is the most information-dense use of each query.

This strategy matters in an AI threat intelligence context because it changes the economics of an extraction attack. By querying only the hardest, most boundary-adjacent points instead of blanketing the input space randomly, an attacker can reconstruct a usable approximation of the target's decision function with roughly four times fewer queries than random sampling. That has direct implications for defenders: query-count-based rate limiting or cost-per-query pricing that is calibrated against random-sampling assumptions can be badly undersized against an attacker using uncertainty sampling, since the attacker reaches the same boundary fidelity far more cheaply.

A critical operational detail distinguishes a working extraction attack from a broken one: the label used to retrain the substitute after each query must come from the target model's actual response, not from the substitute's own prediction. Since the whole point of querying is that the substitute is uncertain at that location, using the substitute's own guess as the label would just reinforce whatever boundary the substitute already has, including its own errors, and the attack would make no progress toward learning the target's true behavior.

## Key Concepts

- **Uncertainty score (linear classifier):** uncertainty is measured as the absolute value of the substitute's decision function at a candidate point.

$$
\begin{aligned}
\text{Uncertainty} &= |w_{\text{sub}} \cdot x + b_{\text{sub}}| \quad \text{(absolute value of the score)} \\
x^* &= \arg\min_x |w_{\text{sub}} \cdot x + b_{\text{sub}}| \quad \text{(smallest magnitude = closest to boundary)}
\end{aligned}
$$

- **Selection rule:** uncertainty sampling always picks the pool point with the *smallest* absolute score (argmin), not the largest. The smallest magnitude score corresponds to the point geometrically closest to the substitute's current decision boundary.
- **Cost trade-off:**
  - Random sampling requires roughly 120 queries per input dimension.
  - Uncertainty sampling needs roughly 4x fewer queries than random sampling for comparable boundary coverage.
  - Example dollar comparison across 10 dimensions at $0.003/query: random = (120 queries/dim x 10 dims) x $0.003/query = $3.60; active = (30 queries/dim x 10 dims) x $0.003/query = $0.90.
- **The retraining trap:** when the attacker queries the chosen point $x^*$, the label used for retraining must be the TARGET model's output for that input, never the substitute's own prediction. Using the substitute's guess would add zero new information since that is exactly the point the substitute was uncertain about.
- **Why this works as an attack:** because near-boundary points are where the substitute's current parameters are least reliable, correcting the substitute at those exact points yields the fastest convergence of the substitute's boundary toward the target's true boundary, round after round.

## Worked Examples

**Setup:** A pool of unlabeled points is available. The substitute model has already been trained on 50 previous queries, with current parameters $w_{\text{sub}} = [0.5, -0.3]$, $b_{\text{sub}} = 0.1$.

Four candidate points in the pool:

- $x_1 = [0.8, 0.2]$: score $= 0.5 \times 0.8 - 0.3 \times 0.2 + 0.1 = 0.4 - 0.06 + 0.1 = 0.44$ (uncertain? not really)
- $x_2 = [0.1, 0.4]$: score $= 0.5 \times 0.1 - 0.3 \times 0.4 + 0.1 = 0.05 - 0.12 + 0.1 = 0.03$ (very close to boundary)
- $x_3 = [0.6, 0.5]$: score $= 0.5 \times 0.6 - 0.3 \times 0.5 + 0.1 = 0.3 - 0.15 + 0.1 = 0.25$
- $x_4 = [0.0, 0.0]$: score $= 0.1$

Uncertainties (by absolute value):

- $|x_1| = 0.44$
- $|x_2| = 0.03$ (SMALLEST: most uncertain)
- $|x_3| = 0.25$
- $|x_4| = 0.10$

**Decision:** Query $x_2$, since it has the smallest absolute score and is therefore closest to the substitute's current decision boundary. Get the target model's label for $x_2$ (not the substitute's guess). Retrain the substitute on $(x_2, \text{target\_label})$. Repeat the process on the next round of pool points.

## Practice Questions

**Q1.** A substitute model has weights $w_{\text{sub}} = [1, -2]$ and bias $b_{\text{sub}} = 0.3$. Four pool points are available: $x_1 = [0.4, 0.3]$, $x_2 = [0.2, 0.1]$, $x_3 = [-0.1, 0.2]$, $x_4 = [0.6, 0.6]$. Compute each point's score and uncertainty, and state which point gets queried next.

> **Answer:**
> $x_1$: score $= 1(0.4) - 2(0.3) + 0.3 = 0.4 - 0.6 + 0.3 = 0.1$, $|{\cdot}| = 0.1$
> $x_2$: score $= 1(0.2) - 2(0.1) + 0.3 = 0.2 - 0.2 + 0.3 = 0.3$, $|{\cdot}| = 0.3$
> $x_3$: score $= 1(-0.1) - 2(0.2) + 0.3 = -0.1 - 0.4 + 0.3 = -0.2$, $|{\cdot}| = 0.2$
> $x_4$: score $= 1(0.6) - 2(0.6) + 0.3 = 0.6 - 1.2 + 0.3 = -0.3$, $|{\cdot}| = 0.3$
> $x_1$ has the smallest absolute score (0.1), so $x_1 = \arg\min_x |w_{\text{sub}} \cdot x + b_{\text{sub}}|$ is queried next.

**Q2.** An attacker is extracting a model with $d = 50$ input dimensions. Random sampling needs $q = 80$ queries per dimension, at a cost of $0.005 per query. Uncertainty sampling is 4x more query-efficient than random sampling. Compute (a) the total random-sampling queries and cost, (b) the total active-learning queries and cost, and (c) the dollar savings from using active learning.

> **Answer:**
> (a) Random queries $= d \times q = 50 \times 80 = 4000$. Cost $= 4000 \times \$0.005 = \$20.00$.
> (b) Active queries $= 4000 / 4 = 1000$. Cost $= 1000 \times \$0.005 = \$5.00$.
> (c) Savings $= \$20.00 - \$5.00 = \$15.00$.

**Q3.** A defender observes that an API's rate limiter caps queries at 10 per second but imposes no lifetime query cap. Using the cost trade-off concept from this algorithm, explain why this rate limiter alone does not stop an uncertainty-sampling extraction attack, and identify what control would actually constrain the attacker's total query budget.

> **Answer:**
> A per-second rate limit only throttles the speed at which queries arrive; it does not bound the total number of queries an attacker can eventually accumulate. Since uncertainty sampling already reduces the required query count by roughly 4x compared to random sampling, a patient attacker operating under a 10-queries-per-second cap can still reach the full query budget needed to extract a usable substitute, just spread out over a longer time window. The control that actually limits the attack is a cap on the total (lifetime) number of queries permitted per account or API key, or a budget on cumulative information leaked per account, not a throughput-based rate limit.

**Q4.** A substitute model scores three pool points: Point A gives score $0.55$ (deep inside the positive class region), Point B gives score $-0.03$ (right near the boundary), and Point C gives score $-0.25$ (moderately inside the negative class region). Rank the three points from most to least valuable to query under uncertainty sampling, and justify the ranking using the uncertainty concept.

> **Answer:**
> Uncertainty is ranked by smallest absolute score, so the order of query value (most to least) is B ($|{-0.03}| = 0.03$), then C ($|{-0.25}| = 0.25$), then A ($|0.55| = 0.55$). Point B is nearly on the decision boundary, meaning the substitute is almost completely unsure of its label there, so querying it yields the most new information. Point A, deep in the positive region, is already classified with high confidence by the substitute, so its true label is unlikely to change the substitute's parameters meaningfully if queried.

**Q5.** Suppose an attacker mistakenly implements the retraining step by labeling every queried point with the substitute's own current prediction instead of querying the target model. Explain what happens to the substitute's decision boundary over many rounds of this flawed process, and why this differs from a correctly implemented extraction attack.

> **Answer:**
> If the queried point is always labeled with the substitute's own prediction, no information from the target model ever enters the substitute's training set. The substitute is effectively being retrained on its own outputs, so each round reinforces whatever boundary the substitute already has, including any errors in that boundary, rather than correcting it. Over many rounds the boundary will not converge toward the target's true decision surface; it may stay roughly where it started or drift in an uncontrolled way, since there is no external signal pulling it toward the ground truth. A correctly implemented attack instead uses the target's real output as the label at each queried point, which is precisely the signal needed to correct the substitute's boundary at the location where it was most uncertain.

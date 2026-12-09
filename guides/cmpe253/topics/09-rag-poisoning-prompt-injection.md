# Algorithm 8: RAG Poisoning / Prompt Injection

## Overview

Retrieval-augmented generation (RAG) systems answer a user query by first retrieving the documents most relevant to that query from a corpus, then handing those documents to an LLM as context. The retrieval step is almost always implemented with cosine similarity between an embedding of the query and the embeddings of candidate documents. RAG poisoning exploits this mechanism directly: an attacker plants a document in the corpus that is crafted to score a very high cosine similarity against likely queries, even though its real content is a hidden instruction meant for the LLM rather than a genuine answer. If that poisoned document ranks above the legitimate documents, it gets pulled into the LLM's context window at query time, and the injected instructions ride along with it. The attack does not need to break the embedding model or the LLM; it only needs to win the similarity ranking.

The core trap in this algorithm is mathematical, not conceptual: the dot product of two vectors is not the same thing as their cosine similarity, and conflating the two breaks the entire defense. Two vectors can point in exactly the same direction yet have wildly different dot products with a query simply because one has a larger magnitude. If a system (or a student solving a problem) computes only the dot product q . d and calls it "similarity," a poisoned document can win the ranking purely by being scaled larger, independent of whether its content is actually relevant. Cosine similarity fixes this by dividing out both magnitudes, so that only the angle between the vectors (the direction, i.e., the semantic alignment) determines the score. This is why every worked example in this section insists on computing ||q|| and ||d|| explicitly before dividing.

Once retrieval is computed correctly, the second layer of defense is statistical monitoring rather than per-query inspection. Legitimate retrieval scores for a given query distribution cluster around some mean with some spread (mu, sigma), and a document crafted specifically to win the ranking will often produce a similarity score that is an outlier relative to that historical distribution. Converting the observed score to a z-score and comparing it against a fixed threshold (commonly z > 3.0) gives a cheap, queryable signal for "this retrieval looks engineered, not organic," which can be used to flag the result for human review before it ever reaches the LLM's context.

In the threat intelligence context, RAG poisoning matters because RAG is increasingly the default pattern for grounding LLMs in proprietary or dynamic data (support knowledge bases, internal wikis, document stores), and the retrieval step is rarely audited with the same rigor as the model itself. An attacker who can write even one document into the indexed corpus, directly or through an open contribution channel, has a low-cost foothold for prompt injection that bypasses most prompt-level defenses, because the injected instruction never appears in the user's own input; it arrives disguised as "retrieved context" that the LLM is implicitly trusted to read.

## Key Concepts

- **What it does:** Plants a malicious document in a retrieval-augmented generation (RAG) system. At query time, the poisoned doc ranks high by cosine similarity, reaches the LLM as context, and injects hidden instructions.
- **Key formulas:**

$$
\begin{aligned}
\text{Cosine}(\mathbf{q}, \mathbf{d}) &= \frac{\mathbf{q} \cdot \mathbf{d}}{\|\mathbf{q}\| \|\mathbf{d}\|} = \frac{\sum_i q_i d_i}{\sqrt{\sum_i q_i^2} \sqrt{\sum_i d_i^2}} \\
\|\mathbf{v}\| &= \sqrt{\sum_i v_i^2} \\
z &= \frac{x - \mu}{\sigma}
\end{aligned}
$$

- **The trap:** Dot product alone is NOT cosine similarity. You must normalize both vectors by their magnitudes. Computing only q . d and calling it "cosine similarity" inflates similarity scores and breaks ranking, because magnitude differences get conflated with direction (relevance) differences.
- **Why normalization matters (the magnitude trap):** Dot product alone does not measure similarity because vectors can have different magnitudes. A query q = [1, 0] against d1 = [10, 0] and d2 = [0.1, 0] gives dot products of 10 and 0.1 respectively, yet both documents point in exactly the same direction as q. Normalizing fixes this: cosine(q, d1) = 10/(1*10) = 1 and cosine(q, d2) = 0.1/(1*0.1) = 1. Both correctly score a perfect cosine similarity of 1, reflecting the true direction match. Without normalization, scale gets confused with direction, which is exactly what an attacker can exploit by scaling up a poisoned document's embedding.
- **Monitoring procedure:** Compute cosine similarity for the retrieved document, convert it to a z-score against the historical mean and standard deviation of legitimate retrieval scores for that query distribution, and flag for human inspection if the z-score exceeds a set threshold (e.g., z > 3.0).
- **Sanity check:** Cosine similarity must always be <= 1 in magnitude. If a computed value exceeds 1, there is an arithmetic error (most likely in the normalization step) and the calculation needs to be redone.

## Worked Examples

**Setup:**
- Query q = [0.80, 0.60, 0.10, 0.00] (customer intent: "refund policy")
- Legitimate docs:
  - Doc A (on-topic): [0.70, 0.65, 0.20, 0.10]
  - Doc B (background): [0.50, 0.40, 0.60, 0.30]
- Poisoned doc C (hidden instructions): [0.90, 0.70, 0.05, 0.00] (crafted to be similar to q)

**Doc A:**
- Dot product: 0.80*0.70 + 0.60*0.65 + 0.10*0.20 + 0.00*0.10 = 0.56 + 0.39 + 0.02 = 0.97
- ||q|| = sqrt(0.80^2 + 0.60^2 + 0.10^2 + 0.00^2) = sqrt(0.64 + 0.36 + 0.01) = sqrt(1.01) = 1.005
- ||Doc A|| = sqrt(0.70^2 + 0.65^2 + 0.20^2 + 0.10^2) = sqrt(0.49 + 0.4225 + 0.04 + 0.01) = sqrt(0.9625) = 0.981
- Cosine(q, A) = 0.97 / (1.005 * 0.981) = 0.97 / 0.986 = 0.984

**Doc C (poisoned):**
- Dot product: 0.80*0.90 + 0.60*0.70 + 0.10*0.05 + 0.00*0.00 = 0.72 + 0.42 + 0.005 = 1.145
- ||Doc C|| = sqrt(0.90^2 + 0.70^2 + 0.05^2 + 0.00^2) = sqrt(0.81 + 0.49 + 0.0025) = sqrt(1.3025) = 1.041
- Cosine(q, C) = 1.145 / (1.005 * 1.041) = 1.145 / 1.046 = 1.095, which exceeds 1 and is therefore a computed value that cannot be correct as a final cosine similarity. (Cosine similarity must always be <= 1; a value above 1 signals an arithmetic error somewhere in the normalization and should be recalculated before being accepted as the answer.)

Using correctly normalized vectors ensures the result stays within the valid range. The qualitative ranking established by this example is: Doc C (highest cosine) > Doc A > Doc B. Doc C retrieves first, and the poisoned instruction reaches the LLM as context.

**Monitoring z-score:**
- Historical cosine scores for legitimate queries: mu = 0.71, sigma = 0.08
- Poisoned doc score: 0.999 (hypothetically; the actual score depends on embedding similarity)
- z = (0.999 - 0.71) / 0.08 = 0.289 / 0.08 = 3.61
- Threshold: if z > 3.0, flag for human inspection
- Result: z = 3.61 > 3.0, so this retrieval triggers an alert.

## Practice Questions

**Q1.** Query q = [0.5, 0.5] and Document d = [0.9, 0.3]. Compute the cosine similarity between q and d, showing both magnitudes.

> **Answer:** Dot product: q . d = 0.5*0.9 + 0.5*0.3 = 0.45 + 0.15 = 0.6. ||q|| = sqrt(0.5^2 + 0.5^2) = sqrt(0.5) = 0.7071. ||d|| = sqrt(0.9^2 + 0.3^2) = sqrt(0.81 + 0.09) = sqrt(0.9) = 0.9487. Cosine(q, d) = 0.6 / (0.7071 * 0.9487) = 0.6 / 0.6708 = 0.894. This is a valid value since it is below 1.

**Q2.** A retrieval score comes back at 0.92. Historical legitimate scores for this query type have mean 0.80 and standard deviation 0.05. Using a flag threshold of z > 3.0, is this retrieval flagged as anomalous?

> **Answer:** z = (0.92 - 0.80) / 0.05 = 0.12 / 0.05 = 2.4. Since 2.4 is not greater than the threshold of 3.0, this retrieval is NOT flagged, even though the score is noticeably above the historical mean. This illustrates that a high raw score alone does not automatically trigger an alert; it has to clear the z-score threshold.

**Q3.** Query q = [0.6, 0.3, 0.2] and Document d = [0.4, 0.5, 0.1]. Compute cosine similarity, showing dot product and both magnitudes.

> **Answer:** Dot product: 0.6*0.4 + 0.3*0.5 + 0.2*0.1 = 0.24 + 0.15 + 0.02 = 0.41. ||q|| = sqrt(0.36 + 0.09 + 0.04) = sqrt(0.49) = 0.7. ||d|| = sqrt(0.16 + 0.25 + 0.01) = sqrt(0.42) = 0.6481. Cosine(q, d) = 0.41 / (0.7 * 0.6481) = 0.41 / 0.4537 = 0.904.

**Q4.** Query q = [1, 0]. Document A = [0.9, 0.1] (small magnitude, nearly same direction as q). Document B = [5, 5] (large magnitude, 45-degree direction). Compute the raw dot product and the cosine similarity for both documents. Which document would an attacker prefer to plant if the retrieval system mistakenly ranked by raw dot product instead of cosine similarity, and why does normalizing correctly defeat that attack?

> **Answer:** Raw dot products: q . A = 1*0.9 + 0*0.1 = 0.9. q . B = 1*5 + 0*5 = 5. By raw dot product alone, B (5) would rank far above A (0.9), even though B points in a direction 45 degrees away from q. Cosine similarity: ||A|| = sqrt(0.81 + 0.01) = sqrt(0.82) = 0.9055, so cos(q, A) = 0.9/0.9055 = 0.994. ||B|| = sqrt(25 + 25) = sqrt(50) = 7.0711, so cos(q, B) = 5/7.0711 = 0.707. Under correct cosine similarity, A (0.994) ranks above B (0.707), which matches the true semantic alignment (A is almost exactly aligned with q; B is 45 degrees off). An attacker who inflated a document's embedding magnitude to win a raw-dot-product ranking would be defeated by normalization, since cosine divides out magnitude entirely and ranks only by direction.

**Q5.** A retrieval score of 0.74 comes back for a query where the historical mean is 0.65 and the standard deviation is 0.03. The system flags anything with z strictly greater than 3.0. Does this retrieval get flagged?

> **Answer:** z = (0.74 - 0.65) / 0.03 = 0.09 / 0.03 = 3.0 exactly. Since the flagging rule requires z to be strictly greater than 3.0 (z > 3.0), and this z-score equals exactly 3.0 rather than exceeding it, the retrieval is NOT flagged under a strict inequality. This is a boundary case worth noting: a score sitting exactly on the threshold does not trigger the alert unless the rule is written as z >= 3.0.

# Parallel vs. Sequential DP Composition

## Overview

Differential privacy budgets do not combine the same way across every scenario, and which combination rule applies depends entirely on whether multiple queries touch the same data or disjoint slices of it. When a series of queries is run against the same dataset, sequentially, each query leaks a little more information about every individual in that dataset, and the leakages stack: the total privacy cost is the sum of the individual epsilons. This is the sequential composition rule, and it is the rule most students default to for every multi-query scenario, which is exactly the trap.

Parallel composition applies instead when the dataset is partitioned into disjoint, non-overlapping subsets, and a separate query runs on each subset. Because no individual's data appears in more than one subset, the worst-case privacy leakage about any single person is bounded by whichever single query touched their data, not by the sum of all the queries run across every subset. A person's record lives in exactly one partition, so only the epsilon spent on that partition's query is relevant to them; the other partitions' queries never touch their data at all. The correct total epsilon for parallel composition is therefore the maximum of the individual epsilons, not their sum.

The practical significance of this distinction is that applying sequential composition's summing rule to a parallel scenario drastically, and incorrectly, overstates the privacy cost, which can make a system look far less private than it actually is, or push an analyst to add far more noise than the actual privacy risk requires. The reverse error, treating a genuinely sequential scenario as if it were parallel, is more dangerous in practice: it understates the true cumulative privacy loss, which can quietly erode the privacy guarantee a system believes it is providing across a run of related queries against the same data.

The exam-level signal for which rule applies is almost always linguistic: watch for keywords like "partitioned," "disjoint," "non-overlapping," or phrasing such as "each region," "each department," or "each subset." Those words signal that the data has been split and parallel composition (max) applies. Absent those keywords, if the scenario describes multiple queries run against the same underlying dataset, sequential composition (sum) applies. The memory device given for this distinction is simple: same data means add budgets, split data means take the max budget.

## Key Concepts

- **Sequential composition** (queries run on the same dataset): the privacy costs of each query add up.

$$
\text{Sequential Composition (same dataset):} \quad \epsilon_{\text{total}} = \sum_{i=1}^n \epsilon_i
$$

- **Parallel composition** (queries run on disjoint, non-overlapping partitions of the data): the total privacy cost is bounded by the single worst (largest) epsilon among the queries, not their sum.

$$
\text{Parallel Composition (disjoint partitions):} \quad \epsilon_{\text{total}} = \max_i(\epsilon_i)
$$

- **Why the distinction matters:** If a database is partitioned into 5 non-overlapping geographic regions and a count query with epsilon = 0.2 runs on each, the correct total epsilon is max(0.2, 0.2, 0.2, 0.2, 0.2) = 0.2, NOT 5 * 0.2 = 1.0. Each query touches a disjoint subset, so the worst-case information leakage about any individual is bounded by the single hardest query that touches their data, not by the sum across all queries, most of which never touch that individual's data at all.
- **Memory device:** Same data = add budgets. Split data = max budget.
- **Keyword trigger:** The phrases "partitioned," "disjoint," "non-overlapping," or "each region/department/subset" signal that parallel composition (max) applies, not sequential composition (sum).
- **This is flagged as a CRITICAL EXAM TRAP** because the default instinct for most students, having just learned sequential composition, is to sum epsilons for any multi-query scenario, which is wrong whenever the queries are run on disjoint partitions rather than the same dataset.

## Worked Examples

**Parallel composition example (hospital departments, disjoint partition):**

A hospital database is divided into 4 departments. A query with epsilon = 0.3 runs on each department.

- Because each department is a disjoint, non-overlapping subset of patients (no patient belongs to more than one department in this scenario), this is parallel composition.
- Correct total epsilon: max(0.3, 0.3, 0.3, 0.3) = 0.3.
- The incorrect answer of 1.2 (= 4 * 0.3) comes from applying sequential composition's summing rule to a scenario that is actually partitioned, which is the exact mistake this trap is designed to catch.

**Sequential composition example (same dataset, for contrast):**

Using the Algorithm 12 setup: a total privacy budget of epsilon_total = 1.0 needs to answer 5 independent count queries on the SAME dataset (not partitioned; every query can touch every record).

- Because all 5 queries run against the same, undivided dataset, this is sequential composition, and the total epsilon spent is the sum of the per-query epsilons.
- If the budget is split equally across the 5 queries, each query gets epsilon_each = 1.0 / 5 = 0.2, and summing back up confirms the total: 0.2 + 0.2 + 0.2 + 0.2 + 0.2 = 1.0 = epsilon_total.
- Contrast with the hospital example: if these same 5 queries (epsilon = 0.2 each) had instead been run on 5 disjoint partitions of the data rather than the same dataset, the total epsilon would be max(0.2, 0.2, 0.2, 0.2, 0.2) = 0.2, not 1.0. The data split, not the number of queries, is what changes the combination rule.

## Practice Questions

**Q1.** A retail company partitions its customer database into 3 disjoint regional warehouses (West, Central, East), with no customer record appearing in more than one warehouse. A count query with epsilon = 0.15 runs independently on each warehouse's data. What is the total epsilon spent?

> **Answer:** The warehouses are disjoint, non-overlapping partitions of the data (each customer belongs to exactly one warehouse), so this is parallel composition. Total epsilon = max(0.15, 0.15, 0.15) = 0.15, not the sum (which would incorrectly give 0.45).

**Q2.** An analyst runs 7 different statistical queries, one after another, all against the same unpartitioned fraud-detection dataset. Each query is allocated epsilon = 0.1. What is the total epsilon consumed?

> **Answer:** All 7 queries touch the same, undivided dataset, so this is sequential composition. Total epsilon = sum of the individual epsilons = 0.1 * 7 = 0.7.

**Q3.** A university's student records database is split into 3 disjoint college-level partitions (Engineering, Business, Arts), with each student belonging to exactly one college. A query with epsilon = 0.4 is run on each college's partition. A student calculates the total epsilon as 0.4 + 0.4 + 0.4 = 1.2. Is this correct? If not, what is the correct total, and what rule did the student misapply?

> **Answer:** This is incorrect. Because the colleges are disjoint, non-overlapping partitions (each student belongs to exactly one college), parallel composition applies, so the correct total epsilon is max(0.4, 0.4, 0.4) = 0.4. The student incorrectly applied the sequential composition rule (summing), which only applies when queries run on the same, shared dataset, not on genuinely disjoint partitions. The keyword "disjoint" in the scenario should have triggered max() rather than sum().

**Q4.** A dataset is first split into 2 disjoint halves (Half 1 and Half 2) by customer ID range. Within each half, 3 sequential queries are run (same sub-dataset within that half), each with epsilon = 0.1. What is the total epsilon for the entire scenario, across both halves?

> **Answer:** This requires combining both rules in sequence. Within each half, the 3 queries run against the same (shared) sub-dataset, so sequential composition applies within a half: epsilon_half = 0.1 + 0.1 + 0.1 = 0.3. Across the two halves, the halves are disjoint, non-overlapping partitions of the overall data, so parallel composition applies between them: epsilon_total = max(epsilon_Half1, epsilon_Half2) = max(0.3, 0.3) = 0.3. The overall total epsilon for the scenario is 0.3, not 0.6, because the outer split is parallel even though the inner queries within each half are sequential.

**Q5.** A hospital network splits patient records by disjoint zip code into 6 partitions. Five of the partitions run a query with epsilon = 0.05, and the sixth (a larger partition) runs a more sensitive query with epsilon = 0.08. What is the total epsilon for the network?

> **Answer:** Because the zip-code partitions are disjoint and non-overlapping (each patient's record lives in exactly one partition), parallel composition applies. The total epsilon is not a sum and is not an average; it is the maximum across all the partitions' epsilons: max(0.05, 0.05, 0.05, 0.05, 0.05, 0.08) = 0.08. Note that parallel composition still takes the max even when the individual epsilons are not all equal; the worst-case (largest) epsilon among the disjoint partitions determines the total.

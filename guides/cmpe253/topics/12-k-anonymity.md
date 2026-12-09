# Algorithm 11: k-Anonymity

## Overview

k-Anonymity is a privacy guarantee for released or shared datasets: it ensures that every record is indistinguishable from at least k-1 other records when you look only at the "quasi-identifiers," the attributes (such as age range, gender, or zip code) that an attacker could plausibly already know or obtain from another source and use to narrow down who a record belongs to. The core idea is that if a record sits in a group of size k based on those quasi-identifiers, an attacker who matches on those attributes still cannot distinguish that record from at least k-1 others, which limits the risk of re-identification even if the dataset itself does not reveal sensitive information directly.

The critical, easily-missed property of k-anonymity is that k is defined as the minimum group size across all quasi-identifier combinations, not the average group size. This distinction is the single most important thing to internalize about the algorithm. Imagine a dataset partitioned into ten quasi-identifier groups where nine groups each contain 100 records and one group contains exactly 1 record. The average group size is 90, which looks reassuringly large, but that single group of size 1 means one specific person is completely unique on those attributes. An attacker who knows just a few facts about that person (their age range and gender, for instance) can re-identify them with certainty, regardless of how well-protected everyone else in the dataset is. Because privacy guarantees are only as strong as their weakest point, k-anonymity is defined by that single smallest group, not by an aggregate statistic that a handful of outliers can hide behind.

This has direct practical consequences for anyone computing or auditing a k-anonymity value: you must find the smallest group first, not compute a mean or median group size. It also means that operations which seem to improve privacy in aggregate, such as merging two groups to increase the overall dataset size, do not help unless they specifically address the smallest group. If a dataset's vulnerability comes from one singleton group, merging two large, already-well-protected groups elsewhere in the dataset leaves k unchanged, because k is still bound by that one unprotected record.

In the AI threat intelligence context, k-anonymity is a pre-release privacy check: before sharing a dataset (for research, red-teaming, or external audit) that includes quasi-identifying attributes, you compute the minimum group size to understand worst-case re-identification risk. A low k, especially k = 1, signals that individual records are exposed and the dataset needs further generalization or suppression before release.

## Key Concepts

- **Definition:** k = the minimum group size, taken across all groups formed by distinct combinations of quasi-identifier values (e.g., all records sharing the same age bin and gender).
- **Uniqueness ratio:** `Uniqueness = (number of groups with exactly 1 member) / N`, where N is the total number of records in the dataset. This is divided by total N, not by the number of groups.
- **k-anonymous threshold check:** a dataset "is k-anonymous" for a chosen threshold value (e.g., "2-anonymous") if and only if the minimum group size across all quasi-identifier groups is at least that threshold value.
- **Why minimum, not average:** a single outlier group (even just one record) breaks the privacy guarantee for that specific individual, regardless of how large the other groups are. Averaging would mask this outlier and give a false sense of security.
- **Recomputation after dataset changes:** if groups are merged or records are added/removed, k must be recomputed from scratch by finding the new minimum group size; a merge that does not touch the smallest group leaves k unchanged.

## Worked Examples

**Setup:** Quasi-identifiers are Age (binned into ranges) and Gender (M/F).

Groups and their sizes:
- (20-25, M): 8 records
- (20-25, F): 3 records
- (26-30, M): 5 records
- (26-30, F): 1 record

Total N = 8 + 3 + 5 + 1 = 17 records.

- Minimum group size = min(8, 3, 5, 1) = 1, so the dataset is **NOT** 2-anonymous (the threshold of at least 2 records per group is violated by the (26-30, F) group).
- Uniqueness = (number of groups with exactly 1 member) / N = 1 / 17 ≈ 5.9%.
- Risk interpretation: the single individual in the (26-30, F) group is identifiable by anyone who knows their age range and gender; that one person's privacy is exposed even though the other 16 records sit in groups of size 3 or larger.

## Practice Questions

**Q1.** A dataset has quasi-identifier groups of sizes 15, 10, 2, and 1. Compute N, the minimum k, and the uniqueness ratio. Is the dataset 2-anonymous?

> **Answer:** N = 15 + 10 + 2 + 1 = 28. Minimum group size k = min(15, 10, 2, 1) = 1. Since k = 1 is less than 2, the dataset is NOT 2-anonymous. Uniqueness = (number of size-1 groups) / N = 1 / 28 ≈ 3.57%.

**Q2.** A dataset has 6 quasi-identifier groups, each with exactly 4 records (no group is smaller or larger). What is k for this dataset, and is it 4-anonymous? Is it also 3-anonymous?

> **Answer:** Since every group has exactly 4 records, the minimum group size is k = min(4, 4, 4, 4, 4, 4) = 4. The dataset is 4-anonymous (k >= 4) and is also 3-anonymous, since k = 4 satisfies any threshold of 3 or less. Total N = 6 * 4 = 24.

**Q3.** Groups are {Region A, Male}: 3, {Region A, Female}: 2, {Region B, Male}: 1, {Region B, Female}: 1. Compute the uniqueness ratio before any merge. Then merge {Region B, Male} and {Region B, Female} into a single group {Region B, any gender}. What is the new minimum k?

> **Answer:** Before merging: N = 3 + 2 + 1 + 1 = 7. There are two groups with exactly 1 member ({Region B, Male} and {Region B, Female}), so uniqueness = 2 / 7 ≈ 28.6%. After merging the two Region B groups, the new group {Region B, any gender} has size 1 + 1 = 2. The groups are now {Region A, Male}: 3, {Region A, Female}: 2, {Region B, any gender}: 2. New k = min(3, 2, 2) = 2. The merge eliminated both singleton groups and raised k from 1 to 2, making the dataset 2-anonymous.

**Q4.** A dataset has 10 quasi-identifier groups with sizes [50, 50, 50, 50, 50, 50, 50, 50, 50, 1]. A colleague argues the dataset is safe because the average group size is 45.1, which seems large. Explain why this reasoning is wrong and state the actual k.

> **Answer:** The colleague's reasoning is incorrect because k-anonymity is defined by the minimum group size, not the average. Average group size here is (50*9 + 1)/10 = 451/10 = 45.1, which does look large, but one group has only 1 record. The actual k = min(50, 50, 50, 50, 50, 50, 50, 50, 50, 1) = 1. The dataset is only 1-anonymous, meaning the single individual in the size-1 group is uniquely identifiable to anyone who knows their quasi-identifier values, regardless of how protected the other 450 records are.

**Q5.** A dataset has 5 groups of sizes [40, 40, 40, 19, 1]. Compute N, k, and the uniqueness ratio. If the goal is 20-anonymity, which group(s) fail to meet the threshold?

> **Answer:** N = 40 + 40 + 40 + 19 + 1 = 140. k = min(40, 40, 40, 19, 1) = 1. Uniqueness = 1 / 140 ≈ 0.71%. For 20-anonymity, every group must have at least 20 records; both the group of size 19 and the group of size 1 fail this threshold (19 < 20 and 1 < 20), so the dataset is not 20-anonymous and both groups would need to be generalized, suppressed, or merged with others to meet the threshold.

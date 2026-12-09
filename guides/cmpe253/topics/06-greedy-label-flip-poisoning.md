# Greedy Iterative Label-Flip Poisoning

## Overview

Greedy iterative label-flip poisoning belongs to the attack taxonomy: it is a method for corrupting a model's training data to maximize the damage done at validation time, specifically by flipping the labels of a subset of training points. The outer loop greedily selects which labels to flip, and the inner loop is a full retraining step (batch gradient descent) run once per candidate flip under consideration. Nothing about this algorithm adjusts a single weight or does a cheap, local update; every candidate flip requires training an entirely new model from scratch to see what validation loss results.

This is what makes the algorithm expensive, and expensive in a very specific, structured way. At outer iteration i, there are n - (i-1) unflipped points left to consider, and each one must be tried as a full retrain before the attacker commits to flipping whichever candidate produced the highest validation loss. Because exactly one flip is committed per outer iteration and the flipped point is removed from the candidate pool, the number of retrains per iteration shrinks by exactly one each time: n, then n-1, then n-2, and so on, down to n-k+1 for the k-th and final iteration. Summing that decreasing sequence gives the total retrain cost, n + (n-1) + ... + (n-k+1), which for even modest values of n and k becomes a large number very quickly. For n=1000 and k=10, this comes out to roughly 9,955 full retrains, all to find just 10 labels to flip.

The payoff for this cost is a guarantee that each individual choice is locally greedy-optimal: at the moment it is made, the committed flip is the single best one available given everything decided so far. But greedy is not globally optimal. Because each flip is permanent once committed and the algorithm never revisits or reconsiders an earlier choice in light of later ones, it can miss a better overall combination of k flips that would have required a different, non-greedy sequence of choices. The algorithm trades completeness for tractability: it never finds the exhaustively optimal k-flip poisoning set, since that search is combinatorially much larger, but it finds a reasonable one within a bounded and predictable number of retrains.

## Key Concepts

- **What it does:** Outer loop that greedily selects which training labels to flip to maximize validation loss. Inner loop is a full retraining step (batch gradient descent) for each candidate flip.
- **Procedure:**
  1. Outer iteration i: iterate through all n - (i-1) remaining unflipped points.
  2. For each candidate: flip that point's label, fully retrain from scratch, evaluate validation loss.
  3. Commit the flip that yielded the highest validation loss.
  4. Total retrains = n + (n-1) + ... + (n-k+1), where k is the number of flips.
- **Key weakness:** Greedy is locally optimal per iteration but not globally optimal. Once a flip is committed, it is never revisited.
- **Why it is expensive (the retraining cascade):** This is not like adjusting one weight in a neural network; it is retraining the entire model from scratch for every candidate flip. The cost is guaranteed to find the locally greedy maximum validation loss, but the catch is that greedy is not globally optimal, so a better combination of flips might be missed because earlier flips are never revisited.

## Worked Examples

**Cost example from the source:**

- n = 8 training points, want to poison k = 3 points.
- Outer iteration 1: try 8 flips, 8 retrains.
- Outer iteration 2: try 7 flips, 7 retrains.
- Outer iteration 3: try 6 flips, 6 retrains.
- Total = 8 + 7 + 6 = 21 full retrains.

**Large-scale example from the ELI5 section:**

- n = 1000 training points, k = 10 flips.
- Total retrains = n + (n-1) + ... + (n-k+1) = 1000 + 999 + ... + 991 ~ 9,955 full retrains.

## Practice Questions

**Q1.** You have n = 15 training points and want to poison k = 6 of them using greedy label-flip poisoning. How many total full retrains will be performed?

> **Answer:**
> The retrain counts follow the decreasing sequence starting at n=15 for k=6 terms: 15 + 14 + 13 + 12 + 11 + 10.
> Sum = 15 + 14 + 13 + 12 + 11 + 10 = 75 total retrains.
> Checking against the closed-form formula k*n - k*(k-1)/2 = 6*15 - 6*5/2 = 90 - 15 = 75. This matches.

**Q2.** A dataset has n = 25 points and an attacker wants to poison k = 5 of them. Using the closed-form formula k*n - k*(k-1)/2, compute the total number of retrains, and separately verify it by summing the decreasing sequence.

> **Answer:**
> Formula: k*n - k*(k-1)/2 = 5*25 - 5*4/2 = 125 - 10 = 115.
> Sequence check: outer iterations try 25, 24, 23, 22, 21 candidates respectively.
> Sum = 25 + 24 + 23 + 22 + 21 = 115.
> Both methods agree: 115 total retrains.

**Q3.** For n = 20 points and k = 7 flips, each full retrain takes 2.5 seconds of wall-clock time. What is the total retrain count, and how much total wall-clock time does the attack take?

> **Answer:**
> Retrain count = 20 + 19 + 18 + 17 + 16 + 15 + 14 = 119 retrains.
> Formula check: k*n - k*(k-1)/2 = 7*20 - 7*6/2 = 140 - 21 = 119. Matches.
> Total time = 119 retrains x 2.5 seconds/retrain = 297.5 seconds.

**Q4.** Suppose a defender mistakenly computes the cost of greedy label-flip poisoning as n x k instead of the correct decreasing-sequence formula, for n=8 and k=3 (the source's own cost example). What incorrect value would this mistake produce, and by how much does it understate or overstate the true cost of 21 retrains?

> **Answer:**
> The mistaken calculation: n x k = 8 x 3 = 24.
> The correct value, from the source example, is 21 retrains.
> 24 is greater than 21, so this common mistake overstates the true cost by 24 - 21 = 3 retrains in this case. Note that whether n x k overstates or understates the true cost depends on n and k; the n x k shortcut is simply the wrong formula and should not be relied on, since it only coincidentally lands close to the correct value for some combinations.

**Q5.** An attacker has a compute budget of 2.5 GPU-hours and estimates each full retrain costs 0.05 GPU-hours. They want to poison k = 4 points out of n = 12 total training points. Do they have enough budget to complete the attack?

> **Answer:**
> Retrain count = 12 + 11 + 10 + 9 = 42 retrains.
> Formula check: k*n - k*(k-1)/2 = 4*12 - 4*3/2 = 48 - 6 = 42. Matches.
> Total GPU-hours needed = 42 x 0.05 = 2.1 GPU-hours.
> Since 2.1 GPU-hours is less than the available 2.5 GPU-hour budget, the attacker does have enough budget to complete the attack, with 0.4 GPU-hours to spare.

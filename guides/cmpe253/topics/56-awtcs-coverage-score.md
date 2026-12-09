# AWTCS: ATLAS-Weighted Threat Coverage Score

## Overview

AWTCS is the second novel algorithm in the deck. It estimates what fraction of a risk-weighted threat space a program covers. The deck starts from the observation that teams often cover MITRE ATLAS techniques ad hoc, and it proposes a score that weights each technique category by how prevalent and how severe it is. The aim, in the deck's words, is that "investment follows exposure, not habit."

As with PMRI, the deck labels AWTCS as an original construction. The coverage, prevalence, and severity values in the deck's table are illustrative inputs. The deck does not describe how they were measured, and this topic treats them as given.

## Key Concepts

- **Formula (slide 25).** AWTCS = sum(coverage_i x prevalence_i x severity_i) / sum(prevalence_i x severity_i). The sum runs over the technique categories in the table.
- **Inputs.** Coverage is a fraction from 0 to 1. Prevalence and severity are each on a 1 to 5 scale, as stated in the slide 25 code comments.
- **Weight.** Each category's weight is w_i = prevalence_i x severity_i. Under the 1 to 5 scales, weights run from 1 to 25.
- **Range.** Because each coverage value lies in [0, 1], the score lies in [0, 1]. A coverage of 0.5 means "partially monitored, no automated mitigation yet" (slide 25).
- **Per-category check (slide 32).** The governance table flags an AWTCS below 0.30 on a high-severity row as a reason to prioritize red-teaming budget. The deck does not define "high severity" as a numeric cutoff.
- **Aggregate versus row.** The aggregate can look acceptable while one row is poor. The deck's own point is that the supply-chain row is where the next investment should go.
- **Cross-check (slide 27).** The RMF MEASURE function shows 65% evidence coverage, the lowest of the four functions. The deck argues that TEVV, AWTCS, and RMF evidence converge on the same weak area. That is the deck's interpretation of three numbers it presents together.
- **Scope.** The deck uses five technique categories from the ATLAS space. It does not state how these were selected, and a program that uses AWTCS needs to state its category list.
- **Code issue.** On slide 25, the line `num =` has no right-hand side as printed, so the snippet does not run. The intended expression is `num = sum(t['coverage'] * t['prevalence'] * t['severity'] for t in techniques)`.

## Worked Examples

**Example 1: Aggregate score (slide 26).**

| Category | Prevalence | Severity | Coverage | Weight (p x s) | Covered weight (c x w) |
|-|-|-|-|-|-|
| Prompt injection | 5 | 4 | 0.8 | 20 | 16.0 |
| Model extraction | 3 | 4 | 0.6 | 12 | 7.2 |
| Data poisoning | 2 | 5 | 0.5 | 10 | 5.0 |
| Evasion | 4 | 3 | 0.7 | 12 | 8.4 |
| Supply-chain compromise | 3 | 5 | 0.1 | 15 | 1.5 |

Numerator = 16.0 + 7.2 + 5.0 + 8.4 + 1.5 = 38.1. Denominator = 20 + 12 + 10 + 12 + 15 = 69. AWTCS = 38.1 / 69 = 0.552, reported as 0.55.

**Example 2: Where the uncovered weight sits (derived for this guide).** The uncovered weight for each row is w x (1 - c). Prompt injection: 20 x 0.2 = 4.0. Model extraction: 12 x 0.4 = 4.8. Data poisoning: 10 x 0.5 = 5.0. Evasion: 12 x 0.3 = 3.6. Supply chain: 15 x 0.9 = 13.5. The total is 30.9, which equals the denominator minus the numerator (69 - 38.1). Supply chain holds 13.5 / 30.9 = 43.7% of the uncovered weight, though it has only 15 of 69 points of weight (21.7%).

**Example 3: Counterfactual on the supply-chain row (derived for this guide).** Raising supply-chain coverage from 0.1 to 0.5 adds (0.5 - 0.1) x 15 = 6.0 to the numerator. The new numerator is 44.1, and AWTCS = 44.1 / 69 = 0.639, reported as 0.64. Full coverage (1.0) gives 51.6 / 69 = 0.748, reported as 0.75.

## Practice Questions

**Q1.** Compute the AWTCS for three categories: (prevalence 4, severity 5, coverage 0.2), (prevalence 1, severity 2, coverage 1.0), and (prevalence 3, severity 3, coverage 0.6).

> **Answer:** Weights are 20, 2, and 9. Numerator = 20 x 0.2 + 2 x 1.0 + 9 x 0.6 = 4.0 + 2.0 + 5.4 = 11.4. Denominator = 31. AWTCS = 11.4 / 31 = 0.368, reported as 0.37.

**Q2.** Apply the slide 32 rule (per-category AWTCS below 0.30 on a high-severity row) to the slide 26 table. Identify which rows meet the rule, and state the assumption you need to make about "high severity."

> **Answer:** The rule is a per-category check, and the slide 26 rows have coverage values of 0.8, 0.6, 0.5, 0.7, and 0.1. Only supply-chain compromise (0.1) is below 0.30. The deck does not define a numerical cutoff for "high severity." Supply chain has severity 5, the highest in the table, so it meets the rule under any definition that includes the top severity. Data poisoning also has severity 5 but coverage 0.5, so it does not meet the rule.

**Q3.** Using Example 3, explain what the counterfactual shows about the aggregate score, and why a program should not read the change from 0.55 to 0.64 as a measure of risk reduction.

> **Answer:** Raising one row from 0.1 to 0.5 moves the aggregate by about 0.09. That shows how much one row affects the aggregate, but the score measures coverage weighted by inputs the program chose. It does not measure whether any attack became less likely or less damaging. A reduction in risk requires evidence from monitoring or testing that the added coverage detects or stops the technique.

**Q4.** Explain why the uncovered-weight decomposition in Example 2 can give a different priority from the coverage values alone. Use the data poisoning row and the supply-chain row to make the comparison.

> **Answer:** Data poisoning has coverage 0.5, a moderate gap of 0.5, and uncovered weight 5.0. Supply chain has coverage 0.1, a gap of 0.9, and uncovered weight 13.5. Ranking by coverage alone already puts supply chain first. The decomposition adds information on how much of the total uncovered weight each row holds, which shows that supply chain is responsible for 43.7% of it. A program with a fixed budget can use this share to decide how much of the budget each row should receive.

**Q5.** The slide 25 code computes `den = sum(...)` and then divides by it. State the input condition under which this division fails, and describe a guard the code should include.

> **Answer:** The division fails when the denominator is zero, which happens when every category has prevalence times severity equal to zero. Since the slide's scales are 1 to 5, this requires an input outside the stated ranges or an empty list. A guard should check that the list is non-empty and that the denominator is positive, and raise an error otherwise. The code as printed has no such check.

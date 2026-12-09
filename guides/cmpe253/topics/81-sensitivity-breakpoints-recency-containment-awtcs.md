# Sensitivity Breakpoints: Signal Ageing, Containment Choice, and AWTCS What-If

## Overview

Several slides in the W14 deck (cited below as "slide N") test how a score responds to one input at a time. Those tests answer a practical question: how far an input has to move before the decision changes. This topic covers four of them that topics 50 to 58 do not work through: the signal-ageing sweep (slide 9), the containment breakpoints (slide 15), the AWTCS what-if (slide 28), and two counts that come from the severity grid and the KPI table (slides 12 and 17).

Topic 51 already covers a breakpoint for the feature-flag residual cost (r < 25,500). The breakpoints below are different: a rollback outage duration, a rate-limit attack-continuation probability, and a recency ageing rule.

## Key Concepts

- **Recency rule (slide 9).** Recency = max(0.5, 1 - 0.05 x days). The floor of 0.5 is reached at day 10 and holds after that. The priority score is reliability x relevance x recency (topic 50).
- **Two different age readings in the deck.** Slide 8 uses per-signal recency values: ISAC 0.9 and vendor 0.7. Under the rule, these correspond to ages of 2 and 6 days. Slide 9 plots one common age for all four signals, so its "Day 0" column shows the ISAC report at 12.0 and the vendor note at 12.0, not 10.8 and 8.4. The sweep is a common-age test, not a restatement of the slide 8 scores.
- **Ordering rule.** Recency lies in [0.5, 1.0], a factor of 2. If base score A is more than twice base score B, A ranks above B at any ages, because A x 0.5 is still greater than B x 1.0. Internal regression (base 25) against ISAC (base 12): the ratio is 2.08, so the internal signal ranks first at every age. The margin at the worst case is 12.5 against 12.0. Pairs with equal base scores (ISAC and vendor, both 12) are ordered only by age.
- **Containment cost functions (slides 14 and 15).** Full rollback: 20,000 x h + 500, where h is outage hours. Feature-flag disable: 7,000 (5,000 downtime plus 2,000 residual, slide 14). Rate-limit only: 500 + 60,000 x p, where p is the probability that the attack continues. The 60,000 is the value implied by the deck's stated assumption (residual = p x 60,000) and its $30,000 at p = 0.5. The deck does not give a source for 60,000.
- **Breakpoints.** The rollback outage h* solves 20,000 h + 500 = 7,000, giving h* = 0.325 hours, or 19.5 minutes. The rate-limit probability p* solves 500 + 60,000 p = 7,000, giving p* = 10.8%. The deck's "under 20 minutes" rounds 19.5 up.
- **AWTCS headroom (slide 28).** Headroom_i = (1 - coverage_i) x weight_i / 69, where weight = prevalence x severity and the total weight is 69. The headroom values sum to (69 - 38.1) / 69 = 0.448. Topic 56 Example 2 gives the same ranking as uncovered weight divided by 69.
- **Cost assumption in the what-if.** Slide 28 ranks categories by headroom, which assumes that one unit of coverage costs the same in every category. The deck states no cost figures, so the ranking holds only under that assumption.
- **Severity grid counts (slide 12).** Of 25 cells, 12 fall in the monitor band (1 to 6), 7 in review (7 to 14), and 6 in escalate (15 to 25). That is 48%, 28%, and 24%. A score of 15 or more requires both factors to be at least 3, because the largest product with a factor of 1 or 2 is 2 x 5 = 10. This is a property of the threshold, not a separate rule.
- **Correlation on five points (slide 17).** The reported r = 0.99 for TTC against MTTR is r = 0.994 on five incidents. For n = 5, a Fisher-transform interval is wide, about 0.91 to 1.00 (approximate). The deck says to treat the value as a hint, and that is the right reading.

### ELI5

Each score can be pushed up or down by one input. A breakpoint is the value of that input where the choice flips. Knowing the breakpoint tells a responder how much slack the decision has. For the containment choice, the rollback has to finish in under about 20 minutes to beat the feature flag, and the rate limit has to face an attacker who keeps going with less than about a 11% chance.

## Worked Examples

**Example 1: Recency across ages (derived from the rule on slide 9).**

| Age (days) | Recency | Internal (25) | ISAC (12) | Vendor (12) | Anonymous (3) |
|-|-|-|-|-|-|
| 0 | 1.00 | 25.0 | 12.0 | 12.0 | 3.0 |
| 2 | 0.90 | 22.5 | 10.8 | 10.8 | 2.7 |
| 5 | 0.75 | 18.75 | 9.0 | 9.0 | 2.25 |
| 6 | 0.70 | 17.5 | 8.4 | 8.4 | 2.1 |
| 10 and later | 0.50 | 12.5 | 6.0 | 6.0 | 1.5 |

The table matches the slide 9 chart labels, rounded to one decimal place as the slide does.

**Example 2: The 2x ordering rule.** Internal (25) over ISAC (12): 25 / 12 = 2.08 > 2, so the internal signal ranks first at every age pair. The most adverse pair is internal at day 10 (12.5) against ISAC at day 0 (12.0). The 0.5 margin is the deck's "at its oldest the internal signal (12.5) still beats the freshest ISAC report (12.0)."

**Example 3: Rollback breakpoint.** Rollback total = 20,000 h + 500. Set equal to 7,000: h = 6,500 / 20,000 = 0.325 hours = 19.5 minutes. At 19.5 minutes the two options tie. Below that outage the rollback is cheaper. The deck's chart points agree: 0.5 h gives 10,500, 1 h gives 20,500, and 2 h gives 40,500.

**Example 4: Rate-limit breakpoint.** Rate-limit total = 500 + 60,000 p. Set equal to 7,000: p = 6,500 / 60,000 = 0.1083, or 10.8%. At p = 0.5 the total is 30,500, matching slide 14.

**Example 5: Rollback versus rate limit at p = 0.5.** The rate-limit total is 30,500. Rollback costs 20,000 h + 500, which is below 30,500 when h < 1.5 hours. The flag is cheaper than both above 19.5 minutes, so the ordering among the three options changes with h and p.

**Example 6: AWTCS headroom and what-if (slide 28).**

| Category | Weight | Coverage | Headroom = (1 - c) x w / 69 |
|-|-|-|-|
| Supply-chain compromise | 15 | 0.1 | 0.196 |
| Data poisoning | 10 | 0.5 | 0.072 |
| Model extraction | 12 | 0.6 | 0.070 |
| Prompt injection | 20 | 0.8 | 0.058 |
| Evasion | 12 | 0.7 | 0.052 |

What-if checks: raising supply chain to 0.6 gives 45.6 / 69 = 0.66. Raising prompt injection to 0.9 gives 40.1 / 69 = 0.58. Both values match slide 28.

Per unit of coverage, prompt injection adds more AWTCS (20 / 69 = 0.29) than supply chain (15 / 69 = 0.22). Supply chain ranks first in headroom because its coverage is lowest. The ranking holds only if the next unit of coverage costs the same in each category.

**Example 7: Severity grid counts.** Monitor cells (score 1 to 6): 12. Review (7 to 14): 7. Escalate (15 to 25): 6. Total 25. Percentages: 48%, 28%, 24%. The escalate band requires both factors at least 3, since 2 x 5 = 10 is the largest product with a factor of 2 or less.

**Example 8: Correlation with n = 5.** Recomputed r(TTC, MTTR) = 0.994. r(TTD, TTC) = 0.46 and r(TTD, MTTR) = 0.54. The approximate 95% interval for r(TTC, MTTR) from the Fisher transform is about 0.91 to 1.00, but with three degrees of freedom that interval is only a rough guide.

## Practice Questions

**Q1.** Compute the priority score for a signal with reliability 4, relevance 4, and age 8 days, using the slide 9 recency rule. A fresh vendor note (base 12, recency 1.0) is the comparison. At what age does this signal first score below 12?

> **Answer:** Recency = max(0.5, 1 - 0.05 x 8) = max(0.5, 0.6) = 0.6. Score = 4 x 4 x 0.6 = 9.6. The score is 16 x r. It equals 12 when r = 0.75, which is age 5 days, and falls below 12 from day 6 onward (day 6 gives 16 x 0.7 = 11.2).

**Q2.** Two signals have base scores 24 and 12. Explain whether the 24 signal always ranks first, and identify the one age combination where the ranking ties.

> **Answer:** The ratio is 2, which is the largest possible recency ratio (1.0 / 0.5). The 24 signal at recency 0.5 scores 12.0 and the 12 signal at recency 1.0 scores 12.0. These tie. For any other age pair the 24 signal ranks first. A ratio strictly greater than 2 gives a strict ranking at every age.

**Q3.** Find the containment breakpoints for an outage of 45 minutes and an attack that continues with probability 0.15. Use the slide 14 and 15 costs. Say which option is cheapest at these values.

> **Answer:** Rollback at 0.75 hours costs 20,000 x 0.75 + 500 = 15,500. Feature flag costs 7,000. Rate limit costs 500 + 60,000 x 0.15 = 9,500. The flag is cheapest at 7,000. The rollback breakpoint is 19.5 minutes and the rate-limit breakpoint is 10.8%, and both inputs are beyond their breakpoints, so the flag wins.

**Q4.** Slide 28 ranks categories by AWTCS headroom and recommends the top one for the next dollar. State the assumption this recommendation needs and give one piece of evidence a program would need before acting on it.

> **Answer:** The ranking assumes that a unit of coverage costs the same in every category. The deck gives no cost data. Supply chain has the largest headroom (0.196), but if closing its gap costs ten times as much per coverage point as prompt injection, the cost-adjusted ranking changes. The evidence needed is a cost per coverage point for each category, from vendor quotes, staff hours, or past projects.

**Q5.** The slide 12 grid puts 6 of 25 cells in the escalate band. State how many cells would be escalated if the escalate threshold were lowered to 12, and say what the result shows about the threshold choice. Explain whether the "both factors at least 3" statement is a rule or a consequence.

> **Answer:** Cells with products of 12 or more, as (impact, likelihood): 12 at (3,4) and (4,3); 15 at (3,5) and (5,3); 16 at (4,4); 20 at (4,5) and (5,4); 25 at (5,5). That is 8 cells, against the 6 escalated at threshold 15. Lowering the threshold to 12 adds the two cells with product 12. The "both at least 3" property still holds at 12, because the largest product with a factor of 1 or 2 is 10. It fails at a threshold of 10 or lower, where (2,5) and (5,2) would escalate on one high factor. The property is therefore a consequence of the threshold, and it depends on the threshold value.

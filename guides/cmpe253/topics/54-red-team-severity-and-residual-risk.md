# Red-Team Finding Severity and Residual Risk

## Overview

A red-team exercise produces findings, and a program has to decide which findings to fix first and whether a proposed mitigation is enough to release. The deck handles both questions with two formulas. The Finding Severity Score (FSS) ranks findings by impact, exploitability, and blast radius. Residual risk estimates what remains after a mitigation, using the pre-mitigation FSS and an estimated mitigation efficacy. The deck applies these to three findings: a system-prompt leak (F1), a model extraction attempt (F2), and a jailbreak that bypasses a fraud check (F3).

The FSS and residual-risk formulas are deck definitions. Each factor is a judgment the red team assigns, and the mitigation efficacy is an estimate. The arithmetic is straightforward, so most of the learning is in what each input means.

## Key Concepts

- **FSS (slide 20).** FSS = Impact (1 to 5) x Exploitability (1 to 5) x Blast radius (1.0 to 2.0). Under these ranges the maximum is 5 x 5 x 2.0 = 50.0 and the minimum is 1 x 1 x 1.0 = 1.0. The maximum of 50 is the scale value that the PMRI demo uses as `max_risk` (topic 55).
- **Impact.** The deck's F3 row scores impact 5 for a jailbreak that bypasses a financial safety control.
- **Exploitability.** The deck explains F2's low exploitability (2) by the need for many repeated queries against a rate-limited endpoint.
- **Blast radius.** The deck scores F3 at 1.8 because the bypass "affects every user of that flow."
- **Residual risk (slide 22).** Residual risk = pre-mitigation risk x (1 - mitigation efficacy). The deck uses the FSS as the pre-mitigation risk.
- **Acceptance threshold.** Slide 22 describes 7.0 as the "acceptable-residual-risk threshold." Slide 32 sets the governance rule as: residual risk above 7.0 blocks release until mitigated.
- **Efficacy.** The F3 mitigation (output filtering with a secondary classifier check) has an estimated efficacy of 80%. The deck labels this as an estimate. The slides give no measurement of the efficacy.
- **Limit of the formula.** Residual risk scales the pre-mitigation score by a fixed fraction. The formula does not model an attacker who adapts to the filter, nor a new attack path that the mitigation creates.

## Worked Examples

**Example 1: FSS for the three findings (slides 20 and 21).**

| Finding | Impact | Exploitability | Blast radius | FSS |
|-|-|-|-|-|
| F1: prompt injection leaks system prompt | 3 | 4 | 1.2 | 3 x 4 x 1.2 = 14.4 |
| F2: model extraction via repeated querying | 4 | 2 | 1.0 | 4 x 2 x 1.0 = 8.0 |
| F3: jailbreak bypasses fraud check | 5 | 3 | 1.8 | 5 x 3 x 1.8 = 27.0 |

Ranking: F3 (27.0), F1 (14.4), F2 (8.0). The slide 21 code produces the same order.

F3 scores 27.0 / 14.4 = 1.875 times F1, which the deck describes as "nearly double." F2 has the highest raw impact (4 against F1's 3), but its lowest score comes from exploitability.

**Example 2: Residual risk for F3 (slide 22).** Residual = 27.0 x (1 - 0.80) = 27.0 x 0.20 = 5.4. Since 5.4 < 7.0, the deck treats the mitigation as sufficient to proceed, pending the verification plan.

**Example 3: Efficacy thresholds (derived for this guide, not on the slides).**

- F3 to meet the 7.0 limit: 27.0 x (1 - e) <= 7.0, so 1 - e <= 0.259, so e >= 0.741. Efficacy of at least 74.1% is needed.
- F2 at no mitigation: 8.0 > 7.0, so the finding blocks release. To meet the limit: 8.0 x (1 - e) <= 7.0, so e >= 0.125. Efficacy of at least 12.5% is needed.
- F1 at 80% efficacy: 14.4 x 0.20 = 2.88, which is under 7.0.

## Practice Questions

**Q1.** A new finding has impact 2, exploitability 5, and blast radius 1.5. Compute its FSS and state whether it ranks above or below F1.

> **Answer:** FSS = 2 x 5 x 1.5 = 15.0. This is above F1 (14.4) and below F3 (27.0). The ranking is F3, new finding, F1, F2.

**Q2.** The F3 mitigation is tested and its efficacy turns out to be 60%, not 80%. Compute the residual risk, state whether it passes the slide 32 rule, and calculate the minimum efficacy that would pass.

> **Answer:** Residual = 27.0 x 0.40 = 10.8. Since 10.8 > 7.0, the slide 32 rule blocks release until the finding is mitigated further. The minimum efficacy is 74.1%, from 27.0 x (1 - e) <= 7.0.

**Q3.** The PMRI demo uses `max_risk = 50`. Show how 50 follows from the FSS ranges, and explain what would change if the blast radius range were 1.0 to 3.0.

> **Answer:** Maximum FSS = 5 x 5 x 2.0 = 50.0, so 50 is the largest FSS under the stated ranges. If the blast radius range were 1.0 to 3.0, the maximum would be 5 x 5 x 3.0 = 75.0. The PMRI safety component would then need `max_risk = 75` to keep the same scale, otherwise a 75-point residual would be scored as an overflow.

**Q4.** Slide 20 says F2 has the highest raw impact but the lowest score. Using the FSS formula, state which single factor change would raise F2's score the most in absolute terms within the stated ranges, and explain why this matters for prioritizing mitigations.

> **Answer:** F2 is impact 4, exploitability 2, blast radius 1.0. Raising exploitability to its maximum of 5 gives 4 x 5 x 1.0 = 20.0. Raising blast radius to 2.0 gives 4 x 2 x 2.0 = 16.0. Raising impact to 5 gives 5 x 2 x 1.0 = 10.0. Within the ranges, exploitability has the largest effect for F2. The point is that a mitigation that reduces exploitability (for example, rate limiting) and one that reduces impact are not equivalent in the formula, so a program should record which factor each mitigation changes.

**Q5.** The residual formula treats mitigation efficacy as a fraction that applies uniformly to the FSS. Describe one situation in which this assumption would understate the residual risk, and state what the verification plan on slide 22 should contain to test it.

> **Answer:** If the mitigation is an output filter, an attacker who learns the filter's pattern can craft inputs that pass it. The measured efficacy against known attacks would then overstate the efficacy against adaptive attacks, so the residual is understated. The verification plan should include follow-up tests that use adaptive or varied attack inputs, monitoring signals for filter bypass, and release or rollback criteria tied to those results. The deck lists these categories but does not specify the test set.

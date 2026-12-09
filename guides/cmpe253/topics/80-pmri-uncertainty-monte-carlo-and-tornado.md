# PMRI Uncertainty: Monte Carlo Go Probability and Input Sensitivity

## Overview

Topic 55 covers the deterministic PMRI calculation: 0.40 x TEVV + 0.35 x (100 - RiskNorm) + 0.25 x KPI health, which gives 83.52 for SentraCorp. Slide 26 of the W14 deck (cited below as "slide N") asks a different question: how sure is the "Go"? It treats the three inputs as uncertain and reports how often the PMRI stays at or above the commercial gate of 80. Slide 25 gives a one-at-a-time sensitivity check of the same formula, and slide 25 also reports an equal-weights variant.

PMRI is a deck-defined construction. The deck states that it is an original construction from the companion deck and not a published method (slide 23). The results below describe the deck's model. They say nothing about whether PMRI predicts incidents.

## Key Concepts

- **Formula (slide 23).** PMRI = 0.40 x TEVV + 0.35 x (100 - RiskNorm) + 0.25 x KPI health, with RiskNorm = residual / 50 x 100 and 50 equal to the maximum FSS (topic 54).
- **Residual used in the formula.** Slide 24 uses a residual of 5.4, which is F3's residual after an 80% efficacy mitigation (topic 54). The deck does not say how the residuals of F1 (14.4 before mitigation) and F2 (8.0) enter PMRI, if at all. Example 1 uses the deck's single residual.
- **Simulation inputs (slide 26).** TEVV ~ Normal(79.5, 3). Efficacy ~ Uniform(70%, 90%). KPI health ~ Normal(82, 4). The run uses 10,000 draws with all three inputs varying together.
- **Reported results (slide 26).** 97.0% of runs clear 80. The 90% interval is 80.4 to 86.7, with mean 83.5 and standard deviation 1.9. 0.01% of runs reach the government gate of 90.
- **Reduced form.** Substituting the efficacy gives residual = 27.0 x (1 - e), RiskNorm = 54 x (1 - e), and safety = 100 - 54 x (1 - e). The PMRI is then a linear function of TEVV, KPI, and efficacy: PMRI = 35 + 0.40 TEVV + 0.25 KPI - 18.9 x (1 - e). The coefficient 18.9 is 0.35 x 54.
- **Exact probability.** Because the PMRI is linear in three independent inputs, it is normal given efficacy. Averaging that normal probability over the uniform efficacy gives the exact go probability under the stated model. This is a numerical integral, not a simulation.
- **Variance decomposition.** The variance of PMRI has three additive parts: TEVV 0.40^2 x 3^2 = 1.44, KPI 0.25^2 x 4^2 = 1.00, and efficacy 18.9^2 x (0.20^2 / 12) = 1.19. The total is 3.63, so the standard deviation is 1.91 (the deck's 1.9).
- **Sensitivity ranking depends on chosen ranges.** The slide 25 tornado uses TEVV +/- 5, KPI +/- 5, and efficacy 70% to 90%. The swings are not comparable as uncertainty measures, because each range was chosen by the analyst. The ranking changes if a different range is chosen. The variance shares above are based on the simulation's own input spreads.
- **Pitfall: the 10,000-run estimate.** A probability near 97% estimated from 10,000 runs has standard error about 0.18 percentage points. The deck's 97.0% and the exact 96.8% differ by less than one standard error.
- **Pitfall: unbounded inputs.** A Normal TEVV can exceed 100 and a Normal KPI can exceed 100 in principle. The inputs are also independent by assumption. Neither assumption is justified in the deck.

### ELI5

The PMRI is a weighted average of three scores that each carry some uncertainty. Average the three uncertain scores together and most runs still land above 80, but the margin is about two points, and the government bar of 90 sits far above the typical result.

## Worked Examples

**Example 1: Mean PMRI from the reduced form.**

PMRI = 0.40 x 79.5 + 0.25 x 82 + 0.35 x (100 - 54 x (1 - 0.80))
= 31.80 + 20.50 + 0.35 x 89.2
= 31.80 + 20.50 + 31.22
= 83.52

The mean of the efficacy is 0.80, so the mean PMRI equals the deterministic value in topic 55.

**Example 2: Variance decomposition.**

| Input | Coefficient | Input sd | Contribution to variance | Share |
|-|-|-|-|-|
| TEVV | 0.40 | 3 | 1.44 | 39.7% |
| Efficacy | 18.9 (per unit efficacy) | Uniform width 0.20, sd 0.0577 | 1.19 | 32.8% |
| KPI health | 0.25 | 4 | 1.00 | 27.5% |
| Total | | | 3.63 | 100% |

The standard deviation is sqrt(3.63) = 1.91. The efficacy term has sd 18.9 x 0.0577 = 1.09 points, close to the TEVV term at 1.20 points.

**Example 3: Probability of clearing the commercial gate.**

Given efficacy e, PMRI is normal with mean 87.3 - 18.9 x (1 - e) and sd 1.56 (the TEVV and KPI parts together, sqrt(1.44 + 1.00)). Averaging the probability P(PMRI >= 80) over e uniform on [0.70, 0.90] gives:

- Exact under the stated model: 96.84%.
- Independent Monte Carlo of 1,000,000 runs (seed 42, this guide's run): 96.83%.
- Deck, 10,000 runs: 97.0%.

The deck's value is within one standard error (0.18 points) of the exact value.

**Example 4: Probability of reaching the government gate.**

P(PMRI >= 90) = 0.020% under the stated model. The expected count in 10,000 runs is about 2. The deck's 0.01% corresponds to one run. The difference is sampling noise. The conclusion is the same: the government gate is almost never reached with these inputs, because the mean is 6.5 points below it and the sd is 1.9.

**Example 5: The 90% interval.**

Exact 5th and 95th percentiles: 80.39 and 86.66. The deck reports 80.4 and 86.7.

**Example 6: One-at-a-time swings (slide 25, base 83.52).**

| Input change | Low | High | Swing |
|-|-|-|-|
| TEVV +/- 5 | 81.52 | 85.52 | 4.00 |
| Efficacy 70% to 90% | 81.63 | 85.41 | 3.78 |
| KPI health +/- 5 | 82.27 | 84.77 | 2.50 |

The swing for TEVV is 0.40 x 10. The swing for KPI is 0.25 x 10. Both are linear, so the ranking follows from the coefficients and the chosen ranges. The tornado's +/- 5 for TEVV is about 1.7 times the simulated sd of 3, and its +/- 5 for KPI is about 1.25 times the simulated sd of 4. The tornado and the variance shares therefore rank the inputs on different scales.

**Example 7: Equal weights (slide 25).** With weights 1/3 each and the same inputs: (79.5 + 89.2 + 82) / 3 = 83.57. The change from 83.52 is 0.05, so the weights in topic 55 matter little for this release decision.

**Example 8: Input width sensitivity (derived for this guide, not on the slides).** Keep the means and the efficacy range, and change the spreads:

| TEVV sd | KPI sd | P(PMRI >= 80) |
|-|-|-|
| 3 (deck) | 4 (deck) | 96.8% |
| 6 | 4 | 89.4% |
| 3 | 8 | 91.4% |
| 6 | 8 | 85.6% |

The go probability is sensitive to the spread assumptions. The deck does not justify sd 3 for TEVV or sd 4 for KPI health.

## Practice Questions

**Q1.** Derive the reduced form of the PMRI as a function of TEVV, KPI health, and efficacy, and verify that it gives 83.52 at the slide 24 inputs.

> **Answer:** With residual = 27.0 x (1 - e), RiskNorm = 27.0 x (1 - e) / 50 x 100 = 54 x (1 - e). Safety = 100 - 54 x (1 - e). PMRI = 0.40 TEVV + 0.35 (100 - 54 (1 - e)) + 0.25 KPI = 35 + 0.40 TEVV + 0.25 KPI - 18.9 (1 - e). At TEVV 79.5, KPI 82, and e = 0.80: 35 + 31.8 + 20.5 - 3.78 = 83.52.

**Q2.** Compute the variance contribution of each input in the slide 26 model and state which input contributes the most. Explain why the answer would change if the efficacy range were widened to 50% to 100%.

> **Answer:** TEVV: 0.40^2 x 3^2 = 1.44. KPI: 0.25^2 x 4^2 = 1.00. Efficacy: 18.9^2 x (0.20^2 / 12) = 1.19. TEVV contributes the most (39.7%). With efficacy uniform on [0.50, 1.00], the width is 0.50 and the efficacy variance is 18.9^2 x (0.5^2 / 12) = 7.44, which is far larger than the other two. Efficacy would then dominate, which shows that the ranking depends on the input ranges the analyst chooses.

**Q3.** Compute the probability that PMRI is at least 80 if TEVV has sd 6 instead of 3, with KPI sd 4 and efficacy as stated. Explain what the answer shows about the deck's 97.0%.

> **Answer:** The PMRI sd becomes sqrt((0.40 x 6)^2 + 1.00 + 1.19) = sqrt(5.76 + 1.00 + 1.19) = sqrt(7.95) = 2.82 points. Averaging over efficacy gives about 89.4%. The 97.0% depends on the assumed TEVV spread of 3. A larger but still plausible spread lowers the go probability by about 7 points, so the deck's headline number is a statement about its assumed inputs, not a fact about the program.

**Q4.** The deck's residual term uses only F3's residual of 5.4. Explain why this choice matters for the PMRI result, and state what a program would need to specify before computing PMRI from several findings.

> **Answer:** F1 has a residual of 14.4 before mitigation, and F2 has 8.0. If either residual enters the safety term, RiskNorm rises and safety falls. For example, using the unmitigated F1 residual of 14.4 would give RiskNorm 28.8 and safety 71.2, which lowers PMRI by 0.35 x 18.0 = 6.3 points to about 77. A program must specify whether the safety term uses the maximum residual, the sum, or the top finding only. The deck does not state its choice.

**Q5.** A slide shows a 97.0% go probability from 10,000 runs. Compute the standard error and the 95% interval for that estimate, and state the statement a reader can make from it.

> **Answer:** SE = sqrt(0.97 x 0.03 / 10,000) = 0.17 percentage points. A 95% interval is about 97.0 +/- 0.34, so 96.7% to 97.3%. The exact value under the stated model, 96.8%, falls inside this interval. A reader can state that the simulation supports a go probability near 97% under the stated input distributions. The reader cannot treat 97.0 as a precise value, and the answer depends on the input spreads, as Example 8 shows.

# PMRI: Program Maturity and Readiness Index

## Overview

PMRI is a single release-gate number defined in this deck. It combines three reports that leaders otherwise read separately: the TEVV composite (topic 53), the residual risk from red teaming (topic 54), and KPI health (topic 52). The deck's motivation is that leaders must otherwise combine three disconnected reports in their heads before a release decision. PMRI gives one number with a go, conditional go, or no-go label.

The deck labels PMRI as "novel, proposed in this deck" and states that it is an original construction, not a published method. Nothing here supports a claim that PMRI predicts incidents or has been validated against outcomes. Its weights are design choices, and the deck gives no evidence for them. Treat PMRI as a reporting structure whose inputs and weights need justification by the program that uses it.

## Key Concepts

- **Formula (slide 23).** PMRI = 0.40 x TEVV + 0.35 x (100 - RiskNorm) + 0.25 x KPI_Health. The weights sum to 1.00.
- **TEVV term.** The TEVV composite from slide 17, already on a 0 to 100 scale.
- **Safety term.** RiskNorm = residual_risk / max_risk x 100. Safety = 100 - RiskNorm. The deck uses max_risk = 50, the maximum FSS (topic 54). The residual value from slide 22 is rescaled to 0 to 100 before inversion.
- **KPI health term.** Slide 23 says KPI health is already a 0 to 100 score. Slide 24 says the value 82 is "derived from Slide 13 metrics vs. targets." The deck does not show the mapping from the KPI values to the 82, so the number is not reproducible from the slides.
- **Gate labels (code on slide 23).** Score >= 80: go. Score >= 60: conditional go. Otherwise no-go. The code rounds the score to one decimal place.
- **Tier thresholds (slide 30 and the slide 31 code).** Commercial deployment: PMRI >= 80. Government or critical-infrastructure deployment: PMRI >= 90. The slide 31 code uses `90 if deployment_tier == 'government' else 80`.
- **Clamping.** The code does not clip RiskNorm. A residual above max_risk gives a negative safety term.
- **Weakest-pillar rule (slides 23 and 24).** The deck states that PMRI is "a release gate, not a replacement for judgment." A low weakest-pillar flag must still surface, even when the composite clears the threshold.

## Worked Examples

**Example 1: Slide 24 release decision.**

- TEVV = 79.5 (slide 17)
- Residual = 5.4, so RiskNorm = 5.4 / 50 x 100 = 10.8, and safety = 89.2
- KPI health = 82 (given on slide 24)

PMRI = 0.40 x 79.5 + 0.35 x 89.2 + 0.25 x 82
= 31.80 + 31.22 + 20.50
= 83.52, reported as 83.5.

Gate: 83.5 >= 80, so go for a commercial deployment. Government tier: 83.5 < 90, so not cleared. The slide 30 scenario makes the same point.

**Example 2: Ceiling under the Scenario 3 inputs (derived for this guide).** Keep TEVV at 79.5 and safety at 89.2, and set KPI health to its maximum of 100. PMRI = 31.80 + 31.22 + 25.00 = 88.02. This is below 90, so no KPI value can clear the government threshold with these TEVV and residual inputs. The gate can be cleared only by raising TEVV or lowering residual risk.

**Example 3: Required TEVV for the government gate (derived).** Keep KPI health at 82 and safety at 89.2. Then 0.40 x TEVV + 31.22 + 20.50 >= 90, which gives 0.40 x TEVV >= 38.28, so TEVV >= 95.7. The TEVV composite would need to rise from 79.5 to 95.7.

**Example 4: Safety sensitivity (derived).** If the residual rose to exactly the 7.0 threshold, RiskNorm = 7.0 / 50 x 100 = 14.0 and safety = 86.0. PMRI = 31.80 + 0.35 x 86.0 + 20.50 = 31.80 + 30.10 + 20.50 = 82.40. The gate would still be go, but the margin would shrink from 3.5 to 2.4 points.

**Example 5: Code trace.** `pmri(79.5, 5.4, 50, 82)` returns `{'pmri': 83.5, 'gate': 'go'}`.

## Practice Questions

**Q1.** A program has TEVV 85, residual risk 10 (max_risk 50), and KPI health 70. Compute the PMRI and the gate label.

> **Answer:** RiskNorm = 10 / 50 x 100 = 20. Safety = 80. PMRI = 0.40 x 85 + 0.35 x 80 + 0.25 x 70 = 34.0 + 28.0 + 17.5 = 79.5. The gate is conditional go, because 79.5 is below 80 and at least 60.

**Q2.** Using Example 3, state the TEVV composite required for the government gate if KPI health falls to 70. Compare the result with the value required when KPI health is 82.

> **Answer:** With KPI 70, 0.25 x 70 = 17.5. Then 0.40 x TEVV >= 90 - 31.22 - 17.50 = 41.28, so TEVV >= 103.2. This is above 100, so no TEVV score can clear the government gate with KPI 70 and safety 89.2. With KPI 82, the required TEVV is 95.7. Lower KPI health raises the TEVV requirement, and at this safety level it makes the government gate unreachable.

**Q3.** The weights 0.40, 0.35, and 0.25 are design choices. Describe how a program could test whether its conclusions depend on the weights, and state what the deck provides as evidence for the weights.

> **Answer:** The program can recompute PMRI across a grid of weight sets that still sum to 1.00 and check whether the gate label changes for its real release history. If the label changes for plausible weights, the gate depends on the weighting and the program should report that. The deck provides no evidence for the chosen weights. It states that PMRI is original to the deck and gives no validation against outcomes.

**Q4.** Slide 24 says a score of 83.5 is "go, but flagged" because validation is weak. Explain what the release note should require, and why the weakest-pillar flag cannot be dropped once the gate passes.

> **Answer:** The release note should require human-in-the-loop monitoring during the first rollout window, since validation (65) is the weak pillar. The flag stays because PMRI averages the pillars. A composite can pass while one pillar is far below the others, and the gate result alone does not show which pillar needs work or what evidence is missing.

**Q5.** The slide 23 code does not clip RiskNorm. Compute the safety term and the PMRI contribution from the safety component if the residual is 60 and max_risk is 50, and explain why this is a problem.

> **Answer:** RiskNorm = 60 / 50 x 100 = 120. Safety = 100 - 120 = -20. The safety contribution is 0.35 x (-20) = -7.0. A residual above the maximum has no defined meaning on the 0 to 100 scale, and the formula pushes PMRI below the value it would have with a residual of zero. The program should either cap RiskNorm at 100 or reject residual values above max_risk as an input error.

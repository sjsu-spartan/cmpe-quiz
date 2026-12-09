# Government Gate Paths and Sector Use Cases

## Overview

Slides 32 and 33 of the W14 deck (cited below as "slide N") apply the PMRI gate to a government deployment and to five sectors. The government case asks what it takes to move the SentraCorp fraud model from a PMRI of 83.5 to the government gate of 90. Slide 32 lists three paths and solves for the TEVV composite each path needs. Slide 33 maps the deck's scoring method to five sectors, each with its own gate.

Topic 55 already covers the single-path solution (TEVV 95.7) and the ceiling under current inputs. This topic covers the other two paths, tests the slide 32 claim that improving validation is unavoidable, and checks the takeaway on slide 39 that TEVV "must pass 86." It also records how the sector mapping is built.

## Key Concepts

- **Formula (slide 23, deck-defined).** PMRI = 0.40 x TEVV + 0.35 x Safety + 0.25 x KPI, with Safety = 100 - RiskNorm. Solving for TEVV at a target of 90: TEVV needed = (90 - 0.35 x Safety - 0.25 x KPI) / 0.40 (slide 32).
- **Composite arithmetic (slide 20).** The TEVV composite is the mean of four pillar scores, each on a 0 to 100 scale. Each pillar score is its checklist completion times 100. Testing is 20 items (5 points each), Evaluation is 50 items (2 points each), and Verification and Validation are 20 items each (5 points each).
- **Ceiling with validation fixed.** If Validation stays at 65 and the other three pillars reach 100, the composite is (100 + 100 + 100 + 65) / 4 = 91.25. Any target above 91.25 composite needs Validation to rise.
- **Path 1: raise TEVV only (slide 32).** Safety 89.2 and KPI 82 stay fixed. TEVV needed 95.7. This is above the 91.25 ceiling, so Validation must rise.
- **Path 2: KPI to 95 plus TEVV (slide 32).** Safety 89.2 and KPI 95. TEVV needed 87.6.
- **Path 3: zero residual plus TEVV (slide 32).** Safety 100 (residual 0) and KPI 82. TEVV needed 86.25, which the slide rounds to 86.3.
- **Slide 32 claim.** "Every path needs TEVV above 86, so improving Validation is unavoidable." The first half is true for the three paths listed. The second half is true only for Path 1, as Examples 2 to 4 show.
- **Slide 39 takeaway 6.** "Government needs PMRI 90, so TEVV must pass 86." The 86 comes from Path 3, which assumes zero residual risk. With the residual of 5.4 that the deck uses today, the required TEVV is 95.7.
- **Two gate mechanisms.** The PMRI labels on slide 23 (80 go, 60 to 79 conditional, below 60 no-go) and the tier threshold on slide 31 (90 for government) are separate. A PMRI of 85 is labelled "Go" by slide 23 and is not cleared for a government tier. Slide 34 describes that case as "No-go / conditions". The label depends on which rule is applied.
- **Sector mapping (slide 33).** Five sectors, each with an example system, a threat, a gate (80 or 90), and a "key number." The deck calls the mapping illustrative. The 80 and 90 gates come from the companion deck, and the deck gives no measured basis for assigning a sector to a gate.
- **Open question from the deck (slide 38, question 6).** "Should healthcare use the commercial gate (80) or the government gate (90)?" The deck does not answer it.

### ELI5

The government bar needs a TEVV composite between about 86 and 96, depending on how much of the gap the other two numbers close. Under today's residual risk, the highest of those requirements (96) needs the weakest pillar to move, because the other three pillars cannot reach it alone. The lower requirements can be met by work on Testing and Evaluation, or by raising KPI health and lowering residual risk.

## Worked Examples

**Example 1: TEVV needed for each path (slide 32, verified).**

| Path | Safety | KPI | TEVV needed | Check: PMRI |
|-|-|-|-|-|
| Today (reference) | 89.2 | 82 | n/a (PMRI 83.52) | 83.5, fails |
| 1. Raise TEVV only | 89.2 | 82 | (90 - 31.22 - 20.50) / 0.40 = 95.7 | 0.40 x 95.7 + 31.22 + 20.50 = 90.0 |
| 2. KPI 95 plus TEVV | 89.2 | 95 | (90 - 31.22 - 23.75) / 0.40 = 87.6 | 0.40 x 87.6 + 31.22 + 23.75 = 90.0 |
| 3. Zero residual plus TEVV | 100 | 82 | (90 - 35.00 - 20.50) / 0.40 = 86.25 | 0.40 x 86.25 + 35.00 + 20.50 = 90.0 |

**Example 2: Path 1 is not reachable with Validation at 65.** The composite is the mean of four pillars, so a composite of 95.7 needs a pillar sum of 382.8. The other three pillars can add at most 300, so Validation must be at least 82.8. Equivalently, with Validation at 65 the composite cannot exceed 91.25. Path 1 therefore requires Validation to rise, as slide 32 states.

**Example 3: Path 2 is reachable with Validation at 65.** Required pillar sum = 4 x 87.6 = 350.4. With Validation at 65, the other three must sum to 285.4. Today they sum to 253 (Testing 85, Evaluation 78, Verification 90), a gap of 32.4 points. One set of changes: Testing to 20 of 20 (+15 points, 3 items), and Evaluation to 48 of 50 (+18 points, 9 items). The other three sum to 286, and the composite is (286 + 65) / 4 = 87.75. PMRI = 0.40 x 87.75 + 31.22 + 23.75 = 90.07. Validation is unchanged.

**Example 4: Path 3 is reachable with Validation at 65.** Required pillar sum = 4 x 86.25 = 345. With Validation at 65, the other three must sum to 280, a gap of 27 points. One set of changes: Testing to 20 of 20 (+15 points, 3 items), and Evaluation to 45 of 50 (+12 points, 6 items). The composite is (100 + 90 + 90 + 65) / 4 = 86.25 and PMRI = 90.0. This path needs zero residual risk, which the deck does not claim to reach.

**Example 5: The KPI-only gap.** Raising KPI health from 82 to 95 alone gives PMRI = 31.80 + 31.22 + 0.25 x 95 = 86.77. The government gate is still not cleared.

**Example 6: The takeaway statement.** With today's residual (safety 89.2) and KPI (82), TEVV must reach 95.7. The value 86 applies only when residual risk is zero. Stating "TEVV must pass 86" for the government deployment therefore understates the requirement for the case the deck analyses.

**Example 7: Gap to the government gate in TEVV points.** The gap between today's PMRI (83.52) and the government gate (90) is 6.48 PMRI points. Changing TEVV alone moves PMRI by 0.40 per point, so the TEVV increase needed is 6.48 / 0.40 = 16.2. Starting from 79.5, the TEVV composite must be 79.5 + 16.2 = 95.7, which is Path 1.

## Practice Questions

**Q1.** A program has Safety 89.2 and KPI health 90. Compute the TEVV composite needed for a PMRI of 90, and state whether the target is reachable with Validation fixed at 65.

> **Answer:** TEVV needed = (90 - 0.35 x 89.2 - 0.25 x 90) / 0.40 = (90 - 31.22 - 22.50) / 0.40 = 36.28 / 0.40 = 90.7. The composite needs a pillar sum of 362.8. With Validation at 65 the other three must sum to 297.8, against a maximum of 300. The target is reachable with Validation at 65 only if Testing, Evaluation, and Verification average at least 99.3 points together.

**Q2.** Explain why a composite of 91.25 is a ceiling for the government gate when Validation stays at 65, and state the minimum Validation needed for a composite of 95.7.

> **Answer:** With Validation at 65, the composite is (T + E + Ver + 65) / 4. The maximum of T, E, and Ver is 100 each, so the composite is at most (300 + 65) / 4 = 91.25. For a composite of 95.7 the pillar sum is 382.8, and the other three can contribute at most 300, so Validation must be at least 82.8.

**Q3.** The deck's government case uses a KPI health of 82. Find the KPI value that, with today's TEVV of 79.5 and Safety of 89.2, would make PMRI reach 90 with no other change. Say whether that KPI value is possible on a 0 to 100 scale.

> **Answer:** 0.40 x 79.5 + 31.22 + 0.25 K = 90, so 0.25 K = 90 - 31.80 - 31.22 = 26.98, and K = 107.9. That is above 100, so no KPI value on the 0 to 100 scale reaches the government gate with TEVV 79.5 and Safety 89.2. This matches topic 55, which shows the same ceiling with KPI at 100.

**Q4.** Healthcare is mapped to the commercial gate (80) on slide 33, and slide 38 asks whether it should be 90. Propose two criteria a program could use to choose the gate for a deployment, and state what evidence each criterion needs. Do not pick a gate for the reader.

> **Answer:** Criterion 1: the consequence of a missed control, measured by the program's own impact scale (for example, whether a failure can reach patient care directly). Evidence needed: a documented impact analysis for the deployment. Criterion 2: the procurement or regulatory expectation that applies to the deployment, with the document cited. Evidence needed: the specific requirement, its source, and the program's mapping of its controls to that requirement. The deck does not cite a standard for either gate value (topic 58, Notes on Source Numbers), so the program has to supply the basis itself.

**Q5.** Slide 39 says "government needs PMRI 90, so TEVV must pass 86." Write a one-paragraph correction for a reader who relies on that statement, using only the numbers in this topic.

> **Answer:** The value 86 is the TEVV composite needed only if residual risk is zero (Path 3). With the deck's current residual (safety 89.2) and KPI health (82), the composite must reach 95.7 (Path 1). That path needs Validation above 82.8 because the other three pillars cannot exceed 300 in total. Path 2 (KPI 95 with TEVV 87.6) is reachable with Validation at 65, through Testing and Evaluation changes alone. The slide's claim that every path needs TEVV above 86 is true for the three paths shown. The takeaway should give the TEVV requirement that matches the current residual and KPI values.

# Explanation Assurance Score (EAS)

## Overview

The Explanation Assurance Score combines three checks on one explanation into a single number: stability across reruns (topic 22), faithfulness from the deletion test (topic 22), and local fidelity of the surrogate to the black box (topic 20). The companion deck introduces EAS to answer one governance question: is this explanation fit to cite as evidence? The deck argues that each check catches a different failure mode, so a single metric can miss one of them. A composite gives a reviewer one value to compare against thresholds.

EAS is an original construct in the companion deck (slide 35 says so explicitly). It is built from the deck's own tests and weights, and it is not an established benchmark score. A report should present it as a deck-defined composite and should justify the weights if it uses them.

## Key Concepts

- **Formula.** EAS = w1 * Stability + w2 * Faithfulness + w3 * Fidelity, with default weights w1 = 0.35, w2 = 0.40, and w3 = 0.25. The weights sum to 1.00, so EAS lies on the same 0 to 100 scale as its inputs, provided each input is on that scale.
- **Fidelity.** Fidelity = 100 - (|f(x) - g(x)| / f(x)) * 100. This is the surrogate's gap as a percentage of the black-box output at x. The deck uses f(x) = 0.78 for the loan example.
- **Bands (deck).** EAS of 80 or above is audit-grade evidence. 60 to 79 is supportive evidence and should be used with corroboration. Below 60 is low-assurance and should not be cited alone.
- **Why a composite.** The deck argues that high fidelity alone can look reassuring while stability and faithfulness are poor. The composite lets the weak checks pull the score down.
- **Sensitivity.** Each input enters linearly. A 10-point change in stability moves EAS by 3.5 points, a 10-point change in faithfulness moves it by 4.0 points, and a 10-point change in fidelity moves it by 2.5 points.
- **Pitfall: compensation.** A linear sum lets a high component offset a low one. A component at zero can be offset by the other two, which can produce a passing-looking score for an explanation that fails one check outright.
- **Pitfall: unbounded components.** Fidelity is negative when the gap exceeds f(x). Faithfulness can be negative (topic 22). The deck does not clip either value, so a reported EAS can fall outside 0 to 100.
- **Pitfall: weight choice.** The 0.35, 0.40, and 0.25 weights are the deck's defaults. No sensitivity analysis is given. A report should show results under equal weights or state why the defaults were chosen.
- **Alternative (not in the deck).** A gate rule would cap the verdict at the lowest component band, so any component below its threshold blocks citation. This trades the smooth score for a conservative decision rule. It is a design option for a reviewer to consider, not part of the deck's method.

### ELI5

EAS is a weighted average of three report cards for one explanation: does it repeat, does it track the model, and does it match the model's output. The average is useful for a quick decision, but a strong grade in one subject can hide a failing grade in another.

## Worked Examples

**Setup (slides 17 and 18).** The same LIME explanation as topics 20 and 22. The three component values are:

| Signal | Value | Source | Weighted contribution |
|---|---|---|---|
| Stability | 30 | Slide 12 | 0.35 * 30 = 10.5 |
| Faithfulness | 15.6 | Slide 15 | 0.40 * 15.6 = 6.24 |
| Fidelity | 92.2 | Slide 5 (gap 0.061 over 0.78) | 0.25 * 92.2 = 23.05 |

**Step 1. Fidelity.** Gap 0.061 divided by f(x) = 0.78 is 7.8 percent. Fidelity = 100 - 7.8 = 92.2. (With the unrounded gap of 0.0613, fidelity is 92.1 and the EAS changes by less than 0.1.)

**Step 2. Composite.** EAS = 10.5 + 6.2 + 23.1 = 39.8 using the deck's rounded contributions.

**Step 3. Band.** 39.8 is below 60, so the explanation is low-assurance and should not be cited alone.

**Step 4. Reading the result.** Fidelity alone is 92.2, which looks strong. The weak stability and faithfulness values bring the composite down. The deck's lesson is that a single check can mislead.

**Scenario (slide 19).** A regulator asks for the evidence behind a denial. The reviewer finds fidelity 92.2 percent, stability 30 percent, faithfulness 15.6 percent, and EAS 39.8. The decision is not to submit this explanation alone. The reviewer then corroborates with an exact SHAP attribution (topic 21) and a GAM check (topic 25).

**Sensitivity check.** If stability rose from 30 to 80 with the other inputs unchanged, EAS would rise by 0.35 * 50 = 17.5, to 57.3. That is still below 60. The verdict does not change, but the composite moves by a measurable amount.

## Practice Questions

**Q1.** An explanation has stability 45, faithfulness 25, and the surrogate gap is 0.10 at a black-box output f(x) = 0.80. Compute fidelity, EAS with the default weights, and the band.

> **Answer:** Gap / f(x) = 0.10 / 0.80 = 0.125, so fidelity = 100 - 12.5 = 87.5. EAS = 0.35 * 45 + 0.40 * 25 + 0.25 * 87.5 = 15.75 + 10.00 + 21.875 = 47.6. This is below 60, so the band is low-assurance. Fidelity is high, but stability and faithfulness keep the composite below the threshold.

**Q2.** Using the slide 18 values, compute EAS with equal weights of 1/3 for each component. Does the band change compared with the default weights? What does this imply for reporting?

> **Answer:** EAS = (30 + 15.6 + 92.2) / 3 = 137.8 / 3 = 45.9. The band stays low-assurance. The verdict is robust to this weight change for this case, but the score changes by about 6 points. A report that uses the default weights should state them, and should show a sensitivity result when the verdict is close to a threshold.

**Q3.** A colleague proposes a rule: "An explanation is audit-grade if EAS is at least 80." Give one case in which this rule approves an explanation whose stability is unstable (below 50), using the deck's formula and components. Then state the problem.

> **Answer:** Take stability 45, faithfulness 100, and fidelity 100. EAS = 0.35 * 45 + 0.40 * 100 + 0.25 * 100 = 15.75 + 40 + 25 = 80.75, which passes the audit-grade threshold. The stability component is 45, which is in the unstable band, so the explanation reruns inconsistently yet is approved. The composite lets two strong components offset one failing component. The rule should therefore check each component against its own band as well as the composite.

**Q4.** Describe the gate alternative mentioned in the Key Concepts section. Apply it to the slide 18 values and state the verdict. What does the gate gain and lose compared with the linear score?

> **Answer:** Under the gate, the verdict cannot exceed the lowest component band. Stability 30 is unstable (below 50), so the verdict is blocked regardless of the other values. The gate gains a guarantee that one failing check cannot be offset by strong checks elsewhere. It loses information about how close a component is to its threshold, and it can be overly strict when one component is noisy. A reviewer should choose between the two rules based on the decision's cost of error, and should record the choice.

**Q5.** The deck's slide 33 reports EAS = 82 for a flagged fraud case but does not list the stability, faithfulness, or fidelity values for that case. Explain why the reported number cannot be checked from the deck and list the information a reviewer would need to verify it.

> **Answer:** EAS is a function of three inputs. Without the three component values and the weights, the composite cannot be recomputed, so the reviewer cannot confirm that the score follows the formula or that the components pass their own bands. A reviewer would need the stability values across reruns (with the top-k size), the deletion-test curves, the surrogate gap and f(x) for that case, and the weights used.

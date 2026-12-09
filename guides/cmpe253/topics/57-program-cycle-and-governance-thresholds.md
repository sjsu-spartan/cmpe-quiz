# Program Cycle Pipeline and Governance Thresholds

## Overview

The deck closes its program material with an end-to-end pipeline function (slide 31) and a governance table (slide 32). The pipeline shows how the earlier scores connect: source priority, triage, containment, TEVV, red-team residual risk, KPI health, PMRI, and a tier-specific threshold. The governance table lists the trigger for each signal, the action it prompts, and the evidence to log. Together they show how the scores in topics 50 to 56 become a release decision.

The deck calls the thresholds in slide 32 "illustrative starting points" that each program should re-validate against its own risk tolerance and sector. The pipeline function is also illustrative. As printed, it is not runnable, for the reasons listed below.

## Key Concepts

- **Pipeline steps (slide 31).** Rank signals by priority score (slides 6 and 7). Triage the alert (slides 9 and 10). Pick containment (slides 11 and 12). Compute the TEVV composite (slides 17 and 18). Take the top red-team finding by FSS and compute residual risk (slides 20 and 21). Compute KPI health (slides 13 and 14). Compute PMRI (slides 23 and 24). Compare PMRI with the tier threshold (slide 30).
- **Tier threshold.** `threshold = 90 if deployment_tier == 'government' else 80`. The default `deployment_tier` argument is `'commercial'`. Any value other than `'government'` falls through to 80, so a misspelled tier name is accepted silently.
- **Governance table (slide 32).** Six rows: high-severity alert (impact x likelihood >= 15, immediate escalation and owner sign-off), TEVV weak pillar (score < 70, targeted remediation), unmitigated finding (residual > 7.0, block release), coverage gap (AWTCS < 0.30 on a high-severity row, prioritize red-teaming budget), release gate (PMRI below tier threshold, no-go or conditional go with conditions).
- **Separate thresholds.** The TEVV gate bands (80 and 60) and the pillar flag (70) are different rules. A composite of 75 can be a conditional go and still include a pillar that triggers remediation.
- **Missing definitions.** The pipeline calls `kpi_health_score`, which the deck never defines. It reads `pre_risk` and `efficacy` from the top finding, but the finding dictionaries on slide 21 use `impact`, `exploitability`, and `blast_radius`. It reads `alert.impact`, `alert.likelihood`, and `alert.options` as attributes, while the slide 10 and 12 examples use plain arguments and dictionaries. These mismatches mean the function cannot be run as printed.
- **Evidence column.** Slide 32 requires each action to log evidence: a triage record and score, a checklist detail, a mitigation plan with an efficacy estimate, a weighted coverage table, or a PMRI breakdown with the weakest pillar.
- **Reading the gate with the flags.** PMRI and the flags answer different questions. PMRI gives a single gate label. The flags name the component that needs work. Slide 24 says the gate "sits alongside" the weakest-pillar flag and does not replace it.

## Worked Examples

**Example 1: Applying the governance table to slide values.**

- Alert with impact 4 and likelihood 4 gives 16. The row for 15 or above applies: escalate and require owner sign-off.
- Validation pillar at 65 is below 70. The pillar row applies: targeted remediation before the next gate.
- Residual risk of 7.5 is above 7.0. The unmitigated-finding row applies: block release until mitigated.
- AWTCS of 0.25 on a high-severity row is below 0.30. The coverage-gap row applies: prioritize red-teaming budget.

**Example 2: Slide 24 values through the pipeline gate.** PMRI = 83.5 with TEVV 79.5, residual 5.4, and KPI health 82.
- Commercial tier (threshold 80): cleared.
- Government tier (threshold 90): not cleared.
- Residual 5.4 is at most 7.0, so the block rule does not apply.
- Validation 65 is below 70, so the pillar rule applies even though the gate is cleared.

**Example 3: Tier-name typo (derived for this guide).** Calling the pipeline with `deployment_tier='Government'` (capital G) returns threshold 80, not 90. With PMRI 83.5, the result is `cleared = True`, which is the commercial outcome for a government deployment.

**Example 4: Combined decision (derived).** A commercial deployment has PMRI 81 (cleared at 80), validation 65 (flagged), and residual 7.5 (blocked). The gate is cleared, but the block rule holds the release. The validation flag still needs remediation.

## Practice Questions

**Q1.** Classify four findings against slide 32: (a) impact 4 x likelihood 4; (b) validation pillar 65; (c) residual risk 7.5; (d) AWTCS 0.25 on a high-severity row. State the governance action for each.

> **Answer:** (a) 16 >= 15: immediate escalation with owner sign-off, and an evidence record of the triage score. (b) 65 < 70: targeted remediation before the next gate, with the checklist detail logged. (c) 7.5 > 7.0: block release until mitigated, with the mitigation plan and efficacy estimate logged. (d) 0.25 < 0.30: prioritize red-teaming budget on that row, with the weighted coverage table logged.

**Q2.** Explain why `deployment_tier='Government'` is accepted without error by the slide 31 code, and propose a change that makes an unknown tier fail loudly.

> **Answer:** The code uses an equality test against the lowercase string `'government'`. Any other string, including `'Government'` or `'gov'`, takes the else branch and receives threshold 80. The fix is to validate the tier against a fixed set of allowed values (for example, `{'commercial', 'government'}`) and raise an error for anything else. The threshold lookup should then come from a dictionary keyed by the validated tier.

**Q3.** The pipeline computes `cleared` as `gate['pmri'] >= threshold`. Explain why this single boolean is not sufficient for a release decision, and name the other outputs the pipeline should return.

> **Answer:** The boolean ignores the residual block rule, the TEVV pillar rule, and the coverage gap rule, so a cleared PMRI can still correspond to a blocked release (see Example 4). The pipeline should return the PMRI value and label, the threshold used, the weakest TEVV pillar and its score, the residual value and whether it exceeds 7.0, and the list of governance rows triggered. This follows the deck's statement that the gate sits alongside the weakest-pillar flag.

**Q4.** List the names used in the slide 31 code that are not defined on the slides, or are used with a different structure from their definition elsewhere. For each, state what the reader must decide before the code can run.

> **Answer:** `kpi_health_score` is not defined anywhere in the deck, so the KPI health formula must be written by the program. The top-finding dictionary needs `pre_risk` and `efficacy` keys, which slide 21 does not provide; the program must decide whether `pre_risk` is the FSS. `alert.impact`, `alert.likelihood`, and `alert.options` are attribute accesses, while slide 10 uses function arguments and slide 12 uses a dictionary, so the program must choose one data structure. `priority_score` expects Signal objects, which the slide 7 code defines. Each choice affects the reproducibility of the reported PMRI.

**Q5.** A program reports a commercial PMRI of 81 with a validation pillar of 65 and a residual of 7.5. Determine the gate status, whether release is blocked, and the remediation the governance table requires.

> **Answer:** PMRI 81 is at least 80, so the commercial gate is cleared. The residual of 7.5 exceeds 7.0, so the unmitigated-finding rule blocks release until the finding is mitigated further. The validation pillar of 65 is below 70, so targeted remediation is required before the next gate. The gate result and the block rule are independent, and both must be satisfied for release.

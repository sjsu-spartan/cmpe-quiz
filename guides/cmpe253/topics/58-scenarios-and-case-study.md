# Threat Scenarios and the Responsible AI Case Study

## Overview

The last part of the deck applies the earlier methods to four cases. Scenario 1 is a prompt-injection incident in SentraCorp's customer copilot, traced through triage, containment, evidence capture, and learning. Scenario 2 is a compromised checkpoint from a vendor's training pipeline in SentraCorp's fraud model. Scenario 3 is a government deployment of the same fraud model for benefits screening, where a higher PMRI threshold applies. The wrap-up is a case study that asks the reader to score a company's public Responsible AI report against the TEVV rubric and to separate claims from evidence.

These cases are teaching examples in the deck. They are useful for practicing the scoring methods, but several of their numbers cannot be reproduced from the inputs the deck gives, and this topic notes where that happens.

## Key Concepts

- **Scenario 1 (slide 28).** The copilot leaked part of its system prompt. Detection came 11 minutes after occurrence (TTD). Triage used impact 3 x likelihood 4 = 12, which falls in the triage-team review band (topic 51). Containment was a feature-flag disable on the affected prompt template, with a cost the slide gives as "~$6,500 (Slide 11 method)." Evidence capture was complete, and the postmortem added an output-filter mitigation. The slide links this to the F1 finding from the red-team example (FSS 14.4, topic 54).
- **Scenario 1 cost.** The slide 11 method gives $7,000 for the score-20 incident, and the scenario does not give its own inputs. The $6,500 figure cannot be checked from the deck.
- **Scenario 2 (slide 29).** Controls split between SentraCorp and the vendor. SentraCorp verifies artifact checksums on ingest and monitors deployment. The vendor signs artifacts at build and holds training-data provenance. SentraCorp has no visibility into provenance before signing. The deck connects this gap to the AWTCS supply-chain row (coverage 10%, topic 56). Its governance fix is contractual: provenance attestations and periodic third-party audits, owned by GRC and procurement.
- **Scenario 3 (slide 30).** The same fraud model scores 83.5 on PMRI (topic 55). The commercial threshold is 80, so the model clears the commercial gate. The government threshold is 90, so it does not. The deck attributes the higher bar to formal procurement and audit expectations, and to the availability and safety constraints of critical infrastructure. The deck does not cite a standard for the value 90.
- **Wrap-up case (slides 33 and 34).** The task is to score "NorthBridge AI" on the TEVV rubric using public evidence only. The deck's worked solution gives Testing 40 ("claimed, not evidenced"), Evaluation 75 (partially evidenced by a model card), Verification 20 (largely absent), and Validation 15 (largely absent). The composite is 37.5, which is below 60 and therefore no-go under the slide 17 rubric.
- **Evidence rule.** Slide 34 states that "we test our models" is a marketing summary, and that a described methodology with results is evidence. The scores in the case are judgments about what is publicly disclosed. They are not measurements of NorthBridge's internal practice.

## Worked Examples

**Example 1: Scenario 1 triage.** Impact 3, likelihood 4: severity = 12. Band: triage-team review within shift. If the likelihood were 5, the score would be 15: immediate escalation, owner sign-off required. The same incident class would then follow a different path.

**Example 2: Scenario 3 gap to the government threshold.** PMRI 83.52 against a threshold of 90 leaves a gap of 6.48, reported as 6.5 points. Topic 55 shows that, with the same TEVV and residual inputs, no KPI health value reaches 90. The gap must come from TEVV or residual risk.

**Example 3: Scenario 2 coverage gap (topic 56).** Supply-chain coverage 0.1 with weight 15 gives an uncovered weight of 13.5, which is 43.7% of the total uncovered weight of 30.9 in the slide 26 table.

**Example 4: NorthBridge composite.** (40 + 75 + 20 + 15) / 4 = 150 / 4 = 37.5. The gate is no-go, since 37.5 < 60. Reaching a composite of 60 would need a pillar total of 240, which is 90 points more than the current 150. The deck does not suggest a particular allocation of those points.

## Practice Questions

**Q1.** Scenario 1 has impact 3 and likelihood 4. Compute the severity score. Then compute the score if the likelihood were 5 and state which band and owner sign-off requirement apply.

> **Answer:** 3 x 4 = 12, which is triage-team review within shift. With likelihood 5, the score is 3 x 5 = 15, which is immediate escalation with containment and owner sign-off required. A one-point change in likelihood moves the incident across the owner sign-off boundary.

**Q2.** For Scenario 2, list which controls SentraCorp owns outright, which are owned by the vendor, and which control has no visibility on SentraCorp's side. Identify the evidence that would close the visibility gap.

> **Answer:** SentraCorp owns deployment monitoring outright. Checksum verification on ingest is SentraCorp's side of the artifact control, and the vendor signs at build. The vendor holds training-data provenance, and SentraCorp has no visibility into it. Evidence that would close the gap includes provenance attestations from the vendor, third-party audit reports covering the training pipeline, and contract terms that require notification of pipeline changes. The deck names attestations and audits as the governance fix.

**Q3.** Scenario 3 uses the same fraud model and the same scoring machinery as the commercial case. Explain why the decision changes, and state what the deck says about the threshold.

> **Answer:** The score is the same (83.5), but the threshold changes from 80 to 90 because of the government deployment context. The deck states "Same scoring machinery, different threshold." The higher threshold reflects procurement and audit expectations and the availability and safety constraints of critical infrastructure. The deck does not cite a standard for 90, so the program should document the basis for the value it uses.

**Q4.** The NorthBridge case scores Testing at 40 with the note "claimed, not evidenced." Explain what distinguishes a claim from evidence in the deck's terms, and state how the reader should record a claim that cannot be checked.

> **Answer:** Slide 34 states that a described methodology with results is evidence, and that a statement such as "we test our models" is a marketing summary. A claim of adversarial testing without a described method or results therefore scores low. The reader should record the claim as stated, note the source, and score the pillar as unevidenced, rather than assuming the internal practice exists. The score then reflects what an outsider can verify.

**Q5.** Write the structure of a short verdict on a company's Responsible AI report. List the numbers you would report, which items you would flag as unevidenced, and which numbers you would not compute from public text alone. Do not invent values.

> **Answer:** Report the four TEVV pillar scores with the evidence cited for each, the composite and the gate label, and the list of AWTCS-style categories the disclosure addresses or leaves silent. Flag governance roles that are named but without authority described, metrics without definitions, and any evidence that is a marketing summary. Do not compute KPI values, residual risk, or PMRI from public text, since those require internal data the report does not provide.

## Notes on Source Numbers

- The $6,500 containment cost in Scenario 1 cannot be reproduced from the slide 11 inputs (topic 51).
- The KPI health value of 82 in the PMRI demo has no derivation on the slides (topic 55).
- The NorthBridge pillar scores are the deck's judgments, applied to public disclosure.

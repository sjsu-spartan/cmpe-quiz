# TEVV Composite Readiness Gate

## Overview

TEVV stands for testing, evaluation, verification, and validation. The deck uses it as the evidence framework for deciding whether an AI system is ready for release. Each of the four pillars receives a 0 to 100 score from its checklist completion, the four scores are averaged into a composite, and the composite is mapped to a go, conditional go, or no-go decision. The deck also states that the weakest pillar must stay visible, because an average can clear a gate while one pillar is weak.

Red teaming is placed inside the testing pillar. Its outputs feed the evaluation and the evidence trail that verification and validation require.

## Key Concepts

- **Testing (slide 16).** Targeted experiments to find failures. The deck's examples are adversarial inputs, data-quality checks, and stress tests.
- **Evaluation (slide 16).** Measuring performance against defined criteria. The deck's examples are accuracy, robustness, fairness, privacy, and explainability.
- **Verification (slide 16).** "Did we build it right?" Checked against requirements and controls. The deck's examples are access controls enabled, logging present, and policy gates enforced.
- **Validation (slide 16).** "Did we build the right thing?" Checked for fit to real use. The deck's examples are human-in-the-loop effectiveness, failure handling, and monitoring readiness.
- **Pillar scores (slide 17).** The deck reports each pillar as a checklist completion: Testing 17 of 20 (85), Evaluation 39 of 50 (78), Verification 18 of 20 (90), Validation 13 of 20 (65). Each score equals the fraction completed times 100.
- **Composite (slides 17 and 18).** The composite is the unweighted mean of the four pillar scores: (85 + 78 + 90 + 65) / 4 = 79.5.
- **Gate bands (slide 17).** Composite >= 80: go. Composite 60 to 79: conditional go. Composite < 60: no-go. The printed bands use integers, so the interval strictly between 79 and 80 has no printed label. The slide 18 code uses `>= 80` for go and `>= 60` for conditional go, so 79.5 maps to conditional go. A program that writes its own bands should state how non-integer values are handled.
- **Weakest pillar.** The code returns `min(pillars, key=pillars.get)`. Slide 17 notes that validation is the weak link. Slide 32 sets a governance threshold of a pillar score below 70 as a trigger for targeted remediation. These are separate thresholds from the 80 and 60 gate bands.
- **Red teaming (slides 19 and 22).** Adversarial evaluation of the model, prompts, tools and agents, data pipelines, and controls. Output must be actionable, in the order findings, mitigations, residual risk, and verification plan.

### ELI5

The release decision uses four report cards: did you test, did you measure against targets, did you build the controls correctly, and does it work for the people who will use it. The average of the four grades decides the gate, but a low grade on any one card still needs attention.

## Worked Examples

**Example 1: Composite and gate for the slide 17 values.**

- Composite = (85 + 78 + 90 + 65) / 4 = 318 / 4 = 79.5
- Gate: 79.5 falls in the conditional go range (60 to 79 under the code's >= rules)
- Weakest pillar: validation (65)

**Example 2: Minimum validation score for a go (derived, not on the slides).** To reach a composite of 80, the four scores must sum to at least 320. The other three pillars sum to 85 + 78 + 90 = 253, so validation must be at least 320 - 253 = 67. Validation at 67 yields a composite of exactly 80.0. Validation at 14 of 20 items (70) yields (253 + 70) / 4 = 80.75, which is a go. A validation score of 70 also clears the slide 32 threshold of 70, because the threshold triggers only below 70.

**Example 3: Code trace.** `tevv_composite(85, 78, 90, 65)` returns `{'composite': 79.5, 'gate': 'conditional_go', 'weakest_pillar': 'validation'}`, as shown on slide 18.

## Practice Questions

**Q1.** Verification drops to 14 of 20 controls confirmed (70). Recompute the composite, the gate, and the weakest pillar.

> **Answer:** Composite = (85 + 78 + 70 + 65) / 4 = 298 / 4 = 74.5. Gate: conditional go. Weakest pillar: validation (65), since 65 is less than 70. The weakest pillar does not change, but the composite falls by 5 points.

**Q2.** Give one example from the deck of a verification check and one of a validation check, and explain the difference in the question each one answers.

> **Answer:** Verification example: access controls enabled, logging present, or policy gates enforced. These answer "did we build it right?" by checking the system against requirements and controls. Validation example: human-in-the-loop effectiveness, failure handling, or monitoring readiness. These answer "did we build the right thing?" by checking fit for real use. A system can pass verification (the controls exist) and fail validation (operators cannot act on alerts in time).

**Q3.** A composite of 79.5 is reported. Explain why the printed bands do not assign it cleanly, how the slide 18 code assigns it, and propose wording a program could use to remove the ambiguity.

> **Answer:** The printed bands are "go at 80 or above" and "conditional go at 60 to 79." The interval between 79 and 80 is not in either printed band. The slide 18 code tests `composite >= 80` first and `composite >= 60` second, so 79.5 becomes conditional go. A clearer wording would be: go if composite >= 80; conditional go if 60 <= composite < 80; no-go if composite < 60. This states the boundaries for all real values.

**Q4.** A team reports Testing 100, Evaluation 100, Verification 100, and Validation 0. Compute the composite and gate, and explain what the composite conceals and which governance rule would still catch it.

> **Answer:** Composite = (100 + 100 + 100 + 0) / 4 = 75.0, which is a conditional go. The composite conceals a validation score of zero, meaning no human-in-the-loop or monitoring evidence exists. The slide 32 rule for a pillar score below 70 flags validation as needing targeted remediation before the next gate, so the governance rule catches it even though the gate passes conditionally.

**Q5.** Slide 19 describes red teaming as a targeted-experiment method under testing and says its outputs feed evaluation and the evidence trail for verification and validation. Describe what a red-team report should contain to serve each of those roles, using the report structure on slide 22.

> **Answer:** Under testing, the report supplies the findings: reproducible attack paths and their severity. Under evaluation, the findings inform robustness and security criteria, so the report should name which criteria a finding changes. For verification and validation, the report supplies the mitigations, residual risk, and verification plan (follow-up tests, monitoring signals, and release or rollback criteria). The residual-risk entry links the red-team result to the release decision in topic 54.

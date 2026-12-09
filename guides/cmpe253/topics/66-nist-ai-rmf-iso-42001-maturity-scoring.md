# NIST AI RMF, ISO/IEC 42001 and 23894, and Governance Maturity Scoring

## Overview

The earlier topics in this deck cover technical signals: watermarks, tool guards, digests, and attestation. Governance standards ask a different question, which is whether the organization has a documented, owned, and tested process that produces those signals and acts on them. The deck's position is that these standards turn "we care about safety" into auditable, scorable artifacts. A maturity rubric then makes progress visible from one review to the next.

This topic covers the four NIST AI RMF functions, the two ISO/IEC standards named in the deck, and the deck's 0 to 4 maturity scale with its worked example. The closing topic of the deck combines these governance layers with the technical layers into one defense-in-depth stack.

## Key Concepts

**NIST AI Risk Management Framework: four core functions (deck, slide 30).**

- **GOVERN:** culture, roles, and policies for managing AI risk across the organization.
- **MAP:** identify the context, categorize the AI system, and surface its risks.
- **MEASURE:** assess, benchmark, and monitor risks with appropriate methods.
- **MANAGE:** prioritize and act on risks, allocate resources, and respond to incidents.

The deck names the GenAI Profile, NIST-AI-600-1, as a companion that tailors the four functions to generative AI use cases. For threat intelligence, the deck's suggested chain is threats, then measurements, then controls, then monitoring and reporting.

**ISO/IEC 42001 and ISO/IEC 23894 (deck, slide 31).**

| Standard | Focus (deck) |
|:-|:-|
| ISO/IEC 42001 | Requirements for an AI management system: policies, roles, continual improvement |
| ISO/IEC 23894 | Guidance on AI-specific risk management practices |

The deck's point is that the practical output of both is auditable governance and repeatable assurance. Those are artifacts a TI program can point to as evidence of a working risk program, as opposed to stated intentions. The deck does not describe a mapping between the two standards or between them and the RMF functions, so such a mapping should not be assumed from this material.

**Maturity scale (deck, slide 32).** Each function is scored from 0 to 4:

| Score | Label |
|:-|:-|
| 0 | Not started |
| 1 | Initial |
| 2 | Developing |
| 3 | Defined |
| 4 | Optimized |

The overall score in the deck's example is the arithmetic mean of the four function scores. The deck gives a rationale for each function score in one line of evidence.

**Caveats on the rubric.**

- The deck labels only the example average, 2.0, as "Developing." It does not say how to label a non-integer average such as 2.5. The team must define the rule (for example, rounding down or reporting the interval between two labels) and record it.
- A mean can hide a weak function. A score of 1 in MANAGE can be offset by high scores elsewhere.
- The scale is ordinal. The deck's example treats the mean as a summary, which a reviewer should read alongside the four individual scores.

### ELI5

Think of a school report card with four subjects. The mean tells you the overall grade, but a single failing subject still matters, and the teacher needs the notes for each subject to know what to fix. The four RMF functions are the four subjects. The maturity score is the grade, and the rationale line is the teacher's comment.

## Worked Examples

**Example 1: Scoring the deck's scenario (deck, slide 32).**

| RMF function | Score | Rationale (deck) |
|:-|:-|:-|
| GOVERN | 3 | Documented AI risk policy, named owners |
| MAP | 2 | Risk register exists, coverage incomplete |
| MEASURE | 2 | Some evaluation metrics tracked, no drift monitoring |
| MANAGE | 1 | Incident response plan drafted, not tested |

Average = (3 + 2 + 2 + 1) / 4 = 8 / 4 = 2.0, which the deck labels "Developing."

Reading the rationale column matters as much as the average. The MANAGE score is 1 because the plan exists but has not been tested. Testing is therefore the single action that would move the lowest function.

**Example 2: Sensitivity (author's arithmetic, not from the deck).**

- If MANAGE rises from 1 to 2, the average becomes (3 + 2 + 2 + 2) / 4 = 2.25. The deck gives no label for 2.25.
- If MANAGE rises to 3, the average is (3 + 2 + 2 + 3) / 4 = 2.5.
- If GOVERN alone rises to 4, the average becomes (4 + 2 + 2 + 1) / 4 = 2.25.

Two different improvements give the same average. Recording the four individual scores separates them.

**Example 3: Linking evidence to a function (author's example).** The earlier topics produce records that a MEASURE or MANAGE rationale can cite:

- Watermark detector scores and their thresholds (MEASURE), from the green-list topic.
- Blocked tool call logs and token budget flags (MEASURE and MANAGE), from the tool guard topic.
- Attestation success and failure events (MEASURE), from the confidential AI topic.

A rationale that cites one of these records is more verifiable than a rationale that states only that a process exists.

## Practice Questions

**Q1.** Assign each activity to one RMF function: (a) writing an AI risk policy and naming its owners; (b) documenting an AI system's purpose and its context; (c) benchmarking detector false positives each month; (d) running and recording the results of an incident response exercise.

> **Answer:** (a) GOVERN, which covers culture, roles, and policies. (b) MAP, which covers identifying context and categorizing the system. (c) MEASURE, which covers assessing and benchmarking risks. (d) MANAGE, which covers responding to incidents and acting on risks.

**Q2.** A team scores its four functions as GOVERN 4, MAP 2, MEASURE 2, and MANAGE 3. Compute the average. Using the deck's labels, state which label applies and explain the limitation.

> **Answer:** Average = (4 + 2 + 2 + 3) / 4 = 11 / 4 = 2.75. The deck labels only integer averages in its example (2.0 as "Developing"). It does not define a label for 2.75, which lies between Developing (2) and Defined (3). The team must state its labeling rule, for example that the label is the integer part of the average, and record the four individual scores with the average.

**Q3.** Another team scores GOVERN 3, MAP 3, MEASURE 3, and MANAGE 1. Its average is 2.5. Explain why a reviewer should not rely on the average alone, and state what the record should show.

> **Answer:** The average of 2.5 suggests a team that is near Defined. Three functions at Defined and one at Initial show that the response function is far behind the others. An incident response that is not operating would be a serious gap for a TI program, and the average hides it. The record should show all four scores, the rationale for MANAGE, and the action that would raise it.

**Q4.** Explain the difference between ISO/IEC 42001 and ISO/IEC 23894 using the deck's table, and state what the deck does not say about how the two relate to each other.

> **Answer:** The deck describes ISO/IEC 42001 as the requirements for an AI management system, covering policies, roles, and continual improvement. It describes ISO/IEC 23894 as guidance on AI-specific risk management practices. The deck does not describe how the two standards map to each other, or how either maps to the four RMF functions. Any mapping has to be built and checked by the team and should not be assumed from the deck.

**Q5.** Name three measurable artifacts from the deck's technical topics that a team could cite as evidence for a MEASURE rationale. For each, state what it shows.

> **Answer:** (1) Watermark detector z-scores, with the threshold and the sample length. They show the detection rate on sampled text, subject to the caveats of the z-test. (2) Attestation success and failure events, with the measurement checked. They show whether the workloads match their approved references. (3) Blocked tool call counts and token budget flags. They show how often the agent's controls intervened. Each record should be dated and linked to the system it describes so that the rationale can be audited.

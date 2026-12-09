# Explanation Method Selector Score (EMSS)

## Overview

Choosing an explanation type is a recurring decision in explainable AI. A regulator asking for overall drivers needs a global explanation. An individual asking why their application was decided needs a local one. A developer debugging rare failures may need both. The companion deck (slides 28 and 29) introduces the Explanation Method Selector Score (EMSS) as a scoring rule that turns this choice into a repeatable calculation. A new analyst scores the request, then picks the highest-scoring type.

EMSS is a deck-defined construct (slide 35). The deck applies it to three knowledge-check scenarios from its source material and reports that the scores reproduce the answers. This agreement is a consistency check on three cases, which the deck built to illustrate the rule. It is not validation of the rule on new requests.

## Key Concepts

- **Request flags.** Each request is coded with three binary flags. a = 1 if the request needs aggregate or overall drivers. b = 1 if the request needs a single case explained. c = 1 if the request is for rare-case debugging.
- **Scoring rules (slide 28).**
  - Score(Global) = 5a + 1(1 - b)
  - Score(Local) = 5b + 1(1 - a)
  - Score(Hybrid) = 5c + 2a + 2b
- **Selection.** Compute all three scores and choose the highest. The deck says a tie or near-tie indicates that the request needs more than one explanation type.
- **Erratum in the deck.** Slide 29 lists the Global score for the "user: why me?" case (a = 0, b = 1, c = 0) as 1. The stated formula gives 1(1 - 1) = 0 for that case. The winner, Local, is unchanged. The corrected value should be used in any report that cites the table.
- **What the rule does not say.** The scores are ordinal. A score of 6 versus 5 does not mean the method is 20 percent better. The rule gives an argmax and no confidence.
- **Coefficient choice.** The weights 5, 1, and 2 are the deck's choices. The deck does not derive them from data or from a stated utility model.
- **Pitfall: consistency is not validation.** Matching three cases shows the rule can reproduce three intended answers. It does not show that the rule gives correct answers on requests the author did not consider.
- **Pitfall: ties and missing flags.** For a = b = c = 0, Global and Local both score 1 and Hybrid scores 0, so the rule is undefined for an empty request. Some combinations produce ties between Global and Local, and the rule has no tie-break.

### ELI5

The score is a checklist. You answer three yes or no questions about what the person needs, multiply each answer by a fixed weight, and pick the explanation type with the largest total. The weights are the author's choices, so the checklist is only as good as those choices.

## Worked Examples

**Setup (slide 29).** The three knowledge-check requests from the deck.

| Request | a, b, c | Global | Local | Hybrid | Winner |
|---|---|---|---|---|---|
| Regulator: "overall drivers?" | 1, 0, 0 | 5(1) + 1(1 - 0) = 6 | 5(0) + 1(1 - 1) = 0 | 0 + 2 + 0 = 2 | Global |
| User: "why me?" | 0, 1, 0 | 0 + 1(1 - 1) = 0 | 5(1) + 1(1 - 0) = 6 | 0 + 0 + 2 = 2 | Local |
| Bug report: "fails on rare cases" | 1, 1, 1 | 5 + 0 = 5 | 5 + 0 = 5 | 5 + 2 + 2 = 9 | Hybrid |

The Global score of 0 for the user case is the corrected value. The deck lists 1 in that cell.

**Full table of binary requests.** Computing all eight combinations shows where the rule is decisive and where it ties.

| a, b, c | Global | Local | Hybrid | Result |
|---|---|---|---|---|
| 0, 0, 0 | 1 | 1 | 0 | Global and Local tie; empty request |
| 1, 0, 0 | 6 | 0 | 2 | Global |
| 0, 1, 0 | 0 | 6 | 2 | Local |
| 1, 1, 0 | 5 | 5 | 4 | Global and Local tie; Hybrid lowest |
| 0, 0, 1 | 1 | 1 | 5 | Hybrid |
| 1, 0, 1 | 6 | 0 | 7 | Hybrid |
| 0, 1, 1 | 0 | 6 | 7 | Hybrid |
| 1, 1, 1 | 5 | 5 | 9 | Hybrid |

**Observation.** The case (1, 1, 0) needs both aggregate and single-case views, but the rule gives Hybrid the lowest score and leaves Global and Local tied. The rule has no tie-break for this case. A reviewer should decide how to handle it and record that decision.

## Practice Questions

**Q1.** A request is coded a = 0, b = 0, c = 1. Compute the three scores and state the winner. What does the result suggest about the request?

> **Answer:** Global = 5(0) + 1(1 - 0) = 1. Local = 5(0) + 1(1 - 0) = 1. Hybrid = 5(1) + 2(0) + 2(0) = 5. Hybrid wins. The request is a rare-case debugging task with no need for overall drivers or a single case, so the Hybrid score dominates.

**Q2.** Identify the error in the slide 29 table, compute the correct value, and state whether any conclusion changes.

> **Answer:** The user case has a = 0 and b = 1. The Global score is 5(0) + 1(1 - 1) = 0, but the slide lists 1. The Local score (6) and Hybrid score (2) are correct. The winner remains Local, so no conclusion changes, but the table should be corrected before it is cited.

**Q3.** For the request a = 1, b = 1, c = 0, the rule gives Global = 5, Local = 5, and Hybrid = 4. Explain why this is a problem for a reviewer who relies on the rule, and propose a documented way to handle the case without changing the coefficients.

> **Answer:** The rule says the request needs both aggregate drivers and a single case, yet it gives Hybrid the lowest score and leaves no winner between Global and Local. A reviewer who applies the rule mechanically has no answer. A documented handling option is to treat any tie as a flag for human review and to report both candidate methods, with the reason. This keeps the coefficients fixed and records the decision, which matches the deck's own point that a tie signals the need for more than one explanation type.

**Q4.** The deck claims that its rule "reproduces" the three knowledge-check answers. Explain why this does not show the rule is correct, and design a test that would give evidence about its accuracy on new requests.

> **Answer:** The three cases were the basis for the design, so agreement with them is expected and does not test the rule on new requests. A test would collect a set of requests that were not used to design the rule, have experts label the appropriate explanation type for each, and compare the rule's choice to the labels. The test should report agreement with a confidence interval, the rate of ties, and the cases the rule gets wrong. The labels should come from a documented protocol with more than one annotator, and the agreement between annotators should be reported.

**Q5.** Explain why the EMSS scores should not be read as probabilities or as proportional measures of how well each method fits the request. What would a more informative output look like?

> **Answer:** The scores are integer points produced by a weighted rule. They have no stated scale that relates a score to a probability of being the right answer, and the difference between 6 and 5 has no defined meaning. A more informative output would report the winning type, the margin to the next type, and the flags that drove the choice. A margin rule could then route small-margin cases to review, in the same way the deck treats near-ties.

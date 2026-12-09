# Human-Centered AI Design Principles, RST Maturity, and Show, Hide, or Guard

## Overview

The Deep Dive frames human-centered AI (HCAI) as a design problem for the whole system: model, interface, workflow, and policy, not the model alone (slide 3). It states the point with a concrete warning: a high-accuracy model can still be unsafe if it drives misuse, overtrust, or inequitable outcomes. This topic covers the design-level material in the Deep Dive: six design principles, the socio-technical feedback loop, the Reliable-Safe-Trustworthy (RST) framing, the NIST trustworthiness characteristics that the deck uses as targets, an RST maturity scale, and the show, hide, or guard decision for displaying an AI score.

The Companion (slide 25) adds an expected-utility comparison for the show, hide, and guard options. Its values are labeled illustrative, so the structure of the calculation is the lesson, not the specific numbers.

The topic connects to the trust measures in topic 40, the control patterns in topic 42, and the monitoring in topic 45.

## Key Concepts

- **Six design principles (Deep Dive slide 5).** Set expectations (what the system can and cannot do, when it is uncertain, what data it uses). Support user goals (make outputs actionable). Calibrate trust (show confidence and uncertainty, avoid misleading precision). Enable correction (feedback, undo, recovery). Handle edge cases (detect low confidence and route to review). Continuous improvement (monitor performance and retrain with guardrails).
- **Socio-technical loop (slide 4).** Data flows to the model, then to the interface, then to a human decision, then to an outcome, and then back as feedback. The design question is where the human can detect, contest, correct, and learn from the AI. The governance question is what evidence is logged to show the system behaved as intended.
- **Reliable (slide 19).** Consistent, repeatable performance under expected conditions, and predictable failure outside them. Signals: stability across time and slices, calibration, error budgets, drift alerts.
- **Safe (slide 20).** Minimizes the chance of harm to people, infrastructure, or organizations, including overreliance risk. Signals: guardrails and abstain policies, human-review triggers, incident-response readiness, harm monitoring.
- **Trustworthy (slide 21).** Earns appropriate reliance because it is transparent, accountable, and governed. Signals: model and data documentation, logged decisions and overrides, audit trails, clear recourse and escalation paths.
- **NIST trustworthiness characteristics (slide 22).** The deck lists valid and reliable, safe, secure and resilient, accountable and transparent, explainable, privacy-enhanced, and fair (harmful bias managed). The slide says human-centered design is the mechanism, and these characteristics are the target state.
- **RST maturity scale (slide 23).** 0 = Not started, 1 = Initial, 2 = Developing, 3 = Defined, 4 = Optimized.
- **Show, hide, or guard (slide 24).** Show the score: transparency for operators, with a risk of overreliance and anchoring. Hide the score: avoids anchoring, but loses benefit and hides influence. Show with guardrails: actionable and controlled, at the cost of more design effort.

### ELI5

A bridge has to carry traffic (reliable), must not collapse under unusual loads (safe), and needs inspection records and a way to report damage (trustworthy). The RST framing asks the same three questions of an AI system, and the maturity scale is a way to say how far along each question is.

### Pitfalls

- **The maturity average hides the weakest dimension.** The Deep Dive example averages 3, 2, and 3 to 2.67. The safe dimension at 2 is the lowest and is the one with the untested incident response. Averaging ordinal scores is a convenience. A report should show each dimension beside any average.
- **Showing the score can lose to guarding it.** Slide 25 finds that showing the score has a harm term from anchoring. The result depends on the anchoring rate and the cost of guardrails, not on transparency alone.
- **The utility values are illustrative.** The Companion labels its utility units as illustrative (slide 25). The ranking depends on the assumed values.

## Worked Examples

**W1. RST maturity average (Deep Dive slide 23).** Reliable 3 (calibration tracked, drift alerts in place), Safe 2 (abstain policy exists, incident response untested), Trustworthy 3 (decision logs and audit trail, documentation partial).

Average = (3 + 2 + 3) / 3 = 2.67, which the slide describes as approaching "Defined" (3). The lowest dimension is Safe at 2. A report that states only the average would not show that the incident response is untested.

**W2. Expected utility of the show, hide, and guard options (Companion slide 25).** Net = benefit + harm + cost, where the harm and cost entries are negative numbers in the slide's table.

- Show: benefit 10. Harm = anchoring rate 0.3 x harm 20 = -6. Cost 0. Net = 10 - 6 + 0 = 4.
- Hide: benefit 0. Harm -1. Cost 0. Net = -1.
- Show with guardrails: benefit 9. Harm = anchoring rate 0.1 x harm 20 = -2. Cost -2 (training, logging). Net = 9 - 2 - 2 = 5.

Guarding wins while its cost stays below 3. At cost 3 the guarded net is 4, which ties with show. The slide's statement that guarding wins "unless its cost exceeds 3" is correct for costs above 3, with a tie at exactly 3.

**W3. Where the show option stops winning (derived for this guide).** Holding the other values fixed, show's net is 10 - 20a, where a is the anchoring rate. The guarded net is 5. Show beats guarded only when 10 - 20a > 5, which means a < 0.25. If anchoring under "show" reaches 25% or more, the guarded option wins with the slide's values. This threshold depends on the illustrative benefit and harm values, so the reader should replace them with measured values before deciding.

**W4. Pipeline stages (Deep Dive slide 33).** The deck chains five stages: HCAI guidelines set expectations, trust calibration (TCS) reveals miscalibration, control pattern selection matches control to risk, RST design scores the design, and stakeholder governance closes the loop with accountability. Each stage's output is an input for the next. A failure at one stage, such as a TCS drop, is a trigger for review at the control-pattern stage.

## Practice Questions

**Q1.** The Deep Dive says a high-accuracy model can still be unsafe. Give one mechanism from the deck by which this happens, and name the design principle that addresses it.

> **Answer:** The deck names overreliance and overtrust (misuse, slide 7) and inequitable outcomes as mechanisms. Misuse means users accept output when it is wrong, so accuracy on average does not protect against those specific decisions. The principle that addresses it is "calibrate trust": show confidence and uncertainty, and avoid misleading precision (slide 5). Routing low-confidence cases to review is the complementary principle, "handle edge cases."

**Q2.** A team has RST maturity scores of Reliable 4, Safe 1, and Trustworthy 3. Compute the average and explain why the average alone is a poor summary.

> **Answer:** The average is (4 + 1 + 3) / 3 = 2.67, the same as the slide's example. The Safe score of 1 (Initial) is the weakest dimension, and the average hides it because the high Reliable score offsets it. A report should show the three scores and name the lowest one. The scale is ordinal, so the arithmetic mean is a convenience, not a measurement of overall maturity.

**Q3.** Using the Companion's utility values, compute the net for show, hide, and guarded options, and state which option wins and by how much.

> **Answer:** Show = 10 - 6 + 0 = 4. Hide = 0 - 1 + 0 = -1. Guarded = 9 - 2 - 2 = 5. Guarded wins, by 1 unit over show and by 6 units over hide. The values are labeled illustrative on the slide, so the ranking should be re-computed with measured values before a design decision.

**Q4.** Under what anchoring rate for the show option does the guarded option win, with the guardrail costs and benefits from slide 25 held fixed? Show the calculation.

> **Answer:** Show net = 10 - 20a. Guarded net = 9 - 2 - 2 = 5. Show is better only when 10 - 20a > 5, or a < 0.25. At anchoring rates of 0.25 or higher, guarded is at least as good. The slide's value of 0.3 is above this threshold, which is why show scores 4 against guarded's 5.

**Q5.** Map the six design principles to the RST dimensions. Identify one principle that does not map cleanly onto a single RST dimension and explain why.

> **Answer:** Set expectations and calibrate trust map to Reliable (stated uncertainty, calibration signals). Handle edge cases maps to Safe (guardrails and review triggers). Enable correction and continuous improvement map to Trustworthy and Reliable (feedback and drift monitoring). Support user goals does not map cleanly, because it concerns whether outputs are actionable for the task, which spans reliability (correct outputs) and trust (outputs the user can act on). The deck's own mapping does not state this correspondence, so the mapping here is a reading of the slides and not a claim the deck makes.

# Reality Check, Safety, Verification, and Evaluation

## Overview

End-to-end and foundation-model-based driving systems increase capability but reduce transparency compared to the older, modular pipeline approach. Because of this reduced transparency, the deck argues that safety needs closed-loop evaluation, not only open-loop prediction metrics. Open-loop accuracy alone is insufficient to establish safety in these more capable but less interpretable systems, precisely because the capability gains from E2E and foundation models come at the cost of that reduced transparency.

World models offer a partial answer to one piece of this problem: they can generate rare driving scenarios for testing purposes that would otherwise be difficult or dangerous to collect in the real world. The deck attaches an important caveat to this capability, however: generated worlds must be validated before being trusted. A world model's output is not automatically ground truth just because it is synthetically generated; it still requires a validation step before it can be relied upon for safety testing.

Agentic AI systems occupy a carefully bounded role in this safety picture. The deck states that agentic systems can help test and debug, but should not be unchecked decision-makers in safety-critical loops. This draws a clear line between agentic AI as a tool that assists human engineers in finding and diagnosing problems, versus agentic AI as an autonomous decision-maker directly controlling safety-critical outcomes, a role the deck explicitly says it should not occupy unchecked.

Given the opacity that end-to-end and foundation models introduce, the deck specifies what a deployable autonomous system actually needs: monitors, fallback behavior, redundancy, logging, and human-governed release processes. These five elements function as a kind of safety scaffolding around a model whose internal reasoning cannot be fully inspected or guaranteed. The topic closes on an open research problem that the deck poses directly: how do we certify a model that reasons, adapts, generates data, and controls physical actions? This question captures the central unsolved tension of the whole topic, namely that the very properties that make modern driving models powerful (reasoning, adaptation, data generation, direct physical control) are also the properties that make them hard to certify using existing verification frameworks built for simpler, more static systems.

## Key Concepts

- **Why open-loop metrics are insufficient**: end-to-end and foundation models increase capability but reduce transparency, so safety requires closed-loop evaluation rather than open-loop prediction metrics alone.
- **World models for rare-scenario generation**: they can generate rare driving scenarios for testing, but generated worlds must be validated before being trusted; synthetic scenario generation is not automatically reliable.
- **The bounded role of agentic AI in safety-critical loops**: agentic systems can help test and debug, but should not be unchecked decision-makers in safety-critical loops.
- **The five components of a deployable autonomous system**, given model opacity: monitors, fallback behavior, redundancy, logging, and human-governed release processes.
- **The open research problem posed by the deck**: how to certify a model that reasons, adapts, generates data, and controls physical actions, a harder certification target than a traditional, static, narrowly scoped software module.

## Worked Examples

No numerical worked example for this topic; it is primarily conceptual, laying out a safety and verification philosophy (closed-loop over open-loop evaluation, a bounded role for agentic AI, and a five-part safety scaffold) rather than a quantitative procedure.

## Practice Questions

**Q1.** Why does the deck argue that open-loop prediction accuracy alone is not sufficient to establish the safety of an end-to-end or foundation-model-based driving system?

> **Answer:** End-to-end and foundation models increase capability but reduce transparency relative to older, modular pipelines. Because of this reduced transparency, the deck argues safety needs closed-loop evaluation in addition to, not instead of, open-loop prediction metrics, since open-loop numbers alone cannot capture how the system behaves in a real, interactive feedback loop.

**Q2.** A world model can generate a rare cut-in scenario for testing. What caveat does the deck attach before this generated scenario can be used to draw safety conclusions?

> **Answer:** The deck states that world models can generate rare scenarios, but the generated worlds must be validated before being trusted. A synthetically generated scenario is not automatically valid just because it was produced by a world model; it still requires a validation step.

**Q3.** What role should agentic AI play, and what role should it not play, in safety-critical driving decision loops according to the deck?

> **Answer:** Agentic AI systems can help test and debug safety-critical systems, assisting human engineers in finding and diagnosing problems. They should not, however, be unchecked decision-makers within safety-critical loops, meaning they should not autonomously make final safety-relevant decisions without human oversight.

**Q4.** List the five components the deck specifies as necessary for a deployable autonomous system, given the opacity introduced by end-to-end and foundation models.

> **Answer:** The five components are monitors, fallback behavior, redundancy, logging, and human-governed release processes. These act as external safety scaffolding that compensates for the reduced interpretability of end-to-end and foundation-model-based driving systems.

**Q5.** State the open research problem the deck poses about certifying modern AV systems, and explain in your own words why it is difficult.

> **Answer:** The deck poses the question of how to certify a model that reasons, adapts, generates data, and controls physical actions. This is difficult because traditional certification frameworks were built for simpler, more static software, whereas modern driving models combine reasoning, continual adaptation, data generation, and direct physical control, properties that make their behavior harder to fully specify, test, and bound in advance.

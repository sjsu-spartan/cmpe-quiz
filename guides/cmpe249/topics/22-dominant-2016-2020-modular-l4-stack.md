# The Dominant 2016-2020 Architecture: the Modular L4 Stack

## Overview

From roughly 2016 through 2020, nearly every robotaxi program converged on the same high-level architecture: a modular, six-stage Level 4 (L4) autonomy stack. The deck lists the stages in a fixed order: Sensors, then Perception, then Localization and Map, then Prediction, then Planning, then Control. Each stage is a distinct software module with a defined input and output contract, and data flows through the pipeline in that sequence, from raw sensor streams at the front to actuator commands at the back.

This architecture was not chosen by accident. The deck frames the choice as a deliberate engineering tradeoff: a modular pipeline is debuggable, meaning that when the vehicle makes a mistake, engineers can isolate which module produced the bad output. It also makes the safety case and verification process easier, because each module can be validated and tested somewhat independently rather than certifying one monolithic black box. And it allows companies to mix classical, hand-engineered robotics techniques (such as Kalman filters for localization or graph search for planning) with deep learning components (such as CNN-based perception), rather than being forced to commit entirely to one paradigm.

That said, the modular design is not free of problems, and the deck is explicit about its weaknesses. Because each stage only sees the output of the previous stage, errors in one module propagate and compound downstream, for example a perception miss becomes a prediction error becomes a planning error. The reliance on detailed prior maps and localization infrastructure drives up both mapping and day-to-day operations cost. And because the pipeline is validated stage by stage, rare edge cases that fall between the cracks of any single module's test suite end up dominating the overall validation burden.

Despite these weaknesses, the deck argues the modular stack still matters today, even as newer end-to-end and BEV-based architectures have emerged. Industrial systems in production remain hybrid rather than fully end-to-end. Individual modules, especially perception and prediction, continue to be used as independent safety monitors layered on top of newer architectures. And for research and class projects, the modular stack remains a practical, well-understood baseline against which newer approaches can be compared.

## Key Concepts

- **Six-stage ordering (exact, per the deck):** Sensors -> Perception -> Localization & Map -> Prediction -> Planning -> Control. This is the canonical pipeline order; data flows strictly in this direction.
- **Reasons the modular architecture was chosen:** debuggable failure modes, an easier safety case and verification process, and the ability to mix classical robotics with deep learning within the same system.
- **Stated weaknesses ("Why it struggled"):** error propagation between modules, high map and operations cost, and rare edge cases dominating the validation effort.
- **Stated continuing relevance ("Why it still matters"):** industrial systems remain hybrid (not purely end-to-end), modules are still used as safety monitors, and the modular stack is a good baseline for research projects.
- This architecture represents the dominant design pattern specifically for the 2016-2020 period, implying it is a historical/contextual anchor point against which later architectural shifts (BEV, end-to-end) should be compared.

## Worked Examples

No numerical worked example for this topic; it is primarily conceptual.

## Practice Questions

**Q1.** List the six stages of the modular L4 stack in their correct order as described in the deck.

> **Answer:** Sensors, Perception, Localization & Map, Prediction, Planning, Control. Data flows strictly through the pipeline in this order, from raw sensor input to the final control/actuation output.

**Q2.** A company argues that a modular stack makes it easier to pass a regulatory safety audit than a monolithic end-to-end model. Which stated benefit of the modular architecture supports this argument?

> **Answer:** The deck lists "easier safety case and verification process" as a reason the modular architecture was chosen. Because each module has a defined contract, it can be validated and certified somewhat independently, rather than requiring certification of one opaque end-to-end system.

**Q3.** Explain the "error propagation" weakness of the modular stack using the pipeline order.

> **Answer:** Because each stage only consumes the output of the stage before it, a mistake introduced early (for example, a missed detection in Perception) is passed forward unchanged or amplified through Localization & Map, Prediction, Planning, and finally Control, rather than being corrected downstream. The deck lists this as one of the reasons the modular stack "struggled."

**Q4.** If modular stacks have known weaknesses, why does the deck say they still matter in systems built after 2020?

> **Answer:** The deck states industrial systems remain hybrid rather than fully end-to-end, that individual modules are still deployed as safety monitors alongside newer architectures, and that the modular design remains a good baseline for research projects, even as the field has moved toward BEV and end-to-end approaches.

**Q5.** Which stage comes immediately before Prediction, and which comes immediately after, in the deck's six-stage ordering?

> **Answer:** Localization & Map comes immediately before Prediction, and Planning comes immediately after Prediction, following the exact order: Sensors -> Perception -> Localization & Map -> Prediction -> Planning -> Control.

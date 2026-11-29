# Classical/Modular AV Stack (Sensors -> Perception -> Prediction -> Planning -> Control)

## Overview

Deck 3 presents the classical autonomous driving stack as a strict, ordered pipeline with five stages: Sensors, Perception, Prediction, Planning, and Control. Each stage consumes the output of the previous stage and produces a specific, well-defined output of its own. Sensors is the first stage and lists cameras, LiDAR, radar, and GNSS/IMU as its inputs, capturing raw information about the world. Perception then takes that raw sensor data and produces objects, lanes, free space, and occupancy, which is to say it detects, segments, and tracks structure out of the raw signal.

Prediction consumes Perception's output and is defined by a function distinct from Perception: forecasting agent futures and intent. Where Perception only detects what currently exists in the scene, Prediction reasons about what the detected agents will do next. Planning then consumes Prediction's forecasts and is responsible for route, behavior, and trajectory decisions, described in the deck as "maneuver and trajectory optimization." Finally, Control executes the planned trajectory, producing steering, throttle, and brake commands as the stable, real-time execution of whatever Planning has decided.

The deck explains that this stack became modular "by necessity," and explicitly lists the benefits that modularity provided: clear interfaces between stages, the ability to write unit tests for each stage independently, human-readable constraints at each interface, and easier construction of safety cases, since each stage's behavior and failure modes can be reasoned about somewhat independently. This made the classical stack interpretable and debuggable stage by stage.

However, the deck is equally explicit about the weaknesses this modularity introduces. Because information flows strictly forward through the pipeline, errors introduced early can accumulate: a systematic under-detection in Perception (for example, failing to detect an unusual vehicle shape) is inherited by Prediction and Planning, which both consume Perception's output as their input, and the error can compound rather than being independently corrected downstream. The deck names this weakness directly as error accumulation and brittle handoffs, alongside expensive HD-map dependence, limited open-world semantic reasoning, hand-engineered semantics, and weak common-sense reasoning. These weaknesses motivate the open research question the deck poses explicitly: "Which interfaces should remain explicit, and which should be learned?", framing the classical modular stack not as obsolete but as one end of a design spectrum against end-to-end learned alternatives.

## Key Concepts

- Pipeline order: Sensors -> Perception -> Prediction -> Planning -> Control.
- Sensors stage inputs: cameras, LiDAR, radar, GNSS/IMU.
- Perception stage output: objects, lanes, free space, occupancy (detecting, segmenting, and tracking from raw sensor data).
- Prediction stage function: agent futures and intent, built on top of what Perception has already detected; this is the defining distinction between Prediction and Perception.
- Planning stage function: route, behavior, and trajectory ("maneuver and trajectory optimization"), consuming Prediction's forecasts to decide what the vehicle should do next.
- Control stage function: steering, throttle, and brake, i.e., stable real-time execution of the trajectory Planning selected.
- Modularity benefits ("modular by necessity"): clear interfaces, unit tests, human-readable constraints, easier safety cases.
- Modularity weaknesses: error accumulation, brittle handoffs, expensive HD-map dependence, limited open-world semantic reasoning, hand-engineered semantics, weak common-sense reasoning.
- Error accumulation mechanism: because the stack is strictly forward-flowing, a missed detection in Perception is inherited and potentially compounded by Prediction and Planning, since each stage only has access to the prior stage's output, not independent verification.
- Open research question posed by the deck: "Which interfaces should remain explicit, and which should be learned?", framing the strengths/weaknesses tradeoff as an active design choice rather than a settled matter.

## Worked Examples

The source material contains one clear structural example: tracing a single failure through the pipeline.

- Setup: Perception systematically under-detects an unusual vehicle shape (an object class it was not well-trained to recognize).
- Step 1 (Perception): the object is missed or misclassified, so it does not appear correctly in Perception's output (objects, lanes, free space, occupancy).
- Step 2 (Prediction): since Prediction consumes Perception's output as its input, it cannot forecast the future trajectory/intent of an agent it was never told exists, or it forecasts incorrectly based on a wrong detection.
- Step 3 (Planning): since Planning consumes Prediction's forecasts, it makes a route/behavior/trajectory decision without accounting for the missed object, inheriting the original Perception error.
- Step 4 (Control): Control executes the trajectory Planning selected, with no independent way to re-detect the missed object, since Control's role is execution, not sensing.
- Conclusion: this is precisely the "error accumulation" and "brittle handoffs" weakness named in the deck; because information flows strictly forward through five discrete stages, an early-stage error is not independently corrected by later stages and can compound.

## Practice Questions

**Q1.** List the five stages of the classical AV stack in order, and give the single-sentence output/function of each.

> **Answer:** Sensors (cameras, LiDAR, radar, GNSS/IMU) capture raw environmental data. Perception produces objects, lanes, free space, and occupancy from that raw data. Prediction forecasts agent futures and intent based on Perception's output. Planning decides route, behavior, and trajectory based on Prediction's forecasts. Control executes steering, throttle, and brake commands to carry out Planning's chosen trajectory.

**Q2.** What specifically distinguishes the Prediction stage from the Perception stage in the classical AV stack?

> **Answer:** Perception is limited to detecting, segmenting, and tracking what currently exists in the scene, producing objects, lanes, free space, and occupancy. Prediction goes a step further by forecasting what the detected agents will do next, their future trajectories and intent, which Perception itself does not do.

**Q3.** Name the four specific benefits the deck attributes to the classical stack's modularity, and explain why these mattered.

> **Answer:** The deck lists clear interfaces, unit tests, human-readable constraints, and easier safety cases as the benefits of modularity. These mattered because they allowed each stage to be developed, tested, and reasoned about somewhat independently, making the system's behavior and failure modes interpretable and debuggable at each stage rather than only at the system level.

**Q4.** Describe the "error accumulation" weakness of the classical stack using a concrete example of a Perception failure.

> **Answer:** If Perception systematically under-detects an unusual object (for example, an irregularly shaped vehicle), that missed detection is passed forward as input to Prediction, which cannot forecast the future behavior of an agent it never correctly detected. Planning then makes a trajectory decision without accounting for that agent, since it only sees Prediction's (already degraded) output. Because the pipeline flows strictly forward with no independent cross-checking, the original Perception error compounds through Prediction and Planning rather than being corrected.

**Q5.** What open research question does the deck pose in response to the classical stack's tradeoffs, and what does it imply about the future of the stack's design?

> **Answer:** The deck poses the question, "Which interfaces should remain explicit, and which should be learned?" This implies that the classical fully modular stack and a fully end-to-end learned system represent two ends of a spectrum, and that future AV stack design is an open question of choosing which stage boundaries should remain hand-engineered and interpretable versus which should be replaced by learned, possibly less interpretable, components.

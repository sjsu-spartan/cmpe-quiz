# Classical/Modular AV Stack (Sensors -> Perception -> Prediction -> Planning -> Control)

> **Final exam weight:** this topic is not named in the instructor's final-exam outline, so it carries no stated weight. It is kept for cumulative review.

<!-- tags: module=unmapped | phase=pre | topic="Cumulative Review" | weight=0% -->

## Overview

The classical autonomous driving stack is structured as a strict, forward-flowing pipeline of five discrete stages: Sensors, Perception, Prediction, Planning, and Control. Each stage consumes the explicit output of the preceding stage and produces a well-defined intermediate representation for the next:

- **Sensors:** Cameras, LiDAR, radar, and GNSS/IMU capture raw environmental observations and ego-motion measurements.
- **Perception:** Detects, segments, and tracks structure from raw sensor streams, outputting objects, lanes, free space, and occupancy.
- **Prediction:** Consumes Perception's detections and forecasts surrounding agents' future trajectories and intent. Unlike Perception, which estimates what exists right now, Prediction models how those detected agents will behave next.
- **Planning:** Consumes Prediction's forecasts to make route, behavior, and trajectory decisions (maneuver and trajectory optimization) subject to goals, physical constraints, and safety risk.
- **Control:** Executes the planned trajectory through stable real-time steering, throttle, and brake commands.

The classical AV stack became modular by necessity. Dividing the system along explicit stage boundaries yielded four major engineering benefits:

- **Clear interfaces** specifying exact input and output schemas between teams and modules.
- **Independent unit tests** allowing Perception, Prediction, Planning, and Control to be verified separately.
- **Human-readable constraints** making intermediate outputs (bounding boxes, predicted paths, kinematic limits) inspectable and debuggable.
- **Easier safety cases** because failure modes can be isolated and argued stage by stage.

That same modularity introduces structural weaknesses. Because information flows strictly forward through hand-designed interfaces, early errors propagate and compound downstream, a failure mode known as **error accumulation** and **brittle handoffs**. If Perception systematically under-detects an unusual vehicle shape, Prediction cannot forecast an agent it never received, Planning optimizes a path blind to the obstacle, and Control faithfully tracks that unsafe path without independent sensing. Additional limitations include **expensive HD-map dependence**, **hand-engineered intermediate semantics**, **limited open-world semantic reasoning**, and **weak common-sense reasoning**.

Weighing these strengths (interpretability, unit testing, safety cases) against these weaknesses (error accumulation, brittle handoffs, narrow open-world semantics) leads to the central open architectural question in modern autonomy: **"Which interfaces should remain explicit, and which should be learned?"** Rather than treating modular and end-to-end stacks as an all-or-nothing choice, this question frames stack design as a spectrum balancing verifiability against end-to-end optimization.

## Key Concepts

- **Pipeline order:** Sensors -> Perception -> Prediction -> Planning -> Control.
- **Sensors stage:** Cameras, LiDAR, radar, and GNSS/IMU raw data acquisition.
- **Perception stage:** Outputs objects, lanes, free space, and occupancy by detecting, segmenting, and tracking from raw sensor data.
- **Prediction stage:** Forecasts surrounding agent futures and intent on top of Perception's current-scene detections.
- **Planning stage:** Performs route, behavior, and trajectory generation (maneuver and trajectory optimization) from predicted agent futures and ego goals.
- **Control stage:** Generates real-time steering, throttle, and brake commands for stable trajectory tracking.
- **Strengths of modularity ("modular by necessity"):** Clear interfaces, independent unit tests, human-readable constraints, and easier safety cases.
- **Weaknesses of modularity:** Error accumulation, brittle handoffs, expensive HD-map dependence, hand-engineered semantics, limited open-world semantic reasoning, and weak common-sense reasoning.
- **Error accumulation mechanism:** Strictly forward-flowing interfaces pass early misses (such as Perception under-detection) to downstream stages that have no independent raw-sensor recovery path.
- **Open architectural question:** "Which interfaces should remain explicit, and which should be learned?"

### ELI5

Picture an assembly line with five workers: sensors, perception, prediction, planning, and control. Each one only sees what the worker before them hands over. That makes it easy to check each worker separately. It also means that if the perception worker misses a strange trailer, nobody downstream ever hears about it, and control happily drives toward it. Chaining stages also multiplies their success rates, so a line of good workers can still fail fairly often. The open question is which hand-offs to keep explicit and which to let a model learn.

## Worked Examples

### Tracing Error Propagation and Serial Reliability Compounding

Consider an unusual vehicle (such as a low flatbed trailer carrying an irregular load) entering the vehicle's path in a strictly forward-flowing modular AV stack:

1. **Stage-by-stage failure trace:**
   - **Perception:** Under-detects or misclassifies the unusual trailer shape, omitting it from the output list of objects, lanes, free space, and occupancy.
   - **Prediction:** Consumes Perception's object list; because the trailer is absent, Prediction generates no future trajectory or intent forecast for it.
   - **Planning:** Consumes Prediction's forecasts and optimizes a route, behavior, and trajectory that passes through the occupied space.
   - **Control:** Tracks Planning's selected trajectory via steering, throttle, and brake with no independent perception path to detect the missed trailer.

2. **Quantitative serial error compounding:** Suppose on a rare edge-case scenario, Perception, Prediction, Planning, and Control succeed independently with probabilities $p_1 = 0.95$, $p_2 = 0.92$, $p_3 = 0.96$, and $p_4 = 0.99$. Without cross-stage recovery, end-to-end scenario success probability is the product:

$$P_{\text{sys}} = p_1 \cdot p_2 \cdot p_3 \cdot p_4 = 0.95 \times 0.92 \times 0.96 \times 0.99 \approx 0.831$$

Even though every individual module exceeds $92\%$ reliability, serial error accumulation yields an overall failure rate of $1 - 0.831 = 16.9\%$. If Perception recall on the unusual vehicle class drops to $p_1 = 0.60$, overall success drops to:

$$P_{\text{sys}}' = 0.60 \times 0.92 \times 0.96 \times 0.99 \approx 0.525$$

No improvement in Control ($p_4 \to 1.00 $) can overcome an upstream Perception miss in a strictly serial pipeline.

## Practice Questions

**Q1.** List the five stages of the classical modular AV stack in order and state the primary input or output of each.

> **Answer:** Sensors (cameras, LiDAR, radar, GNSS/IMU) capture raw measurements. Perception outputs objects, lanes, free space, and occupancy. Prediction outputs forecasts of agent futures and intent. Planning outputs route, behavior, and optimized trajectories. Control outputs real-time steering, throttle, and brake commands.

**Q2.** What distinguishes Prediction's role from Perception's role in the classical AV stack?

> **Answer:** Perception detects, segments, and tracks what currently exists in the scene (objects, lanes, free space, occupancy). Prediction builds on those detections to forecast what surrounding agents will do next, estimating their future trajectories and intent.

**Q3.** Name four engineering benefits that made the classical AV stack "modular by necessity," and four weaknesses that limit it.

> **Answer:** Benefits: clear interfaces, independent unit tests, human-readable constraints, and easier safety cases. Weaknesses: error accumulation, brittle handoffs, expensive HD-map dependence, and limited open-world semantic reasoning (alongside hand-engineered semantics and weak common-sense reasoning).

**Q4.** In a strictly forward-flowing modular stack with independent stage success probabilities, why is end-to-end success lower than any single stage, and what happens to it if Perception recall drops sharply?

> **Answer:** Success requires every stage to succeed, so end-to-end success is the product of the stage probabilities, which is below each individual value. If Perception recall drops, the product falls with it, and no improvement in Control can recover the loss, because downstream stages never receive the missed object. This illustrates upstream error accumulation.

**Q5.** Why is "Which interfaces should remain explicit, and which should be learned?" the central open architectural question emerging from the classical modular stack?

> **Answer:** Explicit hand-designed interfaces enable unit testing, human-readable constraints, and structured safety cases, but they also cause information loss, brittle handoffs, and error accumulation. Deciding which boundaries to keep explicit for safety verification and which to learn end-to-end defines the core tradeoff of modern AV stack design.

---

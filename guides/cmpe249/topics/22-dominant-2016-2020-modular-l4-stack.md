# The Dominant 2016-2020 Architecture: the Modular L4 Stack

> **Final exam weight:** this topic is not named in the instructor's final-exam outline, so it carries no stated weight. It is kept for cumulative review.

<!-- tags: module=unmapped | phase=pre | topic="Cumulative Review" | weight=0% -->

## Overview

From roughly 2016 through 2020, nearly every Level 4 (L4) robotaxi program converged on a single high-level software architecture: a **modular six-stage autonomy stack**. Data flows strictly through six sequential stages, each separated by a well-defined input/output contract:

1. **Sensors**
2. **Perception**
3. **Localization & Map**
4. **Prediction**
5. **Planning**
6. **Control**

Engineers chose this modular architecture for deliberate systems-engineering reasons. Breaking autonomy into explicit stages produces **debuggable failure modes**, allowing engineers to isolate which subsystem introduced an error. Explicit module contracts also yield an **easier safety case and verification process**, because individual stages can be unit-tested and validated semi-independently rather than certifying one monolithic black box. Finally, modularity lets teams **mix classical robotics with deep learning**, combining tools like Kalman filters, SLAM, and optimization-based planners with neural perception models inside one stack.

Despite those advantages, the modular stack exhibited three structural weaknesses that motivated later architectural shifts:

- **Error propagation between modules:** Because each stage consumes only the compressed output of the previous stage, upstream misses or estimation errors cascade and compound downstream rather than being jointly corrected.
- **High map and operations cost:** Maintaining centimeter-accurate prior HD maps and supporting localization infrastructure across expanding cities drives heavy mapping and operational expense.
- **Rare edge cases dominating validation:** Because verification focuses on individual modules and hand-crafted interfaces, rare corner cases that slip across module boundaries consume a disproportionate share of testing effort.

Even as bird's-eye-view (BEV) and end-to-end (E2E) architectures have gained prominence after 2020, the modular L4 stack remains relevant in three ways: production industrial systems remain **hybrid** rather than purely end-to-end, individual modules (especially perception and prediction) serve as independent **safety monitors** alongside learned planners, and the modular stack remains a well-understood **research baseline** for benchmarking newer approaches.

## Key Concepts

- **Canonical Six-Stage Ordering:**
  - `Sensors -> Perception -> Localization & Map -> Prediction -> Planning -> Control`
  - Raw sensor streams enter at the front and actuator commands exit at the back through explicit stage interfaces.
- **Why the Modular Architecture Was Chosen (2016-2020):**
  - **Debuggable failure modes:** Faults can be attributed to a specific stage (e.g., missed detection vs. poor trajectory optimization).
  - **Easier safety case and verification:** Defined module contracts allow component-level validation and clearer safety arguments.
  - **Mixing classical robotics and deep learning:** Combines learned perception (e.g., CNNs) with classical state estimation and control (e.g., Kalman filters, graph search, MPC).
- **Structural Weaknesses of the Modular Stack:**
  - **Error propagation between modules:** Upstream errors pass forward without raw sensor context and amplify downstream.
  - **High map and operations cost:** Heavy reliance on detailed HD maps and localization upkeep slows geographic scaling.
  - **Rare edge cases dominating validation:** Cross-module edge cases fall between unit test suites and drive validation cost.
- **Why the Modular Stack Still Matters After 2020:**
  - **Industrial systems remain hybrid:** Deployed production stacks combine learned components with structured modular subsystems.
  - **Independent safety monitors:** Classical or modular perception and prediction checks guard end-to-end or neural planners.
  - **Practical research baseline:** Provides an interpretable benchmark against which BEV and end-to-end systems are evaluated.

### ELI5

From 2016 to 2020, robotaxi teams built their software like a relay race with six runners: sensors, perception, localization and map, prediction, planning, and control. Each runner passes a fixed package to the next, so engineers can test each leg and find which one failed. The downside is that a mistake early on, such as a bad box around a cyclist, gets passed along and grows. Detailed HD maps were also costly to keep up. The modular stack still matters as a baseline and as a safety check next to learned planners.

## Worked Examples

### Example 1: Tracing Error Propagation Through All Six Stages

Consider a robotaxi approaching an urban intersection where a cyclist is partially occluded by a parked SUV:

1. **Sensors:** Multi-camera and LiDAR streams capture only the front wheel and handlebars of the cyclist.
2. **Perception:** Because of partial occlusion, the object detector outputs a low-confidence bounding box with a $25^\circ$ heading error and discards the raw point-cloud uncertainty at the module interface.
3. **Localization & Map:** The ego vehicle localizes accurately against the HD map, placing the misoriented cyclist box near the bike-lane boundary.
4. **Prediction:** Consuming only the deterministic box and skewed heading, the predictor forecasts the cyclist continuing straight along the curb instead of turning into the travel lane.
5. **Planning:** Trusting the predicted non-intersecting path, the planner maintains full cruise speed through the intersection.
6. **Control:** The low-level controller faithfully tracks the planned velocity until a late re-detection forces an abrupt emergency brake.

This sequence shows how discarding uncertainty across strict module boundaries causes an early Perception error to cascade through Prediction, Planning, and Control.

### Example 2: Mixing Classical Robotics and Deep Learning Across Stages

| Stage | Typical Algorithmic Paradigm | Representative Techniques |
| :--- | :--- | :--- |
| **1. Sensors** | Hardware acquisition & synchronization | Camera, LiDAR, radar, IMU, GNSS time-sync and calibration |
| **2. Perception** | Deep learning + geometric fusion | 2D/3D CNN or Transformer detectors, multi-object tracking |
| **3. Localization & Map** | Classical robotics | Kalman filters, NDT/ICP scan matching, factor-graph SLAM against HD maps |
| **4. Prediction** | Deep learning + kinematic priors | Agent motion forecasting networks, constant-velocity/lane-graph priors |
| **5. Planning** | Classical optimization / hybrid | Graph search, lattice planners, Model Predictive Control (MPC) |
| **6. Control** | Classical feedback control | PID, LQR, Stanley/Pure-Pursuit steering, longitudinal tracking |

## Practice Questions

**Q1.** List the six stages of the dominant 2016-2020 modular L4 autonomy stack in exact sequential order.

> **Answer:** The six stages in order are **Sensors -> Perception -> Localization & Map -> Prediction -> Planning -> Control**. Data progresses from raw sensor streams through intermediate representations to actuator commands.

**Q2.** Why did a modular stack make safety cases and regulatory audits easier than a monolithic end-to-end neural network?

> **Answer:** Each module exposes an explicit input/output contract, allowing engineers to unit-test, verify, and bound failure modes for Perception, Localization, Prediction, Planning, and Control semi-independently rather than attempting to certify a single opaque end-to-end black box.

**Q3.** Explain how error propagation arises across the six-stage modular pipeline.

> **Answer:** Because each stage consumes only the summarized output of the preceding stage, an upstream error (such as a missed detection or wrong heading in Perception) passes forward without raw sensor context and compounds through Localization & Map, Prediction, Planning, and Control rather than being corrected jointly.

**Q4.** Beyond error propagation, what other two operational weaknesses hindered the 2016-2020 modular L4 stack?

> **Answer:** The modular stack suffered from high HD map and operations cost (building and updating detailed prior maps across cities) and rare edge cases dominating the validation burden (corner cases falling across module interfaces).

**Q5.** Give three reasons why modular L4 architectures remain relevant even after the rise of BEV and end-to-end driving systems.

> **Answer:** Industrial production stacks remain hybrid rather than purely end-to-end, individual modular components continue to operate as independent safety monitors over learned planners, and the modular stack provides a clean, well-understood baseline for research comparisons.

---

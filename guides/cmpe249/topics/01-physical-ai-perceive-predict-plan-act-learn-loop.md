# Physical AI and the Perceive/Predict/Plan/Act/Learn Loop

> **Final exam weight:** this topic is not named in the instructor's final-exam outline, so it carries no stated weight. It is kept for cumulative review.

<!-- tags: module=unmapped | phase=pre | topic="Cumulative Review" | weight=0% -->

## Overview

Physical AI systems are autonomous agents that perceive the physical world, reason under uncertainty, act in real time, and learn from feedback. This framing defines Physical AI by a closed functional capability loop rather than by hardware traits. Running on embedded hardware instead of cloud servers does not by itself make a system Physical AI, nor does equipping a machine with specific sensors such as cameras or LiDAR.

That capability loop is structured as a five-stage architecture: Perception, Prediction, Planning, Control, and the Learning loop. Each stage owns a distinct engineering responsibility:

- **Perception:** Multi-sensor scene understanding that converts raw sensor streams into a structured view of the environment.
- **Prediction:** Forecasting agents, intent, and uncertainty to estimate how surrounding road users or actors will move next.
- **Planning:** Evaluating goals, constraints, and risk to choose the system's next maneuver or trajectory.
- **Control:** Stable real-time execution that converts the planned trajectory into actuator commands such as steering, throttle, and braking.
- **Learning loop:** Data collection, simulation, and evaluation that feed deployment outcomes back into model training and system updates.

Autonomy is modeled as a closed loop rather than a one-way sense-then-act pipeline because the Learning loop feeds operational data, simulation results, and evaluation findings back to improve the system over time. While Control closes a fast inner tracking loop on actuator state, the Learning loop closes the outer improvement cycle across deployments.

Removing any stage eliminates a specific capability. Deleting Prediction does not impair object detection or actuator execution, but it strips away the ability to anticipate other agents' future trajectories and intent, forcing Planning to react only to the instantaneous detected state. Deleting Planning leaves Control with no goal-directed, constraint-aware trajectory to track.

This five-stage loop also explains the distinction between Autonomous Driving and Intelligent Autonomous Systems. Autonomous Driving applies the loop specifically to on-road vehicles, whereas Intelligent Autonomous Systems generalizes the same perceive-predict-plan-act-learn loop across broader embodied domains such as robotics and industrial automation without excluding vehicles or removing the learning component.

## Key Concepts

- **Capability-based definition of Physical AI:** Defined by perceiving the physical world, reasoning under uncertainty, acting in real time, and learning from feedback, not by compute location or mandatory sensor hardware.
- **Five-stage loop sequence:** Perception, Prediction, Planning, Control, and the Learning loop wrapping back to update the system.
- **Perception:** Multi-sensor scene understanding that transforms raw sensor inputs into objects, geometry, and environmental state.
- **Prediction:** Modeling surrounding agents, their intent, and behavioral uncertainty over future horizons.
- **Planning:** Selecting goal-directed actions and trajectories under kinematic constraints and safety risk.
- **Control:** Executing planned trajectories reliably in real time via steering, throttle, braking, or equivalent robotic actuation.
- **Learning loop:** Closing the system cycle through fleet data, simulation, and evaluation so performance improves continuously across deployments.
- **Open-loop vs. closed-loop autonomy:** Stopping at Control yields a one-way sense-then-act pipeline with static capability; adding the Learning loop creates a closed improvement cycle.
- **Stage-ablation effects:** A system with only Perception and Control is purely reactive because it cannot forecast agent intent (Prediction) or weigh goals, constraints, and risk (Planning).
- **Autonomous Driving vs. Intelligent Autonomous Systems:** Intelligent Autonomous Systems generalizes the same five-stage loop beyond cars to diverse embodied physical domains.

### ELI5

Think of a delivery driver. They look around (perception), guess what the other drivers will do (prediction), pick a route and speed (planning), and work the wheel and pedals (control). After the shift they review what went wrong and adjust (the learning loop). A system that does all five steps and feeds results back into training is Physical AI. Having a camera or running on a small onboard chip is not enough by itself. Take away prediction and the driver can only react to what is right in front of them.

## Worked Examples

### Real-Time Loop Latency Budget vs. Offline Learning Loop

Consider an autonomous vehicle traveling at $v = 25\text{ m/s}$ ($90\text{ km/h} $) whose online autonomy stack runs at $f = 10\text{ Hz}$.

1. **Online cycle period:** Running at $10\text{ Hz}$ gives a per-cycle real-time budget of:

$$T_{\text{cycle}} = \frac{1}{f} = \frac{1}{10\text{ Hz}} = 100\text{ ms}$$

2. **Stage latency summation:** Suppose Perception takes $45\text{ ms}$, Prediction takes $20\text{ ms}$, Planning takes $25\text{ ms}$, and Control takes $5\text{ ms}$. The total online sense-to-act latency is:

$$T_{\text{online}} = 45 + 20 + 25 + 5 = 95\text{ ms} < 100\text{ ms}$$

3. **Distance traveled during one latency window:** While the vehicle processes a single sensor frame through Control, it moves forward by:

$$d = v \cdot T_{\text{online}} = 25\text{ m/s} \times 0.095\text{ s} = 2.375\text{ m}$$

4. **Role of the Learning loop:** Data logging, edge-case simulation, evaluation, and model retraining run asynchronously outside this $100\text{ ms}$ real-time budget. They close the outer improvement loop across driving sessions without delaying onboard real-time actuation.

## Practice Questions

**Q1.** Why is it inaccurate to define Physical AI simply as any AI model attached to physical sensors and motors?

> **Answer:** That definition focuses on hardware embodiment rather than system capability. Physical AI is defined functionally as systems that perceive the world, reason under uncertainty, act in real time, and learn from feedback. A machine with sensors and motors that lacks uncertainty reasoning or feedback-driven learning does not meet this functional definition.

**Q2.** State the one-line engineering responsibility of each of the five stages in the Physical AI loop.

> **Answer:** Perception performs multi-sensor scene understanding. Prediction forecasts agents, intent, and uncertainty. Planning selects actions using goals, constraints, and risk. Control provides stable real-time actuation (steering, throttle, braking). The Learning loop closes the cycle via data, simulation, and evaluation.

**Q3.** What specific system capability is lost if Planning is removed while Perception, Prediction, and Control remain intact?

> **Answer:** The system can still sense the environment (Perception) and forecast how surrounding agents might move (Prediction), but it loses the ability to translate goals, constraints, and safety risk into a deliberate trajectory. Control is left without a reasoned, goal-directed path to track.

**Q4.** Why must the combined latency of the online stages fit inside one cycle period, why is the Learning loop left out of that budget, and why does vehicle speed make an overrun more costly?

> **Answer:** Perception, Prediction, Planning, and Control run in sequence on each frame, so their summed latency must stay below the cycle period set by the loop frequency. The Learning loop runs asynchronously outside this budget and closes the outer improvement cycle across driving sessions. Distance traveled during one latency window is speed times latency, so a faster vehicle covers more distance before its action takes effect.

**Q5.** How does Intelligent Autonomous Systems relate to Autonomous Driving under this five-stage architecture?

> **Answer:** Intelligent Autonomous Systems generalizes the same perceive-predict-plan-act-learn loop used in Autonomous Driving to a wider set of embodied domains beyond cars, such as manipulation robots and industrial automation. It retains vehicles as a core domain and preserves real-time actuation and feedback learning.

---

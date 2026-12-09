# Agentic AI in the Autonomy Engineering Workflow

> **Final exam weight:** this topic is not named in the instructor's final-exam outline, so it carries no stated weight. It is kept for cumulative review.

<!-- tags: module=unmapped | phase=pre | topic="Cumulative Review" | weight=0% -->

## Overview

In autonomy engineering, agentic AI is **not just a chat interface**. Its core engineering role is acting as an active **controller for data, tools, memory, simulation, and evaluation**. Rather than passively answering conversational prompts outside the development stack, an agentic controller orchestrates multi-step engineering workflows across fleet logs, annotation pipelines, simulators, and verification records.

Three concrete workflows demonstrate how this controller role operates in practice:

- **Failure mining:** Systematically searching millions of miles of recorded fleet logs to surface rare failure modes, anomalies, and edge cases that manual log review cannot locate at scale.
- **Auto-labeling QA:** Auditing existing labels by cross-checking them against four independent consistency sources: **sensors**, **VLMs**, **maps**, and **rules**. This is a quality-assurance verification step distinct from generating the initial labels.
- **Safety case support:** Maintaining structured multi-hop traceability across four linked safety-assurance artifacts in sequence: **requirement -> test -> evidence -> model change**.

Across all of these applications, agentic AI accelerates offline development, verification, and data operations while operating within engineering tooling rather than acting as an unchecked real-time vehicle controller.

## Key Concepts

- **Core Principle (Controller vs. Chatbot):**
  - Agentic AI is not just a chat interface.
  - It operates as a **controller for data, tools, memory, simulation, and evaluation**, invoking external pipelines and preserving state across multi-step engineering investigations.
- **Failure Mining:**
  - Finding rare events, edge cases, and failure modes across **millions of miles of logs**.
  - Automates large-scale search and clustering over multi-modal telemetry that would be infeasible for manual reviewers.
- **Auto-Labeling QA:**
  - Cross-checking existing labels against **sensors, VLMs, maps, and rules**.
  - Distinct from initial label generation: QA detects inconsistencies (for example, a predicted bounding box floating outside drivable map geometry or contradicting LiDAR returns) before bad labels enter model training.
- **Safety Case Support:**
  - Tracing the four-link assurance chain in order: **requirement -> test -> evidence -> model change**.
  - Links safety specifications to verification tests, test outputs, and concrete software or model updates so release audits remain traceable.
- **Operational Boundary:**
  - Agentic workflows orchestrate offline engineering infrastructure (data mining, QA, simulation sweeps, regression evaluation, and safety traceability); they do not replace deterministic onboard safety controls or act as unchecked decision-makers in live driving loops.

### ELI5

An agentic AI here is less like a chatbot and more like a tireless lab assistant that can use the team's tools. It can search millions of miles of driving logs for rare failures, double-check existing labels against sensors, maps, and rules, and keep track of which requirement links to which test, result, and model change. All of this happens in the engineering workflow, offline. It does not take over the steering or make unchecked safety decisions in a live car.

## Worked Examples

### Example 1: End-to-End Agentic Investigation of a Merge-Zone Regression

Suppose fleet monitoring flags a sudden uptick in uncomfortable hard-braking events near highway merge ramps after a perception model update. An agentic engineering controller coordinates four steps across data, tools, memory, simulation, and evaluation:

1. **Failure mining (data + tools):** The agent queries millions of miles of fleet logs for hard-braking triggers ($a_{\text{long}} < -4.0\text{ m/s}^2 $) co-occurring with merge-lane map attributes, clustering 42 matching incidents.
2. **Auto-labeling QA (sensors + VLMs + maps + rules):** Before blaming the planner, the agent cross-checks the auto-labels on those 42 clips against LiDAR point returns, VLM scene descriptions, HD map gore-zone boundaries, and physical continuity rules. It identifies 14 clips where overhead sign reflections created false-positive ghost vehicle labels.
3. **Simulation and evaluation (simulation + evaluation + memory):** After quarantining bad labels and retraining, the agent dispatches targeted closed-loop merge-ramp stress tests in simulation, compares braking comfort and collision metrics against prior runs stored in memory, and confirms zero regressions on nominal highway benchmarks.
4. **Safety case support (traceability):** The agent updates the assurance chain linking the braking-safety **requirement** -> the new merge-ramp **test** suite -> the passing closed-loop **evidence** -> the candidate **model change** for human release review.

### Example 2: Distinguishing Initial Auto-Labeling from Auto-Labeling QA

| Aspect | Initial Auto-Labeling | Auto-Labeling QA |
| :--- | :--- | :--- |
| **Primary Goal** | Generate training labels from raw multi-sensor recordings | Audit existing labels to catch and quarantine errors |
| **Core Mechanism** | Sensor fusion, foundation models, VLM checks, and human audit | Cross-checking labels against **sensors, VLMs, maps, and rules** |
| **Example Catch** | Producing 3D boxes and tracks for vehicles in a newly uploaded log | Flagging an existing 3D car label that contradicts radar velocity and sits inside a solid building footprint on the map |

## Practice Questions

**Q1.** What is the core engineering distinction between treating agentic AI as a chatbot versus its actual role in an autonomy engineering workflow?

> **Answer:** Agentic AI is not just a chat interface; it is a controller for data, tools, memory, simulation, and evaluation. That framing positions it as active workflow infrastructure that executes queries, runs simulators, checks label quality, and tracks evaluation results across multi-step engineering loops rather than passively answering text prompts.

**Q2.** Define failure mining and explain why an agentic controller is well suited to perform it.

> **Answer:** Failure mining is the task of finding rare events and failure modes in millions of miles of fleet logs. An agentic controller is well suited to this task because it can systematically query, filter, and cluster massive multi-modal log archives using search tools and memory at a scale human reviewers cannot inspect manually.

**Q3.** How does auto-labeling QA differ from initial auto-labeling, and what four independent sources does it cross-check?

> **Answer:** Initial auto-labeling generates training labels from raw sensor recordings, whereas auto-labeling QA audits already-generated labels to catch errors before they corrupt training. Auto-labeling QA cross-checks labels against four sources: sensors, VLMs, maps, and rules.

**Q4.** List the four artifacts in the safety case support chain in order and explain the purpose of tracing them.

> **Answer:** The chain traces **requirement -> test -> evidence -> model change**. Maintaining this four-link chain ensures that every model update is backed by verified test evidence tied directly to explicit safety requirements during release audits.

**Q5.** Why must agentic AI remain bounded to engineering workflow control rather than acting as an unchecked vehicle driver?

> **Answer:** Agentic AI adds high value as an offline controller over data, tools, memory, simulation, and evaluation (supporting failure mining, auto-labeling QA, and safety case traceability), where human engineers review outcomes. Placing an unchecked agent directly inside safety-critical driving control loops would bypass deterministic safety bounds and verifiable release governance.

---

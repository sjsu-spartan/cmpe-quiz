## Group 1: Foundations of Physical AI and AV Architectures

Covers Parts 01 to 06 and 17 to 22 (Weeks 1 to 4).

### 1A. Physical AI Loop and SAE Automation Levels

- **Physical AI Loop:** `Perceive -> Predict -> Plan -> Act -> Learn` closed through real-world interaction and fleet data engines.
- **SAE Levels (L0 to L5):**
  - **L0 to L2:** Human monitors driving environment at all times (L2 provides combined lateral + longitudinal assist, e.g., lane centering + ACC).
  - **L3:** System monitors within its ODD; human must take over upon fallback request.
  - **L4:** System handles full fallback within a geofenced ODD (no human takeover required inside ODD).
  - **L5:** Full automation under all road and weather conditions without ODD limits.

### 1B. Classical Modular L4 Stack and Industry Platforms

- **Modular Pipeline:** `Sensors -> Localization/Mapping -> Perception (Detection/Tracking) -> Prediction -> Planning -> Control`.
- **Strengths:** Explicit debuggable interfaces, modular safety verification, clear separation of responsibilities.
- **Core Weakness:** Information and uncertainty are discarded across non-differentiable hand-designed interfaces (thresholded boxes, argmax tracks), and edge cases require brittle hand-coded rules.

### 1C. Safety Verification, Digital Twins, and Data Engine

- **Long-Tail Problem:** Rare events (debris, emergency vehicles, unusual road work) dominate failure modes; fleet **data engines** mine hard cases, auto-label them, and retrain iteratively.
- **Digital Twins and Closed-Loop Simulation:** Enable repeatable stress testing of rare safety-critical scenarios before on-road deployment.
- **Verification Principle:** Offline open-loop metrics (mAP, L2 displacement) do not guarantee closed-loop driving safety.

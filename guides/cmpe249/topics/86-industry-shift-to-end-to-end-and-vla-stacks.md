# Industry Shift to End-to-End Driving and VLA/VLM Stacks

> **Final exam weight:** Module 6, End-to-End Autonomous Driving and VLA Models: **20% of the exam** (post-midterm), the instructor's figure. Topic: End-to-end driving and UniAD, about **6.7% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M6 | phase=post | topic="End-to-end driving and UniAD" | weight=20.0% -->

## Overview

This topic covers the architectural transition from traditional modular autonomous driving pipelines to full deep learning, end-to-end (E2E) neural networks, and Vision-Language-Action (VLA) / Vision-Language Model (VLM) systems. It traces the two-step evolution from hand-coded planning to unified perception-planning networks and compares three real-world production deployments: Tesla FSD v12+, Li Auto OTA 6.4, and Xpeng P7.

## Key Concepts

- **Two-Stage Transition Toward End-to-End Driving:**
  - **Baseline (`Traditional + Deep Learning`):** A deep learning perception network outputs explicit intermediate representations (`Occupancy`, `Lanes`, `Objects`), which feed a traditional hand-coded planning module that computes `Steering & Acceleration`.
  - **Transition 1 (`Traditional + Deep Learning` -> `Full Deep Learning`):** The traditional rule-based planning module is replaced by a learned deep learning planning network, while explicit intermediate interfaces (`Occupancy`, `Lanes`, `Objects`) still sit between perception and planning.
  - **Transition 2 (`Full Deep Learning` -> `End To End`):** Perception and planning are fused into a single unified end-to-end neural network mapping sensor inputs directly to `Steering & Acceleration` without hand-crafted module boundaries.
- **Tesla FSD v12+ (Early 2024):**
  - Replaced traditional hand-coded planning/control modules with an end-to-end neural network.
  - Removed **300,000+ lines of C++ code** (`300k+`) in the shift away from explicit rule-based modules.
- **Li Auto OTA 6.4 (2024) Hybrid Stack:**
  - Keeps the traditional modular perception + planning pipeline active rather than discarding it outright.
  - Adds **E2E models** on top for complex driving scenarios such as **urban intersections** and **complex merges**.
  - Adds a **VLM (Vision-Language Model)** component to understand high-level road semantics and interact with voice and navigation commands.
- **Xpeng P7 (Camera-Primary VLA/VLM Stack and Turing AI Chips):**
  - Supports both **VLA (Vision-Language-Action)** and **VLM (Vision-Language Models)** so the vehicle can reason and respond to diverse driving scenarios.
  - Relies primarily on **cameras** for driver assistance functions rather than a LiDAR-heavy sensor suite.
  - Processes camera inputs on **three self-developed Turing AI chips**; each SoC provides **750 TOPS**, giving a total compute budget of $3 \times 750 = 2{,}250\text{ TOPS}$.
- **End-to-End Driving Research Themes (Four Core Areas):**
  - **Why E2E:** Avoiding information loss at hand-designed module interfaces.
  - **UniAD & co.:** Modular but differentiable architectures.
  - **Planning heads:** Evolution from `Regression -> vocabulary -> diffusion -> RL`.
  - **Evaluation:** Ego-status shortcuts, evaluation protocols, and closed-loop/pseudo-closed-loop benchmarks (`NAVSIM`, `Bench2Drive`).

### Common Pitfalls

- Confusing **Full Deep Learning** with **End-to-End**: in the two-transition progression, "Full Deep Learning" still separates perception and planning across explicit `Occupancy / Lanes / Objects` interfaces, whereas "End-to-End" merges perception and planning into one coupled network.
- Assuming every automaker dropped modular pipelines entirely like Tesla FSD v12: Li Auto OTA 6.4 explicitly keeps its traditional modular pipeline active alongside E2E and VLM components.
- Mixing up per-chip vs total compute on the Xpeng P7: **750 TOPS** is per Turing AI SoC, and **2,250 TOPS** is the combined compute across **three** chips.

### ELI5

In an old self-driving stack, one team drew a map of cars and lanes on paper (DL perception) and handed the paper to a rulebook driver written in C++ (traditional planning). Step 1 replaced the rulebook driver with a neural network that still read the paper map (Full Deep Learning). Step 2 merged both brains into one continuous network that looks at cameras and steers directly (End-to-End), while newer hybrid systems also add a language-trained copilot (VLM/VLA) to handle tricky signs, merges, and navigation instructions.

## Worked Examples

### Example 1: Xpeng P7 Onboard Compute Budget

Given Xpeng P7's hardware specification (3 Turing AI SoCs at 750 TOPS each):

$$\text{Total Compute} = N_{\text{chips}} \times \text{TOPS}_{\text{per SoC}} = 3 \times 750\text{ TOPS} = 2{,}250\text{ TOPS}$$

If a single VLM + VLA inference pass runs at 10 Hz (100 ms budget, illustrative rate) and utilizes 40% of peak compute ($0.40 \times 2{,}250 = 900$ effective TOPS), the platform delivers $900 \times 0.1\text{ s} = 90$ trillion operations per planning cycle.

### Example 2: Comparing Three Production Deployment Strategies

| System | Modular Pipeline Active? | E2E / VLA / VLM Role | Key Reported Metric or Hardware |
| :--- | :--- | :--- | :--- |
| Tesla FSD v12+ (early 2024) | No (traditional modules removed) | Unified E2E neural network | 300k+ lines of C++ removed |
| Li Auto OTA 6.4 (2024) | Yes (kept active) | E2E for urban intersections/complex merges + VLM for road semantics and voice/nav | Hybrid modular + E2E + VLM stack |
| Xpeng P7 | Camera-primary ADAS stack | Supports VLA and VLM for scenario reasoning and response | 3x Turing AI chips (750 TOPS each = 2,250 TOPS) |

## Practice Questions

**Q1.** Distinguish Transition 1 from Transition 2 in the evolution toward End-to-End autonomous driving.

> **Answer:** Transition 1 moves from Traditional + Deep Learning to Full Deep Learning by replacing the hand-coded rule-based planner with a deep learning planner, while keeping explicit intermediate outputs (`Occupancy`, `Lanes`, `Objects`) between perception and planning. Transition 2 moves from Full Deep Learning to End-to-End by merging perception and planning into one unified neural network that outputs steering and acceleration directly.

**Q2.** What major architectural change occurred in Tesla's FSD starting with v12 in early 2024?

> **Answer:** Tesla transitioned FSD to an end-to-end neural network with no traditional hand-coded planning modules, removing more than 300,000 lines of C++ code.

**Q3.** How does Li Auto's OTA 6.4 (2024) hybrid stack combine modular, E2E, and VLM components?

> **Answer:** Li Auto keeps its traditional modular perception and planning pipeline active, layers E2E models on top for challenging scenarios such as urban intersections and complex merges, and adds a VLM component to interpret road semantics and interact with voice and navigation commands.

**Q4.** Summarize the sensing, model paradigm, and onboard compute architecture of the Xpeng P7.

> **Answer:** The Xpeng P7 relies primarily on cameras for driver assistance, supports both VLA (Vision-Language-Action) and VLM (Vision-Language Models) to reason and respond to driving scenarios, and runs on three self-developed Turing AI chips rated at 750 TOPS each for a combined 2,250 TOPS.

**Q5.** What progression of planning heads and which evaluation benchmarks define the modern end-to-end driving landscape?

> **Answer:** Planning heads progressed along `Regression -> vocabulary -> diffusion -> RL`, while evaluation centers on ego-status shortcuts, evaluation protocols, and the `NAVSIM` and `Bench2Drive` benchmarks.

---

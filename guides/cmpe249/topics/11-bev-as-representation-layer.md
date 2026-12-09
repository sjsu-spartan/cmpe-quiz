# BEV as a Representation Layer (Design-Space Tradeoffs)

> **Final exam weight:** Module 5, Multi-Camera 3D Perception and 3D Occupancy Networks: **15% of the exam** (post-midterm), the instructor's figure. Topic: Multi-camera BEV paradigms, about **7.5% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M5 | phase=post | topic="Multi-camera BEV paradigms" | weight=15.0% -->

## Overview

Building a bird's-eye-view (BEV) representation involves choosing among five distinct construction methods, each trading a specific strength against a specific engineering cost rather than one approach dominating all scenarios. The core design question for autonomous driving representation layers asks: what spatial representation supports perception, prediction, planning, uncertainty, and auditability without becoming too expensive?

Because no single method optimizes all five requirements simultaneously, BEV architectures span five main design points:

- **IPM / Homography:** Projects camera pixels onto the ground plane using fixed projective geometry. It is fast and interpretable, but relies on a flat-ground assumption that breaks down on slopes, bumps, or elevated obstacles.
- **Depth-based lift:** Predicts per-pixel depth distributions to lift camera features into 3D frustums and pool them into BEV. It enables camera-only 3D reasoning, but suffers from depth uncertainty that smears distant objects radially.
- **Transformer BEV queries:** Uses learned spatial queries and cross-attention to pull features from multi-camera images into BEV cells. It captures long-range global context, at the cost of expensive attention computation.
- **LiDAR-camera fusion:** Projects both LiDAR points and camera features into a common BEV space. It combines accurate 3D geometry with rich semantics, but incurs sensor calibration and time-synchronization latency overhead.
- **Occupancy and voxel grids:** Models 3D space explicitly as occupied, free, or unknown cells. It uniquely prioritizes free-space and occlusion modeling, at the cost of heavy 3D memory usage and dense supervision requirements.

Choosing among these options depends on the operating domain. For instance, a warehouse robot driving on a known flat floor aligns well with IPM/Homography because the flat-ground assumption actually holds, leaving fast, interpretable execution as the decisive factor.

This representation layer also motivates moving "Beyond Boxes." Traditional 3D bounding-box detection only localizes predefined object classes. A fuller scene representation combines four complementary output categories:

- **Object boxes:** Discrete localized agents (vehicles, cyclists, pedestrians).
- **Vector maps:** Structured lane, divider, and road-topology polylines.
- **Occupancy:** Dense 3D cells labeled as occupied, free, or unknown, capturing irregular obstacles and blind spots.
- **Flow and future occupancy:** Motion fields or forecasted future occupancy states describing how occupied space evolves over time.

## Key Concepts

| BEV Construction Method | Primary Strength | Primary Weakness |
| :--- | :--- | :--- |
| IPM / Homography | Fast and interpretable | Flat-ground assumption |
| Depth-based lift | Camera-only 3D reasoning | Depth uncertainty |
| Transformer BEV queries | Long-range context | Expensive attention |
| LiDAR-camera fusion | Geometry plus semantics | Calibration and latency |
| Occupancy / voxels | Free space and occlusion modeling | Memory and supervision cost |

- **Core representation research question:** What representation supports perception, prediction, planning, uncertainty, and auditability without becoming too expensive?
- **Environment-to-method matching:** A method's primary weakness can become negligible when environmental constraints satisfy its underlying assumption (such as flat warehouse floors for IPM/Homography).
- **Beyond Boxes (four scene categories):** Object boxes, vector maps, 3D occupancy (occupied/free/unknown cells), and flow or future occupancy.
- **Why occupancy complements boxes:** Representing unknown vs. free space lets planners account for occluded regions and arbitrary non-box hazards (debris, overhangs, construction barriers), while flow/future occupancy captures scene dynamics.

### ELI5

There are five ways to turn camera views into a top-down map, and each one trades something away. The fast shortcut (IPM) assumes the ground is flat, so it works in a warehouse and fails on a hill. Depth-based lifting guesses depth for each pixel. Transformer queries let each map cell look up what it needs, at a high compute cost. Fusion adds LiDAR but needs careful calibration. Occupancy grids mark space as occupied, free, or unknown, but use a lot of memory. A good scene description also goes beyond boxes, adding lane maps, occupancy, and motion.

## Worked Examples

### Matching BEV Representations to Operating Constraints

Comparing three deployment environments illustrates how design tradeoffs govern method selection:

1. **Indoor warehouse robot on a known flat floor (strict compute budget):**
   - **Recommended method:** IPM / Homography.
   - **Reasoning:** The flat-ground assumption holds on a level warehouse floor, neutralizing IPM's core weakness. Its strength (fast, interpretable projection) makes it ideal for constrained onboard compute and straightforward debugging.
2. **Hilly rural highway with a camera-only sensor suite:**
   - **Why IPM fails:** Road elevation changes, crests, and slopes violate the flat-ground assumption, misplacing lane markers and distant vehicles in BEV.
   - **Recommended alternative:** Depth-based lift or Transformer BEV queries, which enable camera-only 3D reasoning without a flat-ground assumption, accepting depth uncertainty or higher attention compute as the tradeoff.
3. **Dense urban intersection with irregular obstacles and heavy occlusion (multi-sensor budget):**
   - **Recommended alternative:** LiDAR-camera fusion paired with occupancy/voxel modeling.
   - **Reasoning:** LiDAR-camera fusion pairs metric geometry with visual semantics (accepting calibration and latency costs), while occupancy/voxels explicitly model free space, irregular non-box obstacles, and occluded unknown regions (accepting higher memory and supervision costs).

## Practice Questions

**Q1.** List all five BEV construction methods along with the primary strength and primary weakness of each.

> **Answer:** IPM/Homography is fast and interpretable but relies on a flat-ground assumption. Depth-based lift provides camera-only 3D reasoning but suffers from depth uncertainty. Transformer BEV queries capture long-range context at the cost of expensive attention. LiDAR-camera fusion combines geometry and semantics at the cost of calibration and latency. Occupancy/voxels model free space and occlusion at the cost of memory and supervision overhead.

**Q2.** Which BEV representation uniquely prioritizes free-space and occlusion modeling as its primary strength, and what engineering costs does it introduce?

> **Answer:** Occupancy and voxel-based representations prioritize free-space and occlusion modeling by labeling 3D cells as occupied, free, or unknown. Their primary costs are high 3D memory consumption and expensive dense supervision.

**Q3.** State the five system properties targeted by the BEV representation research question and explain why no single method satisfies all of them cheaply.

> **Answer:** The five properties are perception, prediction, planning, uncertainty, and auditability, balanced against compute and memory cost. Because each BEV method trades a strength against a cost (for example, Transformer queries gain long-range context at high attention cost, while occupancy grids add free-space modeling at heavy memory and supervision cost), representation design is inherently a tradeoff exercise matched to system constraints.

**Q4.** A warehouse robot operates on a known flat floor under tight compute limits. Which BEV construction method fits best and why?

> **Answer:** IPM/Homography fits best. Because the warehouse floor is actually flat, IPM's primary weakness (the flat-ground assumption) is neutralized, leaving its primary strength (fast, interpretable projection) as the decisive advantage.

**Q5.** What four scene representation categories go "Beyond Boxes," and what does each add for downstream planning?

> **Answer:** The four categories are object boxes (discrete localized agents), vector maps (lane and road topology), occupancy (occupied, free, or unknown 3D cells for arbitrary obstacles and blind spots), and flow/future occupancy (expected motion and future occupied space over time). Together they capture road structure, drivable free space, occlusions, and dynamics beyond predefined object classes.

---

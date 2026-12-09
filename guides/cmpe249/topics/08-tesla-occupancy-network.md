# Tesla Occupancy Network

> **Final exam weight:** Module 5, Multi-Camera 3D Perception and 3D Occupancy Networks: **15% of the exam** (post-midterm), the instructor's figure. Topic: 3D occupancy networks, about **7.5% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M5 | phase=post | topic="3D occupancy networks" | weight=15.0% -->

## Overview

Tesla extended its HydraNet-based perception stack by adding a dedicated occupancy block, dividing the Perception module into two cooperating parts: HydraNet, which detects objects, signs, and lane lines, and the Occupancy Network, which predicts physical occupancy in 3D space. This split moves the world representation beyond class-based object detection toward a direct geometric map of which 3D regions around the vehicle are occupied.

The motivation for this shift is the "Beyond boxes" perspective. Bounding boxes are sparse and convenient, but they fail to capture free space, occlusion, road topology, and arbitrary static structure. An occupancy network instead predicts which 3D cells are occupied, including cells in unknown or occluded regions, without requiring the occupant to match a trained semantic category. An irregular obstacle such as fallen road debris still registers as occupied 3D space even if it belongs to no known detector class. A box-only detector built around fixed object classes can miss such hazards altogether.

This representation also changes downstream planning. Once volumetric occupancy and vectorized road representations replace a bare list of bounding boxes, planning shifts from reacting to discrete detections to acting within a continuous, dynamic world state. Key properties of the Tesla Occupancy Network include volumetric occupancy, multi-camera and video context, persistence through occlusions, adaptive spatial resolution where it matters, occupancy semantics, occupancy flow, efficient memory and compute, and an inference latency of roughly $10\text{ ms}$. Because the network combines multi-camera inputs with video history, it retains memory of previously observed occupied 3D cells when an object is temporarily blocked from view, unlike a per-frame box detector that drops the detection until the object reappears.

Finally, this 3D occupancy architecture is not restricted to passenger vehicles. Tesla shares the same occupancy network design with the Optimus humanoid robot, demonstrating that 3D geometric occupancy serves as a general perception layer across embodied robotic platforms.

## Key Concepts

- **HydraNet vs. Occupancy Network split:** Perception is divided into two cooperating blocks. HydraNet detects objects, traffic signs, and lane lines, while the Occupancy Network predicts 3D spatial occupancy.
- **"Beyond boxes" rationale:** Bounding boxes are compact for standard road actors, but they miss free space, occlusion boundaries, road topology, and irregular static geometry. Occupancy networks mark occupied 3D cells directly without requiring object classification first.
- **Class-independent hazard coverage:** Because occupancy asks whether a 3D cell is physically occupied rather than which trained class an object belongs to, unclassified obstacles (such as road debris or an overturned vehicle) still register as occupied space.
- **Core Occupancy Network properties:** Volumetric occupancy, multi-camera and video context, persistence through occlusions, higher resolution where it matters, occupancy semantics, occupancy flow, efficient memory and compute, and an approximate runtime of $10\text{ ms}$.
- **Persistence through occlusions:** Multi-camera geometry and temporal video context allow the network to maintain memory of previously observed occupied space across frames, whereas a purely per-frame detector loses an object as soon as another obstacle hides it.
- **Occupancy semantics and occupancy flow:** Beyond binary geometry, occupancy semantics assigns semantic meaning to occupied voxels, while occupancy flow estimates 3D motion of occupied regions over time to distinguish moving actors from static structure.
- **Planning in a dynamic world state:** Replacing box-only perception with occupancy and vectorized representations lets the planner evaluate continuous free space, occlusions, and motion rather than reacting only to discrete bounding boxes.
- **Cross-embodiment reuse:** Sharing the occupancy network between autonomous vehicles and Tesla Optimus shows that volumetric 3D occupancy generalizes from on-road driving to humanoid navigation and manipulation.

### Common Pitfalls

- **Assuming the Occupancy Network replaced HydraNet:** The Occupancy Network was added alongside HydraNet inside the Perception module; HydraNet still handles task-specific detections such as signs, lane lines, and standard objects.
- **Equating occupancy grids with class-dependent detection:** Occupancy predicts physical presence in a 3D cell independent of trained object categories, which is why it catches novel debris that class-based box detectors miss.
- **Treating occupancy as purely static or single-frame:** Tesla's design incorporates video context, persistence through occlusions, and occupancy flow, so it models dynamic 3D motion and temporal memory rather than isolated single-frame snapshots.
- **Assuming volumetric occupancy is always too slow for real-time control:** With an efficient memory and compute architecture, the network targets a runtime of approximately $10\text{ ms}$, well within onboard driving latency budgets.

### ELI5

Think of a bounding-box detector like a security guard who only writes down items from a printed checklist ("car", "truck", "cone"). If a fallen mattress lands in the lane, it is not on the checklist, so it might never get written down. An occupancy network is instead like a 3D grid of glowing cubes that lights up any cube filled with solid matter, even if the system has no name for what is there, and it remembers cubes that were lit a moment ago even when another car briefly blocks the view.

## Worked Examples

This topic is primarily conceptual; the two brief calculations below illustrate what the reported $\approx 10\text{ ms}$ runtime and temporal persistence mean in a real-time perception budget (using an illustrative $30\text{ FPS}$ camera rate).

**1. Real-time frame budget at $10\text{ ms}$ latency.**

At a camera frame rate of $30\text{ FPS}$, each frame interval is:

$$T_{\text{frame}} = \frac{1000\text{ ms}}{30} \approx 33.3\text{ ms}$$

With an Occupancy Network runtime of $t_{\text{occ}} \approx 10\text{ ms}$, the occupancy module consumes:

$$\frac{t_{\text{occ}}}{T_{\text{frame}}} = \frac{10\text{ ms}}{33.3\text{ ms}} \approx 30\%$$

of the single-frame time budget, leaving roughly $23.3\text{ ms}$ for HydraNet heads, vector lane extraction, and downstream planning (or supporting up to $1000 / 10 = 100\text{ Hz}$ maximum throughput in isolation).

**2. Occlusion persistence window across consecutive frames.**

Suppose a pedestrian steps behind a delivery van for $5$ consecutive frames at $30\text{ FPS}$ (an assumed duration). The occlusion lasts:

$$\Delta t = 5 \times 33.3\text{ ms} \approx 167\text{ ms}$$

A per-frame bounding-box detector drops the pedestrian during all $5$ occluded frames. By fusing multi-camera observations with video context, a persistent occupancy network retains the occupied 3D region and its occupancy flow state across the $167\text{ ms}$ gap so the planner continues to treat the occluded zone as hazardous.

## Practice Questions

**Q1.** How did adding the Occupancy Network split Tesla's Perception module, and what is each block responsible for?

> **Answer:** Perception was split into two cooperating blocks: HydraNet, which detects objects, traffic signs, and lane lines, and the Occupancy Network, which predicts 3D occupancy. This pairs class-based object detection with a direct geometric representation of physically occupied space.

**Q2.** Why do bounding-box detectors struggle with unusual obstacles such as road debris, and how does an occupancy network avoid that failure mode?

> **Answer:** Bounding-box detectors rely on recognizing objects from a fixed set of trained semantic classes, so an unfamiliar obstacle may fail to produce any detection. An occupancy network instead predicts whether each 3D cell is physically occupied regardless of object category, ensuring unclassified debris still registers as occupied space.

**Q3.** List the key properties of the Tesla Occupancy Network and explain what "persistent through occlusions" means in practice.

> **Answer:** Its key properties are volumetric occupancy, multi-camera and video context, persistence through occlusions, resolution where it matters, occupancy semantics, occupancy flow, efficient memory and compute, and an approximate runtime of $10\text{ ms}$. Persistence through occlusions means the network uses multi-camera and temporal video history to retain memory of previously observed occupied 3D space across frames when an obstacle temporarily blocks the view, unlike a per-frame detector that loses the object immediately.

**Q4.** How do occupancy and vectorized representations change the downstream planning problem compared to pure bounding-box detection?

> **Answer:** With bounding boxes alone, planning is limited to reacting to a sparse list of discrete detected objects. Adding volumetric occupancy and vectorized road structure reframes planning as acting within a continuous, dynamic world state that captures free space, occlusions, static structure, and moving occupancy.

**Q5.** What robotic platform beyond autonomous cars shares Tesla's occupancy network design, and what does that reuse demonstrate?

> **Answer:** Tesla shares the occupancy network concept with Optimus, its humanoid robot. This reuse shows that 3D volumetric occupancy is not specific to highway driving; it serves as a general spatial perception layer across diverse embodied physical-AI systems.

---

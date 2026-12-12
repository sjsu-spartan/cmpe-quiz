# BEV Design Space (Tesla AI Day 2022, Xpeng XNGP, Xiaomi SU7)

> **Final exam weight:** Module 5, Multi-Camera 3D Perception and 3D Occupancy Networks: **15% of the exam** (post-midterm), the instructor's figure. Topic: Multi-camera BEV paradigms, about **7.5% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

## Overview

Bird's-eye-view (BEV) perception frames autonomous driving perception as a spatial representation problem rather than a sensor-counting or video-compression problem. Tesla's 2022 BEV architecture centers on one core question: how to lift raw sensor evidence into a common metric 3D world. In Tesla's pipeline, cameras feed raw 4-channel imagery with no image signal processor (ISP) applied, bypassing conventional color-correction and tone-mapping pipelines to preserve raw sensor information and reduce latency. Each camera stream undergoes rectification, followed by per-camera image featurizers built from RegNets and Bidirectional Feature Pyramid Networks (BiFPNs). A Spatial Attention module then lifts and fuses multi-camera features into a shared metric coordinate frame. Next, a Temporal Alignment block uses the vehicle's ego-trajectory to warp and align past spatial features into the current coordinate frame, enforcing multi-frame consistency. The output supports Queryable Occupancy: given any 3D coordinate $(x, y, z)$, the model returns an occupancy probability and semantic class, acting like an answer retrieved from spatial memory rather than a fixed static box list.

Across the autonomous driving industry, manufacturers converged on BEV perception while adopting markedly different sensor suites and software stacks:

- **Tesla (AI Day 2022):** Camera-only raw 4-channel no-ISP input, RegNet/BiFPN image featurizers, Spatial Attention, trajectory-driven Temporal Alignment, and Queryable Occupancy.
- **Xpeng XNGP:** The lecture 25 deck gives the compute for the Xpeng P7, which supports the same vision-language-action (VLA) and vision-language model (VLM) stack. It lists three in-house SoCs at 750 tera operations per second (TOPS) each (2,250 TOPS in total). The deck does not say the P7 is the XNGP platform, so the compute figure is attributed to the P7 here. The deck does not give the XNGP sensor suite, so the dual-LiDAR and 8-megapixel details below are not from the course slides. Dual-LiDAR sensors, 8-megapixel HD cameras, and the XNet BEV software architecture. Xpeng transitioned from "Perception 1.0" (per-camera 2D detection followed by human-crafted fusion rules) to "Perception 2.0" (XNet, a data-driven neural network producing 3D BEV outputs directly). On Xpeng's deployment timeline, City NGP (September 2022) launched urban driving using HD maps, whereas XNGP (March 2023) introduced a Transformer + BEV architecture.
- **Xiaomi SU7 Max:** Two NVIDIA Orin chips (compute figure not in the course decks), 1 light detection and ranging (LiDAR), 11 HD cameras, 3 millimeter-wave radars, and 12 ultrasonic radars. Its embodied end-to-end sensing and decision-making stack combines Adaptive BEV, AI road modeling, and a Super-Resolution Occupancy Network, backed by a three-part Data Engine (Shadow Mode, a 4D Truth Data System, and a Supercomputing Training Cluster).

Xpeng and Xiaomi both use high onboard AI compute for multi-sensor BEV perception. The course deck gives a compute figure only for Xpeng (2,250 TOPS across three SoCs). Their sensor counts and software architectures (XNet vs. Adaptive BEV and Super-Resolution Occupancy) are distinct.

## Key Concepts

- **BEV core question:** How to lift sensor evidence into a common metric world, treating perception as a 3D representation problem rather than sensor counting or compression.
- **Raw 4-channel, no-ISP input (Tesla):** Unprocessed camera sensor streams bypass conventional ISP stages before per-camera rectification and feature extraction.
- **Per-camera featurizers (RegNets + BiFPNs):** Placed immediately after per-camera Rectify and before Spatial Attention to extract multi-scale visual features.
- **Temporal Alignment:** Uses the vehicle's ego-motion trajectory to align past BEV feature volumes into the current coordinate frame for multi-frame consistency.
- **Queryable Occupancy:** Maps a continuous 3D query coordinate $(x, y, z)$ to an occupancy probability and semantic label, conceptually framed as retrieving an answer from spatial memory.
- **Occupancy volume upsampling:** The feature-to-occupancy tensor shape transition $[C, T, X, Y, Z] \to [C, 16X, 16Y, 16Z]$ aggregates the temporal dimension $T$ into the current-frame representation while upsampling each spatial axis $(X, Y, Z)$ by a factor of $16$ via deconvolution/upsampling.
- **Xpeng Perception 1.0 vs. Perception 2.0:** Perception 1.0 applied human-crafted sensor fusion rules after per-camera 2D detection; Perception 2.0 replaces rule-based fusion with XNet, a data-driven neural network outputting 3D BEV representations directly.
- **Xpeng milestones:** City NGP (2022.9) delivered urban driving with HD maps; XNGP (2023.3) moved to a Transformer + BEV architecture.
- **Xiaomi SU7 Max hardware and stack:** Dual NVIDIA Orin, 1 LiDAR, 11 HD cameras, 3 mmWave radars, 12 ultrasonic radars; Adaptive BEV, AI road modeling, and Super-Resolution Occupancy Network.
- **Xiaomi Data Engine:** Three components: Shadow Mode, 4D Truth Data System, and Supercomputing Training Cluster.
- **Hardware divergence across original equipment manufacturers (OEMs):** Industry convergence on BEV representations does not mean convergence on a single sensor suite or identical software stack, even when onboard compute budgets are similar.

### ELI5

Imagine eight cameras around a car, each seeing a different slice of the world. Bird's-eye-view perception merges them into one top-down map in real-world units, as if a drone were hovering overhead. Tesla's version can then be asked, for any point in 3D, whether something is there and what it is. The model builds a coarse 3D grid and then enlarges each axis by 16 times to get fine detail. Other carmakers also use BEV but with different sensors and software, so matching computing power does not mean matching designs.

## Worked Examples

### Tensor Shape and Voxel Upsampling in Queryable Occupancy

In Tesla's occupancy architecture, the temporal-spatial feature volume transforms from shape $[C, T, X, Y, Z]$ into a high-resolution current-frame occupancy volume of shape $[C, 16X, 16Y, 16Z]$.

- **Channel axis ($C $):** Preserved across the upsampling stage to carry occupancy and semantic feature channels.
- **Temporal axis ($T $):** Aggregated by temporal alignment and fusion into the current timestep, reducing the 5D temporal-spatial tensor to a 4D spatial volume.
- **Spatial axes ($X, Y, Z $):** Each spatial axis is upsampled by a factor of $16$ through deconvolution/upsampling layers.
- **Total 3D voxel expansion factor:** Because all three spatial dimensions scale by $16$, the total number of spatial voxels increases by:

$$16 \times 16 \times 16 = 16^3 = 4096$$

For example, if the coarse latent grid had spatial dimensions $X = 16, Y = 16, Z = 2$ ($512$ coarse cells), the $16\times$ per-axis upsampling expands it to $256 \times 256 \times 32 = 2{,}097{,}152$ fine voxels ($512 \times 4096 $). Running attention on the coarse latent grid keeps compute tractable, while upsampling and continuous $(x, y, z)$ querying recover fine geometric boundaries.

## Practice Questions

**Q1.** What core problem drives Tesla's 2022 BEV architecture, and why does framing BEV this way matter?

> **Answer:** The core problem is how to lift sensor evidence into a common metric world. Framing BEV as a spatial representation problem rather than a sensor-counting or compression problem guides every stage of the pipeline, from raw image feature extraction through cross-camera spatial attention, ego-motion temporal alignment, and metric 3D occupancy outputs.

**Q2.** Explain how Queryable Occupancy operates as a function, naming its input and output.

> **Answer:** Queryable Occupancy takes a 3D coordinate $(x, y, z)$ as input and outputs an occupancy probability along with semantic labels for that location. Conceptually, it treats the scene representation as spatial memory that can be queried at arbitrary 3D points rather than only reading a fixed list of bounding boxes.

**Q3.** Contrast Xpeng's Perception 1.0 and Perception 2.0 architectures.

> **Answer:** Perception 1.0 performed 2D detection independently on each camera view and fused the multi-camera 2D results using human-crafted rules. Perception 2.0 replaces that hand-engineered fusion stage with XNet, a data-driven neural network that produces 3D BEV outputs directly from multi-sensor inputs.

**Q4.** Summarize the Xiaomi SU7 Max perception hardware and name the three components of its Data Engine.

> **Answer:** The Xiaomi SU7 Max uses two NVIDIA Orin chips, 1 LiDAR, 11 HD cameras, 3 millimeter-wave radars, and 12 ultrasonic radars. Its Data Engine comprises Shadow Mode, a 4D Truth Data System, and a Supercomputing Training Cluster.

**Q5.** Xpeng and Xiaomi both use high onboard AI compute for BEV perception. Does similar compute imply identical sensor suites or BEV software stacks? Explain.

> **Answer:** No. Similar compute budgets reflect the substantial onboard AI compute required for real-time multi-sensor BEV perception, not identical hardware or software designs. Xpeng pairs dual LiDAR and 8MP cameras with XNet, whereas Xiaomi pairs 1 LiDAR, 11 cameras, 3 mmWave radars, and 12 ultrasonic radars with Adaptive BEV, AI road modeling, and a Super-Resolution Occupancy Network.

---

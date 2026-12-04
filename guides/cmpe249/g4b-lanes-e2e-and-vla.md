## Group 4B: Lanes, End-to-End Driving, and VLA/VLM Stacks

Covers Parts 12 to 16 and 85 to 89 (Week 13 L25, Post-Midterm).

### Tesla's Lanes Neural Network ("Language of Lanes")

- **Three Components:** Vision (`RegNet -> FPN -> Transformer -> Video Module`) + Map (`Navigation Map -> Lane Guidance Module` -> **Dense World Tensor**) + Language (**Autoregressive Decoder** -> sparse **Lanes Instances** + **Adjacency Matrix**).
- **Coarse-to-Fine Decoding:** Each step runs `Cross Attention -> Self Attention` stages through **Point Predictor Level 1** (coarse lookup-table index), **Point Predictor Level 2** (refined index), **Topology Type Predictor** (`"Start"`, `"Continue"`, `"End of sentence"`), Fork/Merge predictors, and **Spline Coefficient Predictor** (`Mx1, Mx2, ...`), feeding embeddings (`Embed1` to `Embed5`) back into Self Attention.
- **Auto-Labeling Machine:** Reconstructs 3D vector spaces using camera video + occupancy network + Language of Lanes + **Multi-Trip Reconstruction**, refined with **13,900 manual video-label corrections** (parked cars, trucks, curvy roads, parking lots).

### Four Driving Stack Paradigms and E2E Tradeoffs (Chen et al., TPAMI 2024)

1. **Classical Modular:** Thresholded boxes/argmax tracks across non-differentiable interfaces -> loses uncertainty.
2. **Differentiable Modular (`UniAD`, `VAD`, `SparseDrive`):** Explicit modules with auxiliary losses passing **continuous feature queries** trained end to end by planning loss.
3. **Monolithic E2E (`TransFuser`, `Tesla FSD v12`):** Single pixels-to-trajectory network (FSD v12 removed **300k+ lines of C++**); auxiliary heads only regularize.
4. **VLA (`EMMA`, `Alpamayo`, `Qwen-Drive`, `DriveVLM`):** VLM reasoning over cameras + nav text -> token or flow/diffusion action expert (e.g., Li Auto OTA 6.4 hybrid modular+E2E+VLM; Xpeng P7 camera-primary VLA/VLM on 3x Turing AI chips = **2,250 TOPS**).

- **Tradeoffs & Compromise:** E2E removes interface information loss, optimizes directly for driving, and scales with data, but hurts interpretability ("why did it brake?"), is data-hungry (ChauffeurNet: **30M examples still not enough** for pure cloning), and risks **causal confusion** (ego-status shortcuts). Most systems keep auxiliary perception/monitoring heads, let gradients flow end to end, and add an external rule-based or learned safety layer.

### Early E2E (2018 to 2022) and UniAD (CVPR 2023 Best Paper)

- **Early E2E:** `ChauffeurNet` (rendered top-down, perturbation synthesis essential), `Learning by Cheating` (privileged GT-BEV teacher -> front-RGB student, returning in 2025-26 as `Hydra-MDP`, `DriveZero`, `OPTED`), `TransFuser` (cameras + LiDAR BEV, GRU 4 waypoints), `ST-P3` (6 cameras, bicycle sampling + learned cost + GRU).
- **UniAD:** `6 cameras -> BEVFormer (200x200) -> TrackFormer + MapFormer -> MotionFormer -> OccFormer -> Planner`.
  - Total loss: $L = L_{\text{track}} + L_{\text{map}} + L_{\text{motion}} + L_{\text{occ}} + L_{\text{plan}}$ ($\lambda_{\text{imi}} = 1, \lambda_{\text{col}} = 2.5$).
  - Two-stage training: Stage 1 `track + map` (6 epochs); Stage 2 all five modules jointly (20 epochs).
  - Inference-only **Newton refinement** pushes waypoints out of predicted occupied cells.
  - Speed bottleneck: **1.8 FPS on A100** (~555.6 ms/frame), motivating `VAD`, `SparseDrive`, and `PARA-Drive`.

### Post-UniAD Planning Paradigms (Part 94)

- **Progression of planning heads:** regression, then vocabulary scoring, then diffusion, then RL. UniAD runs at 1.8 FPS on an A100, which motivated VAD, SparseDrive, and PARA-Drive.
- **Regression averaging:** when valid actions form a non-convex set (overtake or yield), an L1 or L2 regressor can output the average, which may be unsafe. Vocabulary and diffusion heads keep several modes.
- **PARA-Drive (parallel heads):** perception, prediction, and mapping heads co-train the BEV features while planning reads them without waiting. The paper reports about $3\times$ faster runtime.
- **VADv2 (vocabulary scoring):** discretize actions into a large set of trajectories and learn $p(a \mid o)$ over them. Each token is a full trajectory, so planning is one shot and multi-mode.
- **Hydra-MDP:** multi-target distillation from human and rule-based teachers into a multi-head decoder, with no non-differentiable post-processing.
- **DiffusionDrive:** truncated diffusion that starts from anchored Gaussians around trajectory anchors, which cuts denoising steps by $10\times$ and runs at $45$ FPS. It reaches $88.1$ PDMS on NAVSIM.
- Details come from the original papers, not the slides. The lecture may cover them differently.

### Lecture 26: Planning Heads, VLA Models, and World Models (Parts 100, 101, 102)

- **Regression averaging:** with modes at $-2$ m and $+2$ m equally likely, squared-error regression picks the mean $0$ m, which can be inside an obstacle. With mode probabilities $p$ and $1-p$ the minimizer is $2 - 4p$.
- **Vocabulary scoring:** $\tau^* = \text{Select}(\{\tau_i\}, \{\text{score}_\theta(\tau_i, \text{obs})\})$. The candidate set limits what can be chosen, and the scorer decides which wins. Hydra-MDP trains metric-specific score heads from privileged labels.
- **Diffusion training:** $z_k = \sqrt{\bar\alpha_k}\,x + \sqrt{1-\bar\alpha_k}\,\epsilon$ on a flattened trajectory $x$. The noise level index and the waypoint time index are different axes. DiffusionDrive trains a truncated schedule from anchors, and deleting steps from a full schedule is a different experiment.
- **VLA models in the deck:** EMMA (tokens out, built on Gemini), OmniDrive (scene tokens with a Q-Former, diffusion or transformer action decoding), ORION, MindVLA, and Alpamayo (reasoning backbone plus a diffusion action expert). Keep research papers, company disclosures, and shipped products separate as evidence.
- **Latency:** total latency is the sum of sensor encoding, reasoning, action sampling, and runtime overhead, so cutting diffusion steps only fixes one term. The deck gives no onboard timings, so numbers in the notes are illustrative.
- **World models:** a simulator generates observations for training and testing, a predictive representation feeds a planner, and the deployed policy is a third thing. Policy validation still needs reliable outcome measurements.

# UniAD: Planning-Oriented Differentiable Autonomous Driving

> **Final exam weight:** Module 6, End-to-End Autonomous Driving and vision-language-action (VLA) Models: **20% of the exam** (post-midterm), the instructor's figure. Topic: End-to-end driving and Unified Autonomous Driving (UniAD), about **6.7% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

## Overview

This topic covers **UniAD** (CVPR 2023 Best Paper), the canonical "modular but end-to-end differentiable" autonomous driving stack. UniAD preserves interpretable perception and prediction modules (`TrackFormer`, `MapFormer`, `MotionFormer`, `OccFormer`, and `Planner`) as transformer decoders connected via continuous queries rather than thresholded boxes, allowing every module to be trained jointly toward planning while exposing its compute bottleneck (`1.8 FPS` on an A100) that motivated faster successors (Vectorized Autonomous Driving (`VAD`), `SparseDrive`, Parallelized Modular Autonomous Driving (`PARA-Drive`)).

## Key Concepts

- **Query-Based Differentiable Modular Architecture:**
  - **Input and bird's-eye view (BEV) Encoding:** `6 cameras` feed a **BEVFormer encoder** producing a **`200 x 200` BEV feature grid**.
  - **Parallel Perception Decoders:** The BEV grid feeds **TrackFormer** (producing `track queries` for dynamic agents) and **MapFormer** (producing `map queries` for road elements).
  - **Motion Forecasting (`MotionFormer`):** Takes both `track queries` and `map queries` and applies **agent-agent, agent-map, and agent-goal attention** to forecast multi-agent motion.
  - **Future Occupancy (`OccFormer`):** Takes motion/scene context to predict **future occupancy**.
  - **Planning (`Planner`):** Combines an **ego query + BEV** with motion and occupancy representations to predict a trajectory, followed by **inference-only collision optimization with occupancy**.
  - **Core principle:** Every module is a transformer decoder, and modules exchange **continuous queries, not discrete bounding boxes**.
- **Joint Multi-Task Loss and Planning Loss Formula:**
  - Total end-to-end differentiable loss across all five modules:

$$L = L_{\text{track}} + L_{\text{map}} + L_{\text{motion}} + L_{\text{occ}} + L_{\text{plan}}$$

  - Explicit planning loss combining L2 trajectory imitation and inflated-box collision penalty:

$$L_{\text{plan}} = \lambda_{\text{imi}} \lVert \hat{\tau} - \tau^* \rVert_2 + \lambda_{\text{col}} \sum_{(\omega, \delta)} \omega \cdot \sum_{i, t} \text{IoU}\!\left(\text{ego box inflated by } \delta \text{ at } \hat{\tau}_t,\; \text{agent box } b_{i, t}\right)$$

  - Standard loss weights: **$\lambda_{\text{imi}} = 1$** and **$\lambda_{\text{col}} = 2.5$**.
- **Two-Stage Training Schedule:**
  - **Stage 1:** Train `track + map` (`TrackFormer` and `MapFormer`, starting from BEVFormer) for **6 epochs**.
  - **Stage 2:** Train **all five modules jointly** (`track`, `map`, `motion`, `occ`, `plan`) for **20 epochs** (`26` total epochs across both stages).
- **Inference-Only Newton Refinement:**
  - At inference time only (outside training gradients), a **Newton optimization refinement** pushes predicted waypoints away from predicted occupied cells (`OccFormer` output) to reduce collisions.
- **Reported nuScenes Performance and Compute Bottleneck:**
  - **nuScenes (UniAD protocol):**
    - L2 displacement error: **0.48 m / 0.96 m / 1.65 m** (at 1 s / 2 s / 3 s).
    - Collision rate: **0.05% / 0.17% / 0.71%** (at 1 s / 2 s / 3 s).
  - **Runtime cost:** **1.8 frames per second (FPS) on an NVIDIA A100** (~555.6 ms per frame), which directly motivated lighter vectorized/sparse/parallel successors: **VAD**, **SparseDrive**, and **PARA-Drive**.

### Common Pitfalls

- Confusing the training collision loss with the inference-only Newton step: training uses a differentiable **inflated-box intersection over union (IoU) collision term** weighted by $\lambda_{\text{col}} = 2.5$, whereas **Newton refinement** runs at **inference time only** using predicted occupied cells.
- Thinking UniAD trains all five modules from scratch in a single stage: Stage 1 pre-trains `track + map` for **6 epochs** from BEVFormer before Stage 2 trains all five modules jointly for **20 epochs**.
- Assuming `1.8 FPS` is fast enough for real-time 10 Hz or 20 Hz driving control: `1.8 FPS` corresponds to `555.6 ms/frame` on a datacenter A100, which is why efficiency-focused follow-ups (`VAD`, `SparseDrive`, `PARA-Drive`) became necessary.

### ELI5

UniAD is an assembly line of five transformer specialists: a tracker, a mapper, a motion forecaster, an occupancy forecaster, and a planner. Instead of handing each other stiff paper boxes that lose blurry details, they pass rich electronic notes (queries) so that when the final planner makes a mistake, feedback flows all the way back to improve the tracker and mapper too. At driving time, a quick Newton nudge pushes the planned dots away from any occupied cells. The catch is that running all five heavy specialists takes over half a second per frame on an A100 graphics processing unit (GPU).

## Worked Examples

### Example 1: Computing UniAD's Planning Loss

Suppose for a predicted trajectory $\hat{\tau}$ (illustrative values):

- Imitation L2 error $\lVert \hat{\tau} - \tau^* \rVert_2 = 0.80\text{ m}$.
- Weighted inflated-box collision IoU sum $\sum_{(\omega, \delta)} \omega \sum_{i, t} \text{IoU}(\cdot) = 0.12$.
- Using UniAD's weights $\lambda_{\text{imi}} = 1$ and $\lambda_{\text{col}} = 2.5$:

$$L_{\text{plan}} = (1)(0.80) + (2.5)(0.12) = 0.80 + 0.30 = 1.10$$

Notice that because $\lambda_{\text{col}} = 2.5$ is $2.5\times$ larger than $\lambda_{\text{imi}} = 1$, even a modest `0.12` weighted box overlap adds `0.30` to the loss, strongly pushing the trajectory away from nearby agents.

### Example 2: Comparing UniAD vs ST-P3 on nuScenes and Calculating Frame Latency

- **UniAD mean nuScenes L2 error:** $(0.48 + 0.96 + 1.65) / 3 = 3.09 / 3 = 1.03\text{ m}$.
- **UniAD mean nuScenes collision rate:** $(0.05 + 0.17 + 0.71) / 3 = 0.93 / 3 = 0.31\%$, compared to ST-P3's mean collision rate of $(0.23 + 0.62 + 1.27) / 3 \approx 0.71\%$ (less than half ST-P3's average collision rate).
- **UniAD per-frame latency on an A100:**

$$\text{Latency} = \frac{1000\text{ ms}}{1.8\text{ FPS}} \approx 555.6\text{ ms/frame}$$

## Practice Questions

**Q1.** Trace the five transformer decoder modules in UniAD starting from 6 cameras and explain what each module produces.

> **Answer:** Six cameras feed a BEVFormer encoder (`200 x 200` BEV grid). TrackFormer produces track queries and MapFormer produces map queries. MotionFormer attends over agent-agent, agent-map, and agent-goal interactions to forecast motion. OccFormer predicts future occupancy, and the Planner combines an ego query with BEV, motion, and occupancy to predict the driving trajectory, followed by inference-only occupancy collision optimization.

**Q2.** Write UniAD's planning loss $L_{\text{plan}}$, state the exact weights $\lambda_{\text{imi}}$ and $\lambda_{\text{col}}$, and explain the role of inflating the ego box by $\delta$.

> **Answer:** $L_{\text{plan}} = \lambda_{\text{imi}} \lVert \hat{\tau} - \tau^* \rVert_2 + \lambda_{\text{col}} \sum_{(\omega, \delta)} \omega \cdot \sum_{i, t} \text{IoU}(\text{ego box inflated by } \delta \text{ at } \hat{\tau}_t, \text{agent box } b_{i, t})$, with $\lambda_{\text{imi}} = 1$ and $\lambda_{\text{col}} = 2.5$. Inflating the ego box by safety margins $\delta$ penalizes near-misses before physical contact occurs, encouraging safe spatial clearance from surrounding agents.

**Q3.** Describe UniAD's two-stage training schedule and explain why Stage 1 precedes joint end-to-end training.

> **Answer:** Stage 1 trains TrackFormer and MapFormer for 6 epochs starting from a BEVFormer backbone; Stage 2 trains all five modules (`track`, `map`, `motion`, `occ`, `plan`) jointly for 20 epochs. Warming up tracking and mapping first provides stable agent and map queries before MotionFormer, OccFormer, and the Planner learn from them jointly.

**Q4.** How does UniAD's inference-only Newton refinement differ from its training-time collision loss?

> **Answer:** During training, the differentiable collision penalty computes IoU between inflated ego boxes and agent boxes inside $L_{\text{plan}}$ so gradients reshape upstream features. At inference time only, Newton refinement performs post-hoc numerical optimization to push predicted waypoints out of predicted occupied cells from OccFormer.

**Q5.** What is UniAD's runtime speed on an A100 GPU, why does it limit deployment, and which three follow-up systems were motivated by this cost?

> **Answer:** UniAD runs at 1.8 FPS on an A100 GPU, about 555.6 ms per frame, which is far above the 50 to 100 ms per frame needed for 10 to 20 Hz closed-loop control. This heavy compute cost directly motivated VAD, SparseDrive, and PARA-Drive.

---

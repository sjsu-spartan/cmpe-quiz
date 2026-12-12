# Occupancy Metrics: Voxel mIoU, Geo-IoU, RayIoU, and Tail-IoU

> **Final exam weight:** Module 5, Multi-Camera 3D Perception and 3D Occupancy Networks: **15% of the exam** (post-midterm), the instructor's figure. Topic: 3D occupancy networks, about **7.5% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

## Overview

Evaluating a 3D semantic occupancy network requires multiple metrics because each metric probes a different property of the predicted 3D grid.

- **Voxel mean intersection over union (mIoU)** compares predicted and ground-truth volumes voxel by voxel across semantic classes.
- **Geo-IoU** ignores semantic labels and scores binary occupied versus free geometry.
- **RayIoU** casts simulated light detection and ranging (LiDAR) rays from the ego vehicle and scores the class and depth of the first surface each ray hits.
- **Tail-IoU** macro-averages intersection over union (IoU) over rare, thin, or small classes so safety-critical obstacles are not masked by large background classes.

No single score captures full volumetric quality, surface collision accuracy, and rare-object recall at once. In addition, occupancy benchmarks depend on how ground-truth visibility masks mark observable versus occluded voxels, whereas object-level detectors are evaluated with box metrics such as mean average precision (mAP) and nuScenes Detection Score (NDS).

## Key Concepts

- **Voxel IoU and mIoU.** For each occupied semantic class $c$, voxel IoU compares predicted and ground-truth voxel sets:

$$
\text{IoU}_c = \frac{\text{TP}_c}{\text{TP}_c + \text{FP}_c + \text{FN}_c}
$$

  Mean IoU ($\text{mIoU} $) averages $\text{IoU}_c$ equally across all occupied semantic classes, answering whether the predicted dense 3D volume overlaps the ground-truth volume.
- **Strengths and weaknesses of voxel mIoU.**
  - *Strength:* Evaluates the entire visible 3D volume and checks full semantic occupancy agreement.
  - *Class frequency imbalance:* Large static classes (such as buildings or roads with thousands of voxels) vastly outnumber small actors (such as pedestrians with tens of voxels) in pooled voxel counts and unweighted training losses. Although class-averaged mIoU weights every class equally, extreme voxel imbalance still degrades rare-class learning and increases per-class IoU variance.
  - *Dense grid artifacts:* Discretizing continuous surfaces into voxels causes small spatial shifts at object boundaries to incur severe overlap penalties.
  - *Visibility-mask dependence:* Scores shift depending on how the ground-truth pipeline defines visible versus unobserved voxels.
- **RayIoU.** Predicting an object a few centimeters away from its true voxel boundary causes a steep drop in voxel IoU even when shape and distance are nearly correct. RayIoU addresses this by simulating LiDAR rays cast from the ego vehicle and scoring only the first visible surface along each ray:

$$
\text{RayIoU} = \mathbb{E}_{r,\,\delta} \Big[ \mathbb{I}\big(c_r = c_r^* \;\land\; \lvert d_r - d_r^* \rvert \le \delta\big) \Big], \quad \delta \in \{1, 2, 4\}\text{ m}
$$

  A ray counts as a true positive at threshold $\delta$ only when the predicted semantic class $c_r$ matches the ground-truth class $c_r^*$ and the surface depth error $\lvert d_r - d_r^* \rvert$ is at most $\delta$.
- **Strengths and weaknesses of RayIoU.**
  - *Strength:* Focuses on the visible surface where collisions occur and forgives sub-threshold voxel boundary misalignments when surface depth is accurate.
  - *Weakness:* Because each simulated ray terminates at the first hit surface, RayIoU ignores occluded or hidden volume (such as the interior of a truck or space behind a wall) and does not test full 3D scene completion.
- **Geo-IoU.** Collapses all occupied semantic categories into a single occupied class and evaluates occupied versus free space. It is well suited for basic collision-avoidance geometry tests, but it ignores semantic identity and cannot distinguish a plastic bag from a concrete pillar.
- **Tail-IoU.** Computes a macro average of class IoU over rare, thin, or small classes (such as traffic cones, debris, and bicycles). It prevents large background classes from hiding safety-critical failures, at the cost of high statistical variance and sensitivity to which classes are included in the tail set.
- **Occupancy and flow prediction.** Occupancy benchmarks often extend dense 3D semantic grids with per-voxel 3D velocity vectors (occupancy flow) for moving objects; voxel mIoU, Geo-IoU, RayIoU, and Tail-IoU evaluate the geometry and semantic occupancy portion rather than velocity accuracy.

| Metric | Primary Question | Main Strength | Main Caution |
| :--- | :--- | :--- | :--- |
| Voxel mIoU | Does the dense semantic volume overlap ground truth? | Full 3D semantic volume coverage | Dense grid artifacts, visibility-mask dependence |
| Geo-IoU | Is occupied space separated from free space? | Clean binary collision-geometry check | Ignores semantic identity |
| RayIoU | Does an ego ray hit the right class at the right depth? | Collision-relevant, forgives small boundary shifts | Does not assess hidden or occluded volume |
| Tail-IoU | Are rare, thin, or small classes recovered? | Prevents roads and buildings from hiding rare hazards | High variance, depends on tail-class definition |

### Common Pitfalls

- **Confusing pooled voxel IoU with class-averaged mIoU.** Large structures like buildings dominate pooled voxel counts and unweighted cross-entropy loss, whereas class-averaged mIoU assigns equal weight to every occupied class. A poor pedestrian IoU barely shifts pooled IoU but pulls class-averaged mIoU down sharply.
- **Assuming RayIoU tests 3D completion.** Rays stop at the first visible surface, so a model can score well on RayIoU while predicting inaccurate geometry behind walls or inside vehicles.
- **Treating Geo-IoU as sufficient for planning.** High Geo-IoU confirms obstacle geometry, but planners still need semantics to separate drivable hazards or light debris from rigid structures.
- **Over-interpreting small Tail-IoU swings.** Because rare classes have very few voxels per scene, small count changes cause large variance in Tail-IoU.

### ELI5

Imagine three graders scoring a 3D Lego model of a street. The first grader checks every tiny brick one by one (voxel mIoU) and deducts heavy points if a wall is shifted by a single stud. The second grader shines laser pointers from the driver's seat and checks whether each beam hits the right object at roughly the right distance (RayIoU), which reflects real driving risk but cannot see behind walls. The third grader focuses exclusively on tiny rare pieces like traffic cones and bicycles (Tail-IoU) so huge buildings cannot hide missed hazards.

## Worked Examples

**1. Class IoU versus class-averaged mIoU.** Suppose a building has $10{,}000$ ground-truth voxels with $\text{TP} = 9{,}000$, $\text{FP} = 500$, and $\text{FN} = 1{,}000$. A pedestrian has $10$ ground-truth voxels with $\text{TP} = 2$, $\text{FP} = 3$, and $\text{FN} = 8$.

$$
\text{IoU}_{\text{building}} = \frac{9{,}000}{9{,}000 + 500 + 1{,}000} = \frac{9{,}000}{10{,}500} \approx 0.857
$$

$$
\text{IoU}_{\text{pedestrian}} = \frac{2}{2 + 3 + 8} = \frac{2}{13} \approx 0.154
$$

$$
\text{mIoU} = \frac{0.857 + 0.154}{2} \approx 0.506
$$

**2. Pooled voxel IoU versus class-averaged mIoU.** Pooling the same building and pedestrian counts gives $\text{TP} = 9{,}002$, $\text{FP} = 503$, and $\text{FN} = 1{,}008$:

$$
\text{IoU}_{\text{pooled}} = \frac{9{,}002}{9{,}002 + 503 + 1{,}008} = \frac{9{,}002}{10{,}513} \approx 0.856
$$

The pooled score closely tracks the building ($0.856$ vs. $0.857 $) because the pedestrian contributes almost no voxels, while class-averaged mIoU drops to $0.506$ because both classes carry equal weight.

**3. RayIoU across three simulated rays.** Evaluate over distance thresholds $\delta \in \{1, 2, 4\}\text{ m}$:

- *Ray 1:* Ground truth is car, predicted class is car, depth error $\lvert d - d^* \rvert = 1.5\text{ m}$. Passes $\delta = 2\text{ m}$ and $\delta = 4\text{ m}$, fails $\delta = 1\text{ m}$. Score $= \frac{2}{3} \approx 0.667$.
- *Ray 2:* Ground truth is car, predicted class is wrong. Fails both conditions at all thresholds. Score $= 0$.
- *Ray 3:* Ground truth is car, predicted class is car, depth error $\lvert d - d^* \rvert = 0.4\text{ m}$. Passes all three thresholds. Score $= 1$.

$$
\text{RayIoU} = \frac{\frac{2}{3} + 0 + 1}{3} = \frac{5}{9} \approx 0.556
$$

**4. Boundary shift sensitivity.** Consider a thin object $2$ voxels wide whose prediction is shifted sideways by $1$ voxel. Along one row, only $1$ voxel overlaps out of a union of $3$ voxels, giving $\text{IoU} = \frac{1}{3} \approx 0.333$. If the voxel resolution is smaller than $1\text{ m}$ (for example $0.4\text{ m} $), a ray hitting the shifted surface still has depth error well under $1\text{ m}$ and passes the tightest RayIoU threshold.

## Practice Questions

**Q1.** Define voxel IoU and mIoU, and state one strength and two weaknesses of voxel mIoU.

> **Answer:** For class $c$, $\text{IoU}_c = \frac{\text{TP}_c}{\text{TP}_c + \text{FP}_c + \text{FN}_c}$ counted voxel by voxel, and $\text{mIoU}$ averages $\text{IoU}_c$ over all occupied classes. Strength: it evaluates the entire visible 3D volume for full semantic agreement. Weaknesses: severe class frequency imbalance (large structures dominate pooled counts and training loss, hurting rare-class accuracy) and dense grid artifacts (small boundary shifts produce large overlap penalties), along with sensitivity to how the visibility mask is constructed.

**Q2.** Write the RayIoU indicator formula and explain the two conditions required for a ray to count as correct.

> **Answer:** $\text{RayIoU} = \mathbb{E}_{r,\delta}[\mathbb{I}(c_r = c_r^* \land \lvert d_r - d_r^* \rvert \le \delta)]$ with $\delta \in \{1, 2, 4\}\text{ m}$. The first condition requires the predicted semantic class $c_r$ at the first hit surface to match the ground-truth class $c_r^*$. The second requires the absolute depth error $\lvert d_r - d_r^* \rvert$ along the ray to be at most $\delta$. Both must hold simultaneously.

**Q3.** Why does a rare class such as a pedestrian with very few voxels pull class-averaged mIoU down strongly, and how does this differ from pooled IoU?

> **Answer:** Class-averaged mIoU takes an unweighted mean of per-class IoU, so a low pedestrian IoU counts as much as a high building IoU despite the small voxel count. Pooled IoU sums counts across classes first, so the few pedestrian voxels barely change the result and the score tracks the large classes.

**Q4.** Why does mean RayIoU over rays that score full, partial, and zero credit still say nothing about hidden volume, and what aspect of 3D geometry can RayIoU not evaluate?

> **Answer:** Each ray scores by whether its first hit surface has the right class and a depth error within the thresholds, then scores are averaged over rays. Because each simulated ray stops at the first visible surface, RayIoU cannot evaluate hidden or occluded volume, leaving the interior of vehicles and space behind walls untested.

**Q5.** When should Tail-IoU be reported alongside voxel mIoU, and what is its main statistical drawback?

> **Answer:** Report Tail-IoU when recovering rare, thin, or small safety-critical classes (such as traffic cones, debris, and bicycles) matters, since macro-averaging over the tail prevents roads and buildings from hiding failures. Its main drawback is high variance due to low voxel and instance counts, as well as dependence on which classes are placed in the tail set.

---

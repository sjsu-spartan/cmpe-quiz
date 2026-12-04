# LiDAR-to-Depth Ground Truth, Depth Metrics, and Depth to Occupancy

> **Final exam weight:** Module 4, Monocular, Self-Supervised and Foundation Depth Estimation: **15% of the exam** (post-midterm), the instructor's figure. Topic: Projective geometry and depth ground truth, about **5.0% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

## Overview

A single camera image measures appearance, not metric distance. One pixel corresponds to a whole 3D ray, and a small nearby object can look like a large distant one, so metric depth from one image needs learned priors and calibration (Lecture 20, deck pages 16 and 17). Training and scoring such a network needs ground truth in metres. The deck builds it from LiDAR with no manual labels: transform each LiDAR point into the camera frame, project it with the camera matrix, and write the point's forward distance $z$ into the pixel it hits. The result is a sparse depth map $D$ plus a valid mask $M$.

The same lecture then covers how that depth is scored (AbsRel, SqRel, RMSE, RMSE_log, and the threshold accuracies $\delta_1$, $\delta_2$, $\delta_3$) and how a depth map is turned into a voxel occupancy grid with no learning (deck pages 21 to 26). This note adds what Part 42 (KITTI calibration chain) and Part 66 (SILog, scale-shift loss, AbsRel, $\delta_1$) do not spell out: collision handling and the valid mask, SqRel and RMSE_log, the arithmetic behind the $\delta_2$ and $\delta_3$ thresholds, and the depth-to-voxel index. For depth bins see Part 64. For occupancy labels and metrics see Parts 78 and 81.

## Key Concepts

- **Scale ambiguity (deck page 16).** Pixel $(u,v)$ maps to a ray, not a point. Intrinsics $K$ describe the projective camera. Extrinsics place each sensor. The deck writes the extrinsic map as:

$$
X_{\text{cam}} = R_{\text{cam}\leftarrow\text{ego}}\,(X_{\text{ego}} - t_{\text{cam}\to\text{ego}})
$$

  - Camera axes: $x$ right, $y$ down, $z$ forward. Ego axes: $x$ forward, $y$ left, $z$ up.
  - Inverting gives $X_{\text{ego}} = R^{\top} X_{\text{cam}} + t$, so the camera-to-ego rotation used later is $R_{c\to e} = R^{\top}$.
- **Relative vs metric depth (deck page 17).**
  - Relative depth has correct ordering and shape but an unknown global scale (the deck writes $\hat d_i = d_i / s$, and notes a shift is often unknown too).
  - Metric depth is in metres and is needed for distance, voxel lifting, collision checking, and planning. It is usually tied to one camera setup.
- **LiDAR to depth label, three steps (deck pages 21 and 22).**
  - Step 1, frame change: $X_{\text{cam}} = R_0^{\text{rect}}\, T_{\text{velo}\to\text{cam}}\, X_{\text{velo}}$ (Part 42 gives the full chain).
  - Step 2, projection: $(u', v', w)^{\top} = P_2 \,[X_{\text{cam}};\,1]$, then $u = u'/w$ and $v = v'/w$.
  - Step 3, label: $D(v,u) = X_{\text{cam}}.z$, the forward distance along the optical axis. This is not the Euclidean range $\sqrt{x^2+y^2+z^2}$.
- **Collision rule.** Several LiDAR points can land on one pixel (a wall behind a car). The nearest point, smallest $z$, wins. This mimics occlusion.
- **Output.** A sparse metric depth $D \in \mathbb{R}^{H\times W}$ and a binary mask $M \in \{0,1\}^{H\times W}$. Loss and evaluation use only $M = 1$.
- **Sparsity.** The deck says only about 4 to 5 percent of image pixels get LiDAR depth on KITTI, and KITTI metrics are computed exactly on those pixels.
- **Pitfalls.** Use the correct rectified matrix, keep only $z > 0$, clip to image bounds, and handle collisions. A point behind the camera ($z<0$) can still land on a valid-looking pixel after division (Part 42).
- **Error metrics (deck pages 23 and 24)** over the $N$ valid pixels, with prediction $\hat d_i$ and truth $d_i$:

$$
\text{AbsRel} = \frac{1}{N}\sum_i \frac{\lvert \hat d_i - d_i\rvert}{d_i}, \qquad
\text{SqRel} = \frac{1}{N}\sum_i \left(\frac{\hat d_i - d_i}{d_i}\right)^2
$$

$$
\text{RMSE} = \sqrt{\frac{1}{N}\sum_i (\hat d_i - d_i)^2}, \qquad
\text{RMSE}_{\log} = \sqrt{\frac{1}{N}\sum_i (\ln \hat d_i - \ln d_i)^2}
$$

  - AbsRel is the headline metric and measures proportional error. SqRel squares the relative error, so it acts as an outlier detector.
  - RMSE is in metres, so far-field errors dominate it. RMSE_log depends only on the ratio $\hat d_i / d_i$, so it balances near and far.
- **Threshold accuracy (deck page 25).**

$$
\delta_k = \frac{1}{N}\,\Big\lvert\Big\{ i : \max\!\Big(\frac{\hat d_i}{d_i}, \frac{d_i}{\hat d_i}\Big) < 1.25^{k} \Big\}\Big\rvert
$$

  - $1.25^1 = 1.25$, $1.25^2 = 1.5625$, $1.25^3 = 1.953125$.
  - The deck's "within 25, 56, and 95 percent" are rounded forms of these: 25 percent, 56.25 percent, 95.3125 percent excess over 1.
  - The test is strict ($<$), so a ratio of exactly 1.25 fails $\delta_1$.
- **Garg crop (deck page 25).** A fixed crop applied at evaluation. The deck says it skips the top of the image (sky, no valid depth) and unreliable LiDAR edges so that networks compare fairly.
- **Depth to occupancy (deck page 26).** Four steps with no learning:
  - Back-project: $X_{\text{cam}} = d\,K^{-1}[u, v, 1]^{\top}$.
  - Ego transform: $X_{\text{ego}} = R_{c\to e} X_{\text{cam}} + t_{c\to e}$.
  - Semantic tag: the point takes a class label.
  - Voxel splat:

$$
\text{index} = \left\lfloor \frac{X_{\text{ego}} - \text{origin}}{\text{voxel\_size}} \right\rfloor
$$

  - The deck calls this baseline weak by design. Its job is to quantify the headroom a learned completion model must close, since learned models (3D occupancy networks) fill hidden geometry and a back-projection cannot.
- **Corrections to loose wording on the slides.**
  - "Within 25 percent" is exact only on the over-prediction side. Because the test uses $\max(\hat d/d,\, d/\hat d)$, an under-prediction passes $\delta_1$ down to $\hat d > d/1.25 = 0.8\,d$, which is within 20 percent. Likewise $\delta_2$ accepts $\hat d > 0.64\,d$ and $\delta_3$ accepts $\hat d > 0.512\,d$.
  - AbsRel is called "scale-normalized". It is normalized by the true depth, but it is not scale-invariant: multiplying every prediction by 2 gives AbsRel $= 1.0$. Scale-invariant scoring needs an alignment step or SILog (Part 66).
- Background, not on the slides: a LiDAR and camera sit at different positions, so a LiDAR point on a far surface can project to a pixel where the camera actually sees a nearer object. Nearest-wins keeps only the nearest point per pixel, so it reduces but does not remove this mismatch.

### ELI5

A LiDAR measures real distances, so we drop each LiDAR dot onto the camera picture and write its distance on the pixel it lands on. If two dots land on one pixel, we keep the closer one, because the camera sees the front object. Scoring a depth guess then means checking only the pixels that have a written distance, and a plain depth map can be turned into a 3D grid of boxes by placing each pixel's point in the box that contains it.

## Worked Examples

**1. LiDAR points to a sparse depth label.** Use $P_2$-style intrinsics $f_x = f_y = 700$, $c_x = 620$, $c_y = 190$ with zero baseline term. Assume rectification is already applied, so each point is already an $X_{\text{cam}}$ in camera axes. Take two LiDAR points:

- Point A (foreground car): $X_{\text{cam}} = (0.8,\ 0.4,\ 8)$.
- Point B (wall behind it): $X_{\text{cam}} = (2.5,\ 1.25,\ 25)$.

Project A:

$$
\begin{bmatrix} u' \\ v' \\ w \end{bmatrix} =
\begin{bmatrix} 700(0.8) + 620(8) \\ 700(0.4) + 190(8) \\ 8 \end{bmatrix} =
\begin{bmatrix} 560 + 4960 \\ 280 + 1520 \\ 8 \end{bmatrix} =
\begin{bmatrix} 5520 \\ 1800 \\ 8 \end{bmatrix}, \quad u = \frac{5520}{8} = 690, \quad v = \frac{1800}{8} = 225
$$

Project B:

$$
\begin{bmatrix} u' \\ v' \\ w \end{bmatrix} =
\begin{bmatrix} 700(2.5) + 620(25) \\ 700(1.25) + 190(25) \\ 25 \end{bmatrix} =
\begin{bmatrix} 1750 + 15500 \\ 875 + 4750 \\ 25 \end{bmatrix} =
\begin{bmatrix} 17250 \\ 5625 \\ 25 \end{bmatrix}, \quad u = \frac{17250}{25} = 690, \quad v = \frac{5625}{25} = 225
$$

Both land on pixel $(690, 225)$. Their depths are $z = 8$ and $z = 25$. Nearest wins, so $D(225, 690) = 8$ and $M(225, 690) = 1$. The value 25 is discarded. (Keeping 25 would label a pixel on the car with the wall's distance.)

Two more points show the filters. $X_{\text{cam}} = (0, 0, -3)$ has $z \le 0$ and is dropped. $X_{\text{cam}} = (10, 0, 5)$ gives $u = 700(10)/5 + 620 = 2020$, outside a 1242 pixel wide image, so it is clipped.

Sparse fraction for a $1242 \times 375$ image: the image has $1242 \times 375 = 465{,}750$ pixels. Suppose 55,000 pixels hold a valid LiDAR depth:

$$
\frac{55{,}000}{465{,}750} \approx 0.1181 = 11.8\%
$$

The deck says about 4 to 5 percent for KITTI. At 4.5 percent the count is $0.045 \times 465{,}750 = 20{,}958.75$, about 20,959 pixels. The 55,000 figure is a made-up case for arithmetic and is not a KITTI statistic. In both cases most pixels have $M = 0$ and are never scored.

**2. Six metrics on five pixels.** True depths $d = [5, 10, 20, 40, 60]$ m, predictions $\hat d = [5.5, 9, 24, 30, 15]$ m. The last pixel is an outlier (predicted 15 for a true 60).

- Absolute relative errors: $0.5/5 = 0.10$, $1/10 = 0.10$, $4/20 = 0.20$, $10/40 = 0.25$, $45/60 = 0.75$.
- AbsRel: $(0.10 + 0.10 + 0.20 + 0.25 + 0.75)/5 = 1.40/5 = 0.28$.
- SqRel: $0.01 + 0.01 + 0.04 + 0.0625 + 0.5625 = 0.685$, then $0.685/5 = 0.137$.
- Squared errors in metres: $0.25,\ 1,\ 16,\ 100,\ 2025$. Sum $= 2142.25$. Mean $= 428.45$. RMSE $= \sqrt{428.45} \approx 20.70$ m.
- Natural-log ratios $\ln(\hat d/d)$: $\ln 1.1 = 0.09531$, $\ln 0.9 = -0.10536$, $\ln 1.2 = 0.18232$, $\ln 0.75 = -0.28768$, $\ln 0.25 = -1.38629$. Squares: $0.009084,\ 0.011101,\ 0.033241,\ 0.082761,\ 1.921812$. Sum $= 2.058$. Mean $= 0.4116$. RMSE_log $= \sqrt{0.4116} \approx 0.6416$.
- Ratios $\max(\hat d/d,\, d/\hat d)$: $1.100,\ 1.111,\ 1.200,\ 1.333,\ 4.000$.
  - $\delta_1$ (below 1.25): first three pass, so $3/5 = 0.60$.
  - $\delta_2$ (below 1.5625): first four pass, so $4/5 = 0.80$.
  - $\delta_3$ (below 1.953125): first four pass, so $4/5 = 0.80$.

Recheck, second pass: AbsRel numerators in metres are $0.5 + 1 + 4 + 10 + 45 = 60.5$. Dividing each by its own $d$ again gives $1.40$ in total, so $0.28$. Squared error shares: the outlier gives $2025/2142.25 \approx 94.5\%$ of the RMSE sum. Its share of the SqRel sum is $0.5625/0.685 \approx 82.1\%$ and of the RMSE_log sum is $1.9218/2.058 \approx 93.4\%$. One bad pixel dominates every squared metric, while AbsRel (0.75 of 1.40, 53.6 percent) and $\delta$ (one failed pixel out of five) react less.

**3. One pixel with depth to an ego voxel.** Intrinsics as in example 1 ($f = 700$, $c_x = 620$, $c_y = 190$). Pixel $(u, v) = (690, 225)$ with predicted depth $d = 16$ m.

Back-project:

$$
K^{-1}\begin{bmatrix}690\\225\\1\end{bmatrix} = \begin{bmatrix} (690-620)/700 \\ (225-190)/700 \\ 1 \end{bmatrix} = \begin{bmatrix} 0.1 \\ 0.05 \\ 1 \end{bmatrix}, \qquad X_{\text{cam}} = 16\begin{bmatrix}0.1\\0.05\\1\end{bmatrix} = \begin{bmatrix}1.6\\0.8\\16\end{bmatrix}
$$

Ego transform. Camera ($x$ right, $y$ down, $z$ forward) to ego ($x$ forward, $y$ left, $z$ up) gives

$$
R_{c\to e} = \begin{bmatrix} 0 & 0 & 1 \\ -1 & 0 & 0 \\ 0 & -1 & 0 \end{bmatrix}, \qquad t_{c\to e} = (1.5,\ 0.1,\ 1.5)\ \text{m}
$$

(an assumed mounting: 1.5 m ahead of the ego origin, 0.1 m left, 1.5 m up). Then

$$
X_{\text{ego}} = \begin{bmatrix} z_{\text{cam}} \\ -x_{\text{cam}} \\ -y_{\text{cam}} \end{bmatrix} + t = \begin{bmatrix} 16 + 1.5 \\ -1.6 + 0.1 \\ -0.8 + 1.5 \end{bmatrix} = \begin{bmatrix} 17.5 \\ -1.5 \\ 0.7 \end{bmatrix}
$$

Voxel index with origin $(-40, -40, -1)$ m and voxel size $0.4$ m:

$$
\left\lfloor \frac{17.5 + 40}{0.4} \right\rfloor = \lfloor 143.75 \rfloor = 143, \quad
\left\lfloor \frac{-1.5 + 40}{0.4} \right\rfloor = \lfloor 96.25 \rfloor = 96, \quad
\left\lfloor \frac{0.7 + 1}{0.4} \right\rfloor = \lfloor 4.25 \rfloor = 4
$$

The point falls in voxel $(143, 96, 4)$. Check: that voxel spans $x \in [17.2, 17.6)$, $y \in [-1.6, -1.2)$, $z \in [0.6, 1.0)$, and $(17.5, -1.5, 0.7)$ is inside. For an $80 \times 80 \times 6.4$ m range the grid is $200 \times 200 \times 16 = 640{,}000$ voxels, so the index is in bounds. If the predicted depth were $16.4$ instead of $16$, then $x_{\text{ego}} = 17.9$ and the index becomes $\lfloor 144.75 \rfloor = 144$: a depth error of one voxel length moves the point one voxel.

## Practice Questions

**Q1.** What does the LiDAR-to-depth procedure store in each labeled pixel, and what is the collision rule?

> **Answer:** It stores $X_{\text{cam}}.z$, the forward distance along the optical axis (not the Euclidean range). If several LiDAR points land on one pixel, the point with the smallest $z$ wins, which mimics occlusion because the camera sees the foreground object.

**Q2.** Why are depth metrics computed only where $M = 1$, and what fraction of pixels is that on KITTI according to the deck?

> **Answer:** LiDAR gives depth only at pixels where a point landed, so only those pixels have ground truth. The deck says about 4 to 5 percent of pixels receive LiDAR depth, so the rest are not scored. The Garg crop further drops the sky region and unreliable LiDAR edges.

**Q3.** The deck lists $\delta_2$ as "within 56 percent" and $\delta_3$ as "within 95 percent". Where do those numbers come from?

> **Answer:** They are rounded forms of the thresholds on the ratio: $1.25^2 = 1.5625$ (56.25 percent above 1) and $1.25^3 = 1.953125$ (95.3125 percent above 1). A pixel counts when $\max(\hat d/d,\, d/\hat d)$ is strictly below the threshold.

**Q4.** Compute AbsRel, SqRel, RMSE, and $\delta_1$ for true depths $[10, 25, 60]$ m and predictions $[8, 30, 90]$ m.

> **Answer:** Relative errors: $2/10 = 0.2$, $5/25 = 0.2$, $30/60 = 0.5$. AbsRel $= 0.9/3 = 0.30$. SqRel $= (0.04 + 0.04 + 0.25)/3 = 0.11$. Squared errors $4 + 25 + 900 = 929$, so RMSE $= \sqrt{309.67} \approx 17.60$ m. Ratios $1.25$, $1.20$, $1.50$: only $1.20 < 1.25$ passes, so $\delta_1 = 1/3$.

**Q5.** Back-project pixel $(560, 190)$ with depth $14$ m using $f = 700$, $c_x = 620$, $c_y = 190$, then find its voxel with $t_{c\to e} = (1.5, 0.1, 1.5)$, origin $(-40, -40, -1)$, voxel size $0.4$, and the axis conventions of Worked Example 3.

> **Answer:** $K^{-1}[560, 190, 1]^{\top} = (-60/700,\ 0,\ 1)$, so $X_{\text{cam}} = (-1.2,\ 0,\ 14)$. Ego: $x = 14 + 1.5 = 15.5$, $y = 1.2 + 0.1 = 1.3$, $z = 0 + 1.5 = 1.5$. Index: $\lfloor 55.5/0.4 \rfloor = \lfloor 138.75 \rfloor = 138$, $\lfloor 41.3/0.4 \rfloor = \lfloor 103.25 \rfloor = 103$, $\lfloor 2.5/0.4 \rfloor = \lfloor 6.25 \rfloor = 6$. Voxel $(138, 103, 6)$.

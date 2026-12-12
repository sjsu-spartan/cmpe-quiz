# Monodepth2: Self-Supervised Depth from Video

> **Final exam weight:** Module 4, Monocular, Self-Supervised and Foundation Depth Estimation: **15% of the exam** (post-midterm), the instructor's figure. Topic: Self-supervised monocular depth, about **5.0% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

## Overview

Training a monocular depth network normally needs per-pixel depth labels, which come from light detection and ranging (LiDAR) or stereo rigs and are expensive to collect. Monodepth2 removes the labels by turning depth estimation into view synthesis. A depth network predicts the depth of the current (target) frame, a pose network predicts how the camera moved to a neighbouring (source) frame, and the source image is warped into the target view. If depth and pose are right, the warped image matches the real target image, so the photometric difference is the training signal. This topic covers the Lecture 20 deck: the four equations (warping, photometric error, minimum over sources with auto-mask, edge-aware smoothness), the timeline slide that places Monodepth2 between supervised models and foundation models, and the scale limitation.

The method needs no labels but it also has no metric ruler. Scaling the whole scene and the camera translation by the same factor produces the same images, so the learned depth is correct only up to one global factor, as the deck states. Camera geometry for the warp is the pinhole model from Part 42 (KITTI calibration). The later zero-shot relative and metric models (Dense Prediction Transformer (DPT), Depth Anything) are covered in Parts 65 and 66, including the scale-shift-invariant loss, and are not repeated here.

## Key Concepts

- **Timeline** (deck, Lecture 20 "Monocular depth: timeline and self-supervision"):
  - Supervised regression: Eigen et al. (2014) reach absolute relative error (AbsRel) 0.203 on KITTI, AdaBins (2021) reach 0.058, trained with direct supervision such as LiDAR.
  - Self-supervised from video: SfMLearner (2017) and Monodepth2 (2019). The deck reports Monodepth2 at AbsRel 0.115 without depth ground truth during training.
  - Zero-shot relative: MiDaS, DPT, Depth Anything (Part 65, Part 66).
  - Zero-shot metric and multi-view: ZoeDepth, Metric3D, Depth Pro.
- **Pipeline.** Frames $I_{t-1}, I_t, I_{t+1}$ go in. DepthNet and PoseNet produce depth and pose, the source frames are warped to the target view, and a photometric loss with a smoothness term trains both networks.
  - **DepthNet:** a ResNet-18 U-Net that predicts a depth map $D_t$ for the target frame.
  - **PoseNet:** a ResNet-18 that takes the target and one source frame stacked as 6 channels (two RGB images) and predicts the 6-DoF relative pose $T$ (3 rotation and 3 translation parameters).
- **View synthesis.** With intrinsics $K$ and relative pose $T_{t\to s}$:

$$
p_s \sim K\, T_{t\to s}\, D_t(p_t)\, K^{-1} p_t, \qquad I_{s\to t}(p_t) = I_s(p_s)
$$

  - $K^{-1}p_t$ turns the pixel into a ray. Multiplying by $D_t(p_t)$ gives a 3D point in the target camera frame.
  - $T_{t\to s}$ moves that point into the source camera frame. $K$ projects it to the source pixel $p_s$ (after dividing by the third coordinate, which is what $\sim$ means).
  - $p_s$ is fractional, so $I_s(p_s)$ is read with bilinear sampling.
- **Photometric error.** The deck combines structural similarity and per-pixel L1 distance:

$$
pe(I_a, I_b) = \frac{\alpha}{2}\bigl(1 - \text{SSIM}(I_a, I_b)\bigr) + (1 - \alpha)\,\lVert I_a - I_b \rVert_1, \qquad \alpha = 0.85
$$

  - The deck says the total error "heavily favors structural similarity index (SSIM)". With $\alpha = 0.85$ the weights are $0.425$ on $1 - \text{SSIM}$ and $0.15$ on L1.
- **Minimum over sources.** Instead of averaging the error from the previous and next frames, take the smaller one:

$$
L_p = \min_{s \in \{t-1,\,t+1\}} pe(I_t, I_{s\to t})
$$

  - If a pixel is hidden in frame $t-1$ but visible in $t+1$, the minimum picks the valid view (the deck's occlusion argument).
- **Auto-mask.** A binary per-pixel mask keeps a pixel only if warping helped:

$$
\mu = \Bigl[\, \min_s pe(I_t, I_{s\to t}) < \min_s pe(I_t, I_s) \,\Bigr]
$$

  - $\mu = 1$ only when the warped source explains the target better than the unwarped source. The deck says this drops pixels of a static scene (camera not moving) and objects that move at the same speed as the camera, such as a car driving steadily ahead.
- **Edge-aware smoothness.** The deck regularizes the mean-normalized inverse depth $d^* = d / \bar d$:

$$
L_s = \lvert \partial_x d_t^* \rvert\, e^{-\lvert \partial_x I_t \rvert} + \lvert \partial_y d_t^* \rvert\, e^{-\lvert \partial_y I_t \rvert}
$$

  - Where the image has a strong edge, $e^{-\lvert \partial I \rvert}$ is small, so the depth is allowed to jump. On flat image regions the weight is near 1 and depth is pushed to be smooth.
- **Total loss.**

$$
L = \mu\, L_p + \lambda\, L_s, \qquad \lambda = 0.001
$$

- **Scale ambiguity.** The deck states the result is "correct only up to one global factor". The warp depends on depth and translation only through the ratio of the two, so a global scale on both leaves every warped image unchanged.
  - Background, not on the slides: evaluation on KITTI for monocular self-supervised models normally rescales each predicted depth map by the ratio of median ground-truth depth to median predicted depth before computing AbsRel. The 0.115 figure should therefore be read as scale-aligned, and it is not a like-for-like comparison with a metric-trained model such as AdaBins.
  - Background, not on the slides: networks of this family usually output inverse depth (disparity) and convert it to depth. The deck's smoothness term is written on inverse depth $d$, while its other formulas use depth $D_t$.

### ELI5

Imagine you take two photos while walking forward. If you guess how far away everything is and how far you walked, you can redraw the first photo from the second photo's viewpoint. When the redrawn photo looks like the real one, your guesses were good. The catch is that a toy town seen from close up looks exactly like a real town seen from far away, so the photos alone cannot tell you the real size.

## Worked Examples

**1. One-pixel reprojection.** Use $f_x = f_y = 700$, $c_x = 320$, $c_y = 240$, target pixel $p_t = (400, 260)$, predicted depth $D_t = 10$ m. Camera axes: $x$ right, $y$ down, $z$ forward. The source camera is 1 m ahead of the target camera along $+z$ with no rotation, so $T_{t\to s}$ has $R = I$ and $t = (0, 0, -1)$ (a fixed point at depth $z$ in the target frame is at depth $z - 1$ in the source frame).

- Ray: $x = (400 - 320)/700 = 0.11429$, $y = (260 - 240)/700 = 0.02857$, so $K^{-1}p_t = (0.11429,\ 0.02857,\ 1)$.
- 3D point in the target frame: $10 \times$ ray $= (1.1429,\ 0.2857,\ 10)$.
- Point in the source frame: $(1.1429,\ 0.2857,\ 10 - 1) = (1.1429,\ 0.2857,\ 9)$.
- Projection: $u_s = 320 + 700 \times 1.1429 / 9 = 320 + 800/9 = 320 + 88.89 = 408.89$ and $v_s = 240 + 700 \times 0.2857 / 9 = 240 + 200/9 = 240 + 22.22 = 262.22$.

So $p_s \approx (408.9,\ 262.2)$. The offset from the principal point grew from $(80, 20)$ to $(88.9, 22.2)$, a factor $10/9 = 1.111$. The pixel moved radially away from the principal point because a source camera that moved forward is closer to the point (depth 9 instead of 10), so the point looks larger. If the source camera were 1 m behind instead, the depth would be $11$ and the result $(320 + 800/11,\ 240 + 200/11) = (392.7,\ 258.2)$: toward the principal point, offset factor $10/11$. The principal point itself (offset $0$) would not move in either case.

**2. Photometric error and minimum over sources.** For one pixel, source $t-1$ gives $\text{SSIM} = 0.8$ and $\text{L1} = 0.10$:

$$
pe = 0.425 \times (1 - 0.8) + 0.15 \times 0.10 = 0.425 \times 0.2 + 0.015 = 0.085 + 0.015 = 0.100
$$

Suppose source $t+1$ gives $pe = 0.060$ (the pixel is visible there). Then $L_p = \min(0.100, 0.060) = 0.060$. The mean would be $(0.100 + 0.060)/2 = 0.080$, which blends in the bad view. The minimum ignores the view where the pixel is hidden (illustrative numbers).

**3. Auto-mask decisions.**

- **Static camera.** The pose is the identity, so $p_s = K D_t K^{-1} p_t = D_t\, p_t$ in homogeneous coordinates, which is the same pixel $p_t$ for any depth. Then $I_{s\to t} = I_s$, and the warped errors equal the unwarped errors: $(0.100,\ 0.060)$ for both. Compare $\min$ warped $= 0.060$ with $\min$ unwarped $= 0.060$. Since $0.060 < 0.060$ is false, $\mu = 0$ and the pixel adds nothing to $L_p$. This is correct, because with no motion the loss carries no information about depth.
- **Moving camera.** Warped errors $(0.100,\ 0.060)$, unwarped errors $(0.20,\ 0.15)$: $0.060 < 0.15$, so $\mu = 1$ and the pixel contributes $0.060$ to $L_p$.
- **Object moving with the camera** (illustrative numbers): the object looks almost the same in every frame, so the unwarped error is tiny (say $0.01$). A rigid warp built from the camera motion moves it to the wrong place and gives a larger error (say $0.08$). Since $0.08 < 0.01$ is false, $\mu = 0$.

**4. Edge-aware smoothness and normalization.** Take three neighbouring inverse-depth values $d = (0.05,\ 0.10,\ 0.15)$. The mean is $0.10$, so $d^* = (0.5,\ 1.0,\ 1.5)$ and each horizontal step has $\lvert \partial_x d^* \rvert = 0.5$.

- On a flat image region ($\lvert \partial_x I \rvert = 0 $): penalty $= 0.5 \times e^{0} = 0.5$.
- At a strong image edge ($\lvert \partial_x I \rvert = 1 $): penalty $= 0.5 \times e^{-1} = 0.5 \times 0.368 = 0.184$.
- Multiply every $d$ by 3: $d = (0.15,\ 0.30,\ 0.45)$, mean $0.30$, so $d^*$ is unchanged and $L_s$ is unchanged. Normalization makes $L_s$ independent of the global depth scale.
- Total for a moving-camera pixel with $\mu = 1$, $L_p = 0.060$ and a smoothness value of $0.5$: $L = 0.060 + 0.001 \times 0.5 = 0.0605$. With $\lambda = 0.001$ the photometric term dominates.

**5. Scale ambiguity and median scaling.** Repeat Example 1 with the scene twice as large: depth $D_t = 20$ m and forward translation $2$ m.

- 3D point: $20 \times (0.11429,\ 0.02857,\ 1) = (2.2857,\ 0.5714,\ 20)$.
- Source frame: $(2.2857,\ 0.5714,\ 20 - 2) = (2.2857,\ 0.5714,\ 18)$.
- Projection: $u_s = 320 + 700 \times 2.2857/18 = 320 + 1600/18 = 408.89$ and $v_s = 240 + 400/18 = 262.22$.

The source pixel is identical to Example 1. In general, scaling depth and translation by $k$ gives $X_s/Z_s = kX/(kZ - kt_z) = X/(Z - t_z)$, so $k$ cancels. Images cannot reveal $k$, and the photometric loss is equal for $(D, t)$ and $(kD, kt)$.

Background, not on the slides: to compare with ground truth, scale the prediction by the ratio of medians. Suppose predicted depths $(4, 6, 8, 10, 14)$ and ground truth $(10, 14, 20, 24, 35)$ m. Medians are $8$ and $20$, so $s = 20/8 = 2.5$ and the scaled prediction is $(10, 15, 20, 25, 35)$.

- AbsRel before: $(0.6 + 0.571 + 0.6 + 0.583 + 0.6)/5 = 0.591$.
- AbsRel after: $(0 + 1/14 + 0 + 1/24 + 0)/5 = (0.0714 + 0.0417)/5 = 0.0226$.

The shape is nearly right and only the ruler was wrong. Median scaling uses ground truth at test time, so it is an evaluation convention and not a deployable metric depth method. In deployment, scale must come from a known camera height, wheel odometry, inertial measurement unit (IMU), or sparse LiDAR (compare Part 66).

## Practice Questions

**Q1.** Describe what DepthNet and PoseNet take as input and output, and how the photometric loss trains both without depth labels.

> **Answer:** DepthNet (ResNet-18 U-Net) takes the target frame and outputs a depth map $D_t$. PoseNet (ResNet-18) takes the target and a source frame stacked as 6 channels and outputs a 6-DoF relative pose $T$. Depth and pose are used to warp the source image into the target view with $p_s \sim K T_{t\to s} D_t(p_t) K^{-1} p_t$ and bilinear sampling. The photometric difference between the real target and the warped source is the loss, and its gradient flows back through the warp into both networks. No depth labels are involved.

**Q2.** Why does the loss use the minimum over source frames and not the mean?

> **Answer:** A pixel can be hidden (occluded) in one neighbouring frame but visible in the other. Warping from the frame where it is hidden gives a large error that is not caused by wrong depth. The minimum picks the view that matches, so occluded pixels do not corrupt the loss, while the mean would include the bad view. In Example 2 the minimum is $0.060$ and the mean $0.080$.

**Q3.** What does the auto-mask do, and for which cases does it set $\mu = 0$?

> **Answer:** $\mu = 1$ only if the minimum warped error is strictly lower than the minimum unwarped error. It sets $\mu = 0$ when the camera is static (warping changes nothing, so errors tie) and for objects moving at the same speed as the camera (they look unchanged between frames, so the unwarped source already matches). Those pixels would otherwise give meaningless or harmful depth gradients.

**Q4.** Write the photometric error $pe$ and say which term carries more weight at $\alpha = 0.85$. What does the deck say about the weighting, and what does it leave unexplained?

> **Answer:** $pe = \tfrac{\alpha}{2}(1 - \text{SSIM}) + (1 - \alpha)\lVert I_a - I_b \rVert_1$, so the SSIM term has weight $0.425$ and the L1 term has weight $0.15$. The deck only says the combination "heavily favors" SSIM and gives no reason for the value. Background, not on the slides: SSIM compares local structure and is less sensitive to brightness and contrast shifts between frames than raw L1, while L1 keeps a direct per-pixel color anchor.

**Q5.** Why is the self-supervised depth correct only up to a global scale, and what does median scaling do at evaluation?

> **Answer:** The warp depends on depth and translation only through their ratio, so multiplying both by $k$ produces the same source pixels and the same loss (Example 5, where depth 20 with translation 2 gives the same pixel as depth 10 with translation 1). Background, not on the slides: at evaluation each predicted map is multiplied by median(ground truth) / median(prediction) before computing error, which removes the unknown factor but uses ground truth, so it is not a way to get metric depth in deployment.

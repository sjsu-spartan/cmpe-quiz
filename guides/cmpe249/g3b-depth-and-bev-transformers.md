## Group 3B: Camera 3D, Depth Foundation Models, and BEV Representations

Covers Parts 07, 09 to 11, 64 to 75, and 77 (Weeks 11 to 12, Post-Midterm).

### Monocular Depth, DPT, and Depth Foundation Models

- **Depth Ambiguity:** Monocular camera projection loses scale; predicting discrete **depth probability distributions** over $D$ bins per pixel models depth uncertainty far better than single-value regression.
- **DPT (Dense Prediction Transformer):** Uses a ViT encoder and multi-stage **Reassemble + Fusion** decoder to produce crisp high-resolution depth maps with global receptive fields.
- **Depth Foundation Models:** Trained on massive mixed datasets with scale-and-shift-invariant losses (producing relative depth; metric depth requires camera intrinsics or metric fine-tuning).

### Explicit Depth Lifting to BEV (LSS, BEVDet, BEVDepth)

- **Lift-Splat-Shoot (LSS):** Predicts a context vector and categorical depth distribution at every pixel, computes their outer product to **lift** image features into a 3D frustum, and **splats** (sum-pools) frustum points into BEV pillars.
- **BEVDet / BEVDepth:** BEVDet builds a modular camera BEV detector (`Image Encoder -> View Transformer -> BEV Encoder -> Head`) with BEV-space data augmentation. **BEVDepth** adds camera-aware depth prediction and **explicit LiDAR depth supervision** during training, cutting depth-projection error sharply.

### Query-Based 3D/BEV Transformers and Sensor Fusion

- **BEVFormer:** Replaces explicit depth lifting with dense BEV queries using **Spatial Cross-Attention** (projecting 3D reference points into camera views via deformable attention) and **Temporal Self-Attention** (aligning prior BEV features with ego-motion).
- **DETR3D, PETR, and StreamPETR:** **DETR3D** projects sparse 3D object query centers into multi-view image features (trained via Hungarian matching without NMS). **PETR** avoids iterative projection by injecting **3D camera-frustum positional encodings** directly into 2D image tokens; **StreamPETR** propagates object queries across frames via a temporal memory queue.
- **BEV Error Sources & Fusion:** Depth inaccuracy is the dominant camera BEV error; **Camera-LiDAR BEV fusion** (`BEVFusion`) aligns both modalities in unified BEV space so LiDAR geometry fixes depth while cameras supply dense semantics.

### Monodepth2, Depth Ground Truth and Metrics, and the LSS Code Path (Parts 97, 98, 99)

- **Monodepth2:** DepthNet (ResNet-18 U-Net) predicts depth, PoseNet predicts the 6-DoF pose between target and source frames. Warping uses $p_s \sim K\,T_{t\to s}\,D_t(p_t)\,K^{-1}p_t$ with bilinear sampling.
- **Loss:** photometric error $pe = \tfrac{\alpha}{2}(1-\text{SSIM}) + (1-\alpha)\lVert I_a - I_b\rVert_1$ with $\alpha = 0.85$. The minimum over source frames handles occlusion. The auto-mask keeps a pixel only when the warped frame beats the unwarped source, which drops static scenes and objects moving with the camera. Edge-aware smoothness is weighted by $\lambda = 0.001$. Depth has no metric scale (a global factor is unknown).
- **LiDAR depth labels:** transform to the camera, project with $P_2$, divide by $w$, keep $z > 0$, and let the nearest point win on a collision. The result is a sparse depth map plus a valid mask, and metrics use only masked pixels (the deck says about 4 to 5 percent of pixels).
- **Depth metrics:** AbsRel, SqRel, RMSE, RMSE_log, and $\delta_k$ (fraction with $\max(\hat d/d, d/\hat d) < 1.25^k$, so $\delta_2$ uses 1.5625 and $\delta_3$ uses 1.953125). AbsRel is not scale-invariant.
- **Depth to occupancy:** back-project $X_{cam} = d\,K^{-1}[u, v, 1]^T$, move to the ego frame, then take the voxel index as $\lfloor (X_{ego} - \text{origin})/\text{voxel size} \rfloor$.
- **LSS code path:** a $128 \times 352$ image at stride 16 gives an $8 \times 22$ map. With 41 depth bins (4 to 45 m) the frustum has $41 \times 8 \times 22 = 7216$ points per camera. A depth softmax times the 64 features gives the lifted tensor, voxel pooling sums per cell and collapses height to a BEV tensor of shape $[B, 64, 200, 200]$.

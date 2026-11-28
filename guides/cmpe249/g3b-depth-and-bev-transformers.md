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

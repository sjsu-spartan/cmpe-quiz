## Group 2A: CNNs, Normalization Layers, and Knowledge Distillation

Covers Parts 20 to 30 (Weeks 6 to 7).

### Convolutions and Classic CNN Lineage

- **Why CNNs Beat MLPs on Images:** Local receptive fields, parameter sharing, and translation equivariance slash parameter count compared to dense layers.
- **Output Size Formula:** $O = \lfloor (W - F + 2P) / S \rfloor + 1$; receptive field grows with depth, kernel size, stride, and dilation.
- **Lineage:** `LeNet -> AlexNet (ReLU, Dropout) -> VGG (stacked 3x3 kernels) -> GoogLeNet/Inception (1x1 bottlenecks + multi-scale branches) -> ResNet (identity skip y = F(x) + x solving degradation)`.

### Normalization Layers and Efficient CNNs

- **Normalization Axes (for `(N, C, H, W)`):**
  - **BatchNorm:** Across `(N, H, W)` per channel `C` (depends on batch size; uses running stats at test time).
  - **LayerNorm:** Across `(C, H, W)` per sample `N` (batch-independent; standard in Transformers).
  - **InstanceNorm:** Across `(H, W)` per sample & channel (style transfer).
  - **GroupNorm:** Splits `C` into `G` groups per sample `N` (strong small-batch replacement for BatchNorm).
- **Efficient CNNs:** **ResNeXt** (grouped conv / cardinality), **DenseNet** (channel concatenation reuse), **SE-Net** (channel squeeze-and-excitation attention), **MobileNet v1/v2** (depthwise separable convolutions + inverted residuals with linear bottlenecks), **EfficientNet** (compound scaling of depth, width, resolution), **RegNet** (design-space parameterization).

### Knowledge Distillation

- Trains a compact student to match both ground-truth hard labels and soft teacher probabilities softened by temperature $T > 1$ (revealing "dark knowledge" across non-target classes):

$$\mathcal{L}_{\text{KD}} = (1 - \alpha) \mathcal{L}_{\text{CE}}(y, p_s) + \alpha T^2 \, \text{KL}(q_t^{(T)} \parallel q_s^{(T)})$$

- Multiplying the KL term by **$T^2$** restores gradient magnitude because dividing logits by $T$ scales soft-target gradients by $1 / T^2$.

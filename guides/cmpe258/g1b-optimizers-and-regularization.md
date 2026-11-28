## Group 1B: Optimization and Regularization

Covers Parts 14 to 19 (Weeks 5 to 6).

### First-Order and Adaptive Optimizers

- **SGD with Momentum / Nesterov:** Accumulates an exponentially decayed velocity $v_t = \beta v_{t-1} - \eta g_t$ to dampen oscillations in steep ravines; Nesterov evaluates the gradient at the lookahead point $\theta + \beta v_{t-1}$.
- **Adagrad & RMSprop:** Adagrad scales step sizes inversely by $\sqrt{\sum g_\tau^2}$, causing learning rates to decay monotonically toward zero. **RMSprop** replaces the unbounded sum with an exponential moving average $v_t = \beta v_{t-1} + (1 - \beta) g_t^2$.
- **Adam & Bias Correction:** Combines first moment $m_t$ (momentum) and second moment $v_t$ (RMSprop) with bias correction $\hat{m}_t = m_t / (1 - \beta_1^t)$ and $\hat{v}_t = v_t / (1 - \beta_2^t)$ to prevent early steps from being biased toward zero.
- **AdamW vs Adam + L2:** Adding L2 penalty to the gradient scales weight decay unevenly by $1 / \sqrt{\hat{v}_t}$ in Adam. **AdamW** decouples weight decay directly onto the weights: $\theta_t = (1 - \eta \lambda) \theta_{t-1} - \eta \hat{m}_t / (\sqrt{\hat{v}_t} + \epsilon)$.

### Regularization and Dropout

- **Inverted Dropout:** During training, randomly zeros activations with drop probability $p$ and scales surviving activations by $\frac{1}{1 - p}$ so inference requires **zero rescaling** (`model.eval()` disables dropout).
- **Dropout Variants:** Spatial Dropout (drops entire feature-map channels in CNNs), DropConnect (zeros weights instead of activations), DropPath / Stochastic Depth (skips residual branches in ResNets/ViTs).
- **Label Smoothing & Early Stopping:** Label smoothing replaces hard `1/0` targets with $(1 - \epsilon) y + \epsilon / K$ to curb overconfidence; early stopping halts training when validation loss stops improving.

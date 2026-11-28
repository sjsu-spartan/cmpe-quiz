## Group 2B: Sequence Modeling (RNNs, LSTMs, GRUs) and Transformers

Covers Parts 31 to 37 (Weeks 7 to 8).

### Recurrent Networks and Gated Memory

- **Vanilla RNN & BPTT:** Shares $W_h$ across timesteps ($h_t = \tanh(W_h h_{t-1} + W_x x_t + b)$). Backpropagation Through Time (BPTT) multiplies Jacobians repeatedly across $T$ steps, causing **vanishing** (spectral norm `< 1`) or **exploding** (`> 1`, mitigated by gradient clipping) gradients.
- **LSTM:** Solves vanishing gradients via an **additive cell-state highway** $C_t = f_t \odot C_{t-1} + i_t \odot \tilde{C}_t$ controlled by Forget ($f_t$), Input ($i_t$), and Output ($o_t$) gates, with $h_t = o_t \odot \tanh(C_t)$.
- **GRU:** Simplifies LSTM to two gates (**Reset** and **Update**) and merges cell and hidden state, cutting parameters by ~25% per unit.

### Attention and the Transformer Architecture

- **Seq2Seq Bottleneck:** Compressing an entire source sentence into one fixed-size context vector loses long-range detail; **attention** lets every decoder step query all encoder states directly.
- **Scaled Dot-Product Attention:**

$$\text{Attention}(Q, K, V) = \text{softmax}\!\left(\frac{Q K^T}{\sqrt{d_k}}\right) V$$

  Dividing by $\sqrt{d_k}$ keeps dot-product variance near 1 so softmax does not saturate into tiny gradients.
- **Multi-Head Attention & Complexity:** Runs $h$ parallel subspaces of size $d_k = d_{\text{model}} / h$ and concatenates; time/memory complexity is **$O(n^2 d)$** in sequence length $n$.
- **Positional Encoding & Causal Masking:** Self-attention is permutation-equivariant, so sinusoidal/learned/RoPE positional signals are required. The **Transformer Decoder** applies an upper-triangular **$-\infty$ causal mask** before softmax so token $t$ cannot attend to future tokens $> t$.

## CMPE 258 Final Exam Study Guide Overview (Weeks 1 to 13)

This guide organizes all 69 CMPE 258 Deep Learning topics into four cohesive study groups spanning the cumulative final exam (True/False, Multiple Choice, and Short Answer).

### Study Groups at a Glance

| Group | Sub-Groups Covered | Parts | Exam Focus |
| :--- | :--- | :--- | :--- |
| **1. Foundations, Loss & Optimization** | Paradigms, MLE/MSE, SwiGLU, Cross-Entropy, Backprop, Autograd, SGD/AdamW, Dropout | 01 to 19 | Pre-Midterm |
| **2. Vision Backbones, RNNs & Transformers** | CNNs, ResNet, Normalization, Efficient CNNs, Knowledge Distillation, RNN/LSTM/GRU, Attention & Transformers | 20 to 37 | Pre-Midterm |
| **3. Language Models, RAG & Decoder-Only LLMs** | BERT, Tokenization, SBERT, MNRL, RAG, BART/T5, GPT Causal LM, Perplexity & BPB | 38 to 51 | Post-Midterm |
| **4. Post-Training, Agentic RL & PEFT** | RLHF, PPO, GRPO, DeepSeek-R1, DPO, OPD/OPSD/MOPD, Multi-Round RL, PRMs & LoRA | 52 to 69 | Post-Midterm |

### High-Yield Exam Equations

1. **Scaled Dot-Product Attention:** $\text{Attention}(Q,K,V) = \text{softmax}(Q K^T / \sqrt{d_k}) V$
2. **AdamW Decoupled Weight Decay:** $\theta_t = (1 - \eta \lambda) \theta_{t-1} - \eta \hat{m}_t / (\sqrt{\hat{v}_t} + \epsilon)$
3. **GRPO Group Advantage:** $A_i = (r_i - \text{mean}(\mathbf{r})) / (\text{std}(\mathbf{r}) + \epsilon)$ (eliminates Value LLM)
4. **LoRA Scaled Forward Pass & Parameter Count:** $h = W_0 x + \frac{\alpha}{r} B A x$, trainable params $r(d + k)$ vs $d \cdot k$.

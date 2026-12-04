## CMPE 258 Final Exam Study Guide Overview (Weeks 1 to 14)

This guide organizes the CMPE 258 Deep Learning topics into study groups for the final exam (True/False, Multiple Choice, and Short Answer). The instructor's outline has six modules with fixed weights. Module weights are the instructor's. Topic weights inside a module are an equal split across the outline bullets, which is an assumption.

### Study Groups at a Glance

| Group | Sub-Groups Covered | Parts | Exam Focus |
| :--- | :--- | :--- | :--- |
| **1. Foundations, Loss & Optimization** | Paradigms, MLE/MSE, SwiGLU, Cross-Entropy, Backprop, Autograd, SGD/AdamW, Dropout | 01 to 19 | Pre-Midterm |
| **2. Vision Backbones, RNNs & Transformers** | CNNs, ResNet, Normalization, Efficient CNNs, Knowledge Distillation, RNN/LSTM/GRU, Attention & Transformers | 20 to 37 | Pre-Midterm |
| **3. Language Models, RAG, Scaling & Decoding** | BERT, Tokenization, SBERT, MNRL, RAG, BART/T5, GPT Causal LM, Perplexity & BPB, Kaplan/Chinchilla, data engineering, greedy/beam, top-k/top-p/temperature | 38 to 51, 70 to 74 | Post-Midterm |
| **4. Post-Training, Agentic RL & PEFT** | RLHF, PPO, GRPO, DeepSeek-R1, DPO, OPD/OPSD/MOPD, Multi-Round RL, PRMs & LoRA | 52 to 69 | Post-Midterm |
| **5. Multimodal & Vision-Language Models** | ViT, CLIP/InfoNCE, BLIP, BLIP-2, Flamingo, PaLI, Kosmos-1, LLaVA, InstructBLIP, Qwen-VL | 75 to 80 | Post-Midterm |

### High-Yield Exam Equations

1. **Scaled Dot-Product Attention:** $\text{Attention}(Q,K,V) = \text{softmax}(Q K^T / \sqrt{d_k}) V$
2. **AdamW Decoupled Weight Decay:** $\theta_t = (1 - \eta \lambda) \theta_{t-1} - \eta \hat{m}_t / (\sqrt{\hat{v}_t} + \epsilon)$
3. **GRPO Group Advantage:** $A_i = (r_i - \text{mean}(\mathbf{r})) / (\text{std}(\mathbf{r}) + \epsilon)$ (eliminates Value LLM)
4. **LoRA Scaled Forward Pass & Parameter Count:** $h = W_0 x + \frac{\alpha}{r} B A x$, trainable params $r(d + k)$ vs $d \cdot k$.

### Exam Weights (instructor's outline)

| Module | Weight | Phase |
| :--- | :--- | :--- |
| 1. Pre-midterm foundations | 25% | Pre-midterm |
| 2. Encoders, tokenization, SBERT, RAG | 15% | Post-midterm |
| 3. Encoder-decoder vs decoder-only, evaluation, scaling laws, decoding | 15% | Post-midterm |
| 4. RLHF (PPO), GRPO, DPO | 20% | Post-midterm |
| 5. OPD, agentic RL, PRMs, LoRA | 15% | Post-midterm |
| 6. Multimodal and vision-language models | 10% | Post-midterm |

Lecture 21 is not in the instructor's shared folder, so nothing is written from it.

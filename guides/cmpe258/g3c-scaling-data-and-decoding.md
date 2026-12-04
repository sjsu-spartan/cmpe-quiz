## Group 3C: Scaling Laws, Data Engineering, and Decoding

Covers Parts 70 to 74 (Lecture 20). Exam Module 3 (15% of the exam, post-midterm).

### Scaling Laws: Kaplan and Chinchilla

- **Kaplan (2020):** test loss is a smooth power law in parameters, data, and compute: $L(N) = (N_c/N)^{\alpha_N}$ with $\alpha_N \approx 0.076$ and $\alpha_D \approx 0.095$. At fixed compute scale parameters much faster than tokens, $N \propto C^{0.73}$. GPT-3: 175B parameters on 300B tokens, about 1.7 tokens per parameter.
- **Chinchilla (2022):** $L(N,D) = E + A/N^{\alpha} + B/D^{\beta}$ under $C = 6ND$. Exponents are roughly equal (about 0.5), so grow parameters and tokens together: $D \approx 20N$. Chinchilla (70B, 1.4T tokens) beat the 280B Gopher at the same compute. Kaplan's recipe was biased by a fixed cosine schedule that penalized short runs.
- **Compute-optimal size:** $C = 120N^2$, so $N = \sqrt{C/120}$.

### Inference-Aware Over-Training

- Training is paid once, inference on every token. Lifetime FLOPs $\approx 6ND_{\text{train}} + 2ND_{\text{served}}$. Serving equals training at $D_{\text{served}} = 3D_{\text{train}}$.
- Tokens per parameter: GPT-3 1.7, Chinchilla 20, Llama 2 7B about 290, Llama 3 8B about 1,900, Qwen3-0.6B about 60,000. Small models are purposely over-trained for cheap inference.

### Pre-Training Data Engineering

- **Pipeline:** crawl, extract text, language ID, MinHash dedup, quality filter, decontaminate, mixture. FineWeb-Edu uses an LLM-annotated quality classifier.
- **Data wall:** not enough unique high-quality text, so gold data is repeated 3 to 4 epochs. Mixtures up-weight code and math. Annealing finishes on the best data. Decontamination removes leaked benchmark questions.
- **Compression is intelligence:** memorizing costs about one parameter per token, a learned rule covers millions. Grokking: memorize first, generalize later.

### Greedy Decoding and Beam Search

- **Greedy:** $\hat y_t = \arg\max_y P(y \mid y_{<t}, X)$. It loops because repeating a pattern is the most probable way to continue it.
- **Beam search:** keep the top $k$ partial hypotheses by summed log-probability, with length normalization. Not guaranteed optimal. Used for translation and summarization, not for chat. `no_repeat_ngram_size` bans repeated $n$-grams.

### Sampling: Temperature, Top-k, Top-p

- **Top-k:** sample from the $k$ most probable tokens. **Top-p:** sample from the smallest set whose cumulative probability exceeds $p$, so it adapts to the distribution.
- **Temperature:** $P_\tau(w) \propto \exp(z_w/\tau)$. Low $\tau$ is spiky (greedy as $\tau \to 0$), high $\tau$ is flat (uniform as $\tau \to \infty$).
- **Correction:** softmax is shift-invariant. It depends on logit differences, not on whether inputs are above or below 1. Scaling logits, as temperature does, is what changes sharpness.

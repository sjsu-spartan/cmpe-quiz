# DP-SGD (Differentially Private Stochastic Gradient Descent, Abadi et al. 2016)

## Overview

DP-SGD modifies ordinary stochastic gradient descent so that the training process carries a formal differential privacy guarantee: no single training example can have more than a bounded influence on the learned model, and that bound is enforced mechanically at every training step rather than hoped for after the fact. Within the threat intelligence curriculum, DP-SGD is the foundation for privacy-preserving training and is the direct defense against membership inference and related attacks that try to detect whether a specific record was part of the training set. The procedure modifies the ordinary gradient step in three ways: it clips each individual example's gradient to a fixed norm, sums the clipped gradients, and adds calibrated Gaussian noise to that sum before averaging and applying the update.

The order of operations in DP-SGD is not arbitrary; it is the entire basis of the privacy guarantee. Differential privacy requires bounding how much the output of the mechanism (here, the noisy gradient sum) can change when one training example is added or removed. If gradients were clipped after summing, the sum itself could still be arbitrarily large before clipping; a single example with an unusually large gradient could dominate the sum and leak information about itself before any bound was applied. By instead clipping each per-example gradient $g_i$ individually to a norm of at most $C$, and only then summing, the total sum is guaranteed to have norm at most $B \times C$ for a batch of size $B$, regardless of how extreme any individual gradient was. The noise added afterward is calibrated against this known, fixed bound, which is what makes the formal privacy guarantee provable. Clipping after summing would remove the very property the noise calibration depends on.

The second subtlety is where the noise is added and how its scale translates into per-example impact. Noise is added once, to the sum of the clipped gradients, with a Gaussian distribution whose standard deviation is $\sigma \cdot C$ per coordinate. When this noisy sum is divided by the batch size $B$ to produce the averaged gradient used in the update, the noise is divided along with the signal, so the effective per-coordinate noise standard deviation after averaging is $\sigma \cdot C / B$. This has a direct practical consequence: larger batches dilute the noise relative to the signal, so larger batch sizes yield better model utility (less noise per effective example) for a given privacy budget, though this interacts with other considerations like privacy amplification by subsampling that are addressed elsewhere in the privacy literature. A common mistake is to report or compute the noise standard deviation as simply $\sigma \cdot C$, forgetting the division by $B$ that happens at the averaging step.

## Key Concepts

- **Per-example gradient:**
  - $g_i = \nabla_x J(x_i, y_i)$ (gradient computed for one individual example)
  - $\|g_i\|_2 = \sqrt{\sum_j g_i[j]^2}$ (Euclidean norm of that gradient)

- **Clipping (threshold $C$), applied individually to each $g_i$ before any summation:**
  - If $\|g_i\|_2 > C$: scale down, $g'_i = \dfrac{C}{\|g_i\|_2}\cdot g_i$
  - If $\|g_i\|_2 \le C$: no change, $g'_i = g_i$
  - After clipping, $\|g'_i\|_2 = C$ exactly if the gradient was clipped, or $\le C$ if it was not.

- **Sum and add noise:**
  - Sum: $G_{\text{sum}} = \sum_i g'_i$
  - Noise: $N \sim \mathcal{N}(0,\ \sigma^2 C^2 I_d)$ (Gaussian, $d$-dimensional, covariance $\sigma^2 C^2 I$)
  - Noisy sum: $G_{\text{noisy}} = G_{\text{sum}} + N$

- **Average:**
  - $G_{\text{batch}} = G_{\text{noisy}} / B$
  - Per-coordinate noise standard deviation after averaging: $\sigma C / B$

- **Update:** $w \leftarrow w - \eta \cdot G_{\text{batch}}$

- **Why clip before summing (sensitivity bound):** clipping each gradient individually, before the sum, guarantees the sum's norm is bounded by $B \times C$ no matter how extreme any single example's raw gradient was. Clipping after summing would let one example's large gradient corrupt the sum before any bound applies, breaking the privacy analysis.

- **Why the noise standard deviation is $\sigma C / B$ (batch averaging effect):** the noise is added once to the sum, with standard deviation $\sigma C$ per coordinate. Dividing the noisy sum by $B$ at the averaging step divides the noise along with the signal, so the effective per-example noise impact shrinks as $B$ grows. Larger batches dilute the noise per example, improving utility for a fixed noise multiplier $\sigma$.

- **The trap:** clip individual gradients BEFORE summing, never sum first and then clip. Noise is added to the SUM, not to each individual gradient. Per-coordinate standard deviation after averaging is $\sigma C / B$, not $\sigma C$.

## Worked Examples

### Example 1: B=2 batch, full procedure

Setup: training examples $(x_1,y_1)$ and $(x_2,y_2)$, batch size $B=2$, clipping threshold $C=1.0$, noise scale $\sigma=1.5$, learning rate $\eta=0.01$.

**Step 1: per-example gradients.**
- $g_1 = [0.3, 0.4]$, $\|g_1\| = \sqrt{0.09+0.16} = \sqrt{0.25} = 0.5 < C$, no clipping: $g'_1 = [0.3, 0.4]$
- $g_2 = [3.0, 4.0]$, $\|g_2\| = \sqrt{9+16} = 5 > C$, clip: $g'_2 = \dfrac{1}{5}[3,4] = [0.6, 0.8]$

**Step 2: sum.**
- $G_{\text{sum}} = [0.3,0.4] + [0.6,0.8] = [0.9, 1.2]$

**Step 3: add noise.**
- Sample noise: $N \sim \mathcal{N}(0,\ (1.5)^2(1.0)^2 I) = \mathcal{N}(0,\ 2.25\, I)$
- Example sample: $N = [+1.5, -0.8]$
- $G_{\text{noisy}} = [0.9,1.2] + [1.5,-0.8] = [2.4, 0.4]$

**Step 4: average.**
- $G_{\text{batch}} = [2.4, 0.4]/2 = [1.2, 0.2]$
- Per-coordinate noise standard deviation $= 1.5 \times 1.0 / 2 = 0.75$

**Step 5: update.**
- $w \leftarrow w - 0.01\cdot[1.2, 0.2] = w - [0.012, 0.002]$

### Example 2: B=2 batch, different gradients

Setup: $g_1 = [0.5, 0.5]$, $g_2 = [2, 0]$, $C=1$, $\sigma=1$, $B=2$. Find the clipped sum and the per-coordinate noise standard deviation.

- $\|g_1\| = \sqrt{0.5^2+0.5^2} = \sqrt{0.5} = 0.707 < 1$, no clipping: $g'_1 = [0.5, 0.5]$
- $\|g_2\| = \sqrt{2^2+0^2} = 2 > 1$, clip: $g'_2 = \dfrac{1}{2}[2,0] = [1, 0]$
- Sum: $G_{\text{sum}} = [0.5,0.5] + [1,0] = [1.5, 0.5]$
- Per-coordinate noise standard deviation $= \sigma C / B = 1 \times 1 / 2 = 0.5$

## Practice Questions

**Q1.** $g = [6, 8]$, $C = 2.5$. Compute the clipped gradient $g'$ and verify its resulting norm.

> **Answer:**
> $\|g\| = \sqrt{6^2+8^2} = \sqrt{36+64} = \sqrt{100} = 10 > C$, so clipping applies.
> $g' = \dfrac{C}{\|g\|}\cdot g = \dfrac{2.5}{10}\cdot[6,8] = 0.25\cdot[6,8] = [1.5, 2.0]$
> Verify: $\|g'\| = \sqrt{1.5^2+2.0^2} = \sqrt{2.25+4.0} = \sqrt{6.25} = 2.5 = C$. Correct, the clipped norm equals $C$ exactly.

**Q2.** A batch has three per-example gradients: $g_1=[0.2,0.1]$, $g_2=[0.9, 1.2]$, $g_3=[4,0]$, with $C=1.5$. Compute each clipped gradient and the clipped sum $G_{\text{sum}}$.

> **Answer:**
> $\|g_1\| = \sqrt{0.04+0.01} = \sqrt{0.05} = 0.2236 < 1.5$, no clip: $g'_1 = [0.2, 0.1]$
> $\|g_2\| = \sqrt{0.81+1.44} = \sqrt{2.25} = 1.5 = C$, at the threshold, no clip needed (norm already equals $C$): $g'_2 = [0.9, 1.2]$
> $\|g_3\| = \sqrt{16+0} = 4 > 1.5$, clip: $g'_3 = \dfrac{1.5}{4}[4,0] = 0.375\cdot[4,0] = [1.5, 0]$
>
> $G_{\text{sum}} = [0.2,0.1] + [0.9,1.2] + [1.5,0] = [0.2+0.9+1.5,\ 0.1+1.2+0] = [2.6, 1.3]$

**Q3.** For a batch size $B=5$, clipping threshold $C=0.8$, and noise multiplier $\sigma=2.0$, compute the per-coordinate noise standard deviation after averaging. Then explain, using this number, why doubling the batch size to $B=10$ (holding $\sigma$ and $C$ fixed) improves utility.

> **Answer:**
> Per-coordinate noise standard deviation $= \sigma C / B = 2.0 \times 0.8 / 5 = 1.6 / 5 = 0.32$
>
> With $B=10$: $\sigma C / B = 1.6 / 10 = 0.16$
>
> Doubling the batch size halves the per-coordinate noise standard deviation (from 0.32 to 0.16), because the same fixed noise added to the sum (std $\sigma C = 1.6$) gets divided by a larger $B$ at the averaging step. The signal (the clipped gradient sum) scales up with more examples, while the added noise stays fixed before division, so the noise-to-signal ratio per coordinate shrinks as $B$ grows, improving the utility of the noisy gradient estimate.

**Q4.** A batch of $B=4$ has per-example gradients $g_1=[1,0]$, $g_2=[0,1]$, $g_3=[0.3,0.4]$, $g_4=[5,0]$, with clipping threshold $C=1.0$. A student mistakenly sums the raw (unclipped) gradients first and then clips the sum to norm $C=1.0$. Compute both the correct clipped-then-summed result and the student's incorrect summed-then-clipped result, and state which example's gradient improperly dominates in the incorrect version.

> **Answer:**
> **Correct procedure (clip each individually, then sum):**
> - $\|g_1\|=1.0=C$, no clip needed: $g'_1=[1,0]$
> - $\|g_2\|=1.0=C$, no clip needed: $g'_2=[0,1]$
> - $\|g_3\|=\sqrt{0.09+0.16}=\sqrt{0.25}=0.5<C$, no clip: $g'_3=[0.3,0.4]$
> - $\|g_4\|=5>C$, clip: $g'_4=\dfrac{1}{5}[5,0]=[1,0]$
> - $G_{\text{sum,correct}} = [1,0]+[0,1]+[0.3,0.4]+[1,0] = [2.3, 1.4]$
>
> **Incorrect procedure (sum raw gradients first, then clip the sum):**
> - Raw sum: $[1,0]+[0,1]+[0.3,0.4]+[5,0] = [6.3, 1.4]$
> - $\|\text{raw sum}\| = \sqrt{6.3^2+1.4^2} = \sqrt{39.69+1.96} = \sqrt{41.65} = 6.454$
> - Clip the sum to $C=1.0$: $G_{\text{sum,incorrect}} = \dfrac{1.0}{6.454}\cdot[6.3,1.4] = [0.9764, 0.2170]$
>
> The two results are very different ($[2.3,1.4]$ versus $[0.9764, 0.2170]$). In the incorrect version, $g_4=[5,0]$, a single outlier gradient, dominates the raw sum before any per-example bound was applied, so its direction ($[5,0]$, i.e. mostly along the first coordinate) disproportionately steers the final clipped sum even after clipping. This is exactly why clipping must happen before summing: clipping after summing does not prevent one example's extreme gradient from controlling the aggregate.

**Q5.** $g_1 = [1.2, -1.6]$, $g_2 = [0.6, 0.8]$, $C=1.0$, $\sigma=0.5$, $B=2$, $\eta=0.05$, current weights $w=[0.4, -0.2]$. Using a noise sample of $N=[-0.2, 0.3]$, compute the clipped sum, the noisy sum, the averaged gradient, and the updated weights.

> **Answer:**
> $\|g_1\| = \sqrt{1.2^2+1.6^2} = \sqrt{1.44+2.56} = \sqrt{4.0} = 2.0 > C$, clip: $g'_1 = \dfrac{1.0}{2.0}[1.2,-1.6] = [0.6, -0.8]$
> $\|g_2\| = \sqrt{0.6^2+0.8^2} = \sqrt{0.36+0.64} = \sqrt{1.0} = 1.0 = C$, no clip needed: $g'_2 = [0.6, 0.8]$
>
> $G_{\text{sum}} = [0.6,-0.8] + [0.6,0.8] = [1.2, 0.0]$
>
> $G_{\text{noisy}} = [1.2, 0.0] + [-0.2, 0.3] = [1.0, 0.3]$
>
> $G_{\text{batch}} = [1.0, 0.3] / 2 = [0.5, 0.15]$
>
> $w \leftarrow [0.4, -0.2] - 0.05\cdot[0.5, 0.15] = [0.4 - 0.025,\ -0.2 - 0.0075] = [0.375, -0.2075]$
>
> (For reference, the per-coordinate noise standard deviation here would be $\sigma C/B = 0.5 \times 1.0 / 2 = 0.25$.)

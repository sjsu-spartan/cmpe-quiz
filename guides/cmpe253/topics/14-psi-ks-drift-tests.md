# Algorithm 14: PSI / KS Drift Tests

## Overview

PSI (Population Stability Index) and the KS (Kolmogorov-Smirnov) test are two complementary ways of detecting distribution shift between a model's training-time feature or score distribution and its live, deployed distribution. Both operate on the same binned data, but they answer different questions and can disagree with each other on the same dataset.

PSI sums a divergence term across every bin, producing a single aggregate score for how much the overall distribution has shifted. It has the practical property of ignoring sample size entirely: a sample of 100 and a sample of 10,000 can produce identical PSI values if their bin proportions match, since PSI only looks at proportions, not counts. The KS test instead measures the single largest gap between the two distributions' empirical cumulative distribution functions (CDFs), which captures the worst-case localized mismatch rather than an aggregate. Unlike PSI, KS explicitly accounts for sample size through a critical value that shrinks as $n$ grows, meaning that as more data accumulates, a smaller CDF gap is enough to count as statistically meaningful drift.

This difference in what each test measures, aggregate shift versus worst-case localized shift, means the two tests can legitimately disagree on the same data. PSI can report "stable" while KS reports "drift" if the distribution has one bin with a large, concentrated shift that gets diluted when summed across all bins in the PSI calculation, but which stands out clearly as the maximum CDF gap in the KS calculation. This is exactly what happens in the canonical worked example below, where PSI returns 0.096 (just under the stable threshold) while KS returns 0.12, which exceeds its critical value and signals drift. For threat intelligence and model monitoring purposes, this disagreement is informative rather than a bug: PSI is a fast, sample-size-agnostic heuristic for overall distribution health, while KS is the more statistically grounded check for whether any single region of the distribution has shifted enough, relative to how much data has been collected, to be considered a real signal rather than noise.

## Key Concepts

- **PSI formula:**

$$
\text{PSI} = \sum_{\text{bins}} (a_i - e_i) \cdot \ln\left(\frac{a_i}{e_i}\right)
$$

where $a_i$ is the actual (live) proportion in bin $i$ and $e_i$ is the expected (training) proportion in bin $i$.

- **PSI interpretation thresholds:**
  - $< 0.1$: Stable, no drift
  - $0.1 - 0.2$: Moderate drift, monitor
  - $> 0.2$: Significant drift, investigate
- Each PSI term $(a_i - e_i) \cdot \ln(a_i / e_i)$ is always $\ge 0$ by convexity: if the bin shrinks ($a_i < e_i$), both the difference and the log ratio are negative, and the product is positive; if the bin grows, both are positive. PSI is an aggregate score and ignores sample size.
- **KS test formula:**

$$
\begin{aligned}
\text{KS} &= \max_i |F_{\text{actual}}(i) - F_{\text{expected}}(i)| \quad \text{(max CDF gap)} \\
\text{Critical value} &= 1.36 \times \sqrt{\frac{2}{n}} \quad \text{(for equal-sized samples)} \\
\text{Drift if } \text{KS} &> \text{Critical value}
\end{aligned}
$$

- KS is computed from empirical CDFs (cumulative sums of the bin proportions), not the raw per-bin proportions. Because the critical value formula includes $\sqrt{2/n}$, larger sample sizes $n$ produce a smaller critical value, meaning larger samples require a smaller observed gap to be flagged as drift (the test gets more sensitive, not less, as data accumulates).
- **Why they disagree:** PSI distributes divergence across all bins and can be "smoothed over" if a shift is concentrated in a small region but offset by near-matches elsewhere. KS isolates the single worst CDF gap and compares it against a sample-size-sensitive threshold, so it can catch a localized shift that PSI's aggregate sum dilutes.

## Worked Examples

**Setup:** A score distribution is partitioned into 5 bins: [0-0.2), [0.2-0.4), [0.4-0.6), [0.6-0.8), [0.8-1.0].

- Expected (training) proportions: [10%, 20%, 40%, 20%, 10%] (ideal calibration)
- Actual (live, 1000 samples) counts: [60, 140, 380, 240, 180]
- Actual (normalized) proportions: [6%, 14%, 38%, 24%, 18%]

**PSI calculation:**

- Bin 0: $(0.06 - 0.10) \times \ln(0.06 / 0.10) = -0.04 \times \ln(0.6) = -0.04 \times (-0.511) = 0.020$
- Bin 1: $(0.14 - 0.20) \times \ln(0.14 / 0.20) = -0.06 \times \ln(0.7) = -0.06 \times (-0.357) = 0.021$
- Bin 2: $(0.38 - 0.40) \times \ln(0.38 / 0.40) = -0.02 \times \ln(0.95) = -0.02 \times (-0.051) = 0.001$
- Bin 3: $(0.24 - 0.20) \times \ln(0.24 / 0.20) = 0.04 \times \ln(1.2) = 0.04 \times 0.182 = 0.007$
- Bin 4: $(0.18 - 0.10) \times \ln(0.18 / 0.10) = 0.08 \times \ln(1.8) = 0.08 \times 0.588 = 0.047$
- PSI $= 0.020 + 0.021 + 0.001 + 0.007 + 0.047 = 0.096$

Interpretation: PSI $= 0.096 < 0.1$, so the distribution is classified STABLE. No drift signal from PSI alone.

**KS calculation:**

- Empirical CDF (expected): [10%, 30%, 70%, 90%, 100%]
- Empirical CDF (actual): [6%, 20%, 58%, 82%, 100%]
- Gaps: $|0.10 - 0.06| = 0.04$, $|0.30 - 0.20| = 0.10$, $|0.70 - 0.58| = 0.12$, $|0.90 - 0.82| = 0.08$, $|1.00 - 1.00| = 0$
- Max gap: KS $= 0.12$

Critical value: $1.36 \times \sqrt{2/1000} = 1.36 \times \sqrt{0.002} = 1.36 \times 0.0447 = 0.061$

Interpretation: KS $= 0.12 > $ critical $0.061$, so DRIFT DETECTED. The KS test caught a localized shift concentrated around bin 2 (the 0.4-0.6 bin, where the actual CDF trails the expected CDF by the largest margin) that PSI's bin-by-bin sum smoothed over. **This is the canonical example of PSI (0.096, stable) and KS (0.12, drift) disagreeing**: PSI says the overall distribution looks fine in aggregate, while KS says the worst-case localized gap, scaled against the sample size, is large enough to be a real signal.

## Practice Questions

**Q1.** A single bin has expected proportion 30% and actual proportion 22%. Compute the PSI contribution of this bin.

> **Answer:**
> $\text{PSI}_0 = (0.22 - 0.30) \times \ln(0.22 / 0.30) = -0.08 \times \ln(0.7333) = -0.08 \times (-0.3102) = 0.0248$

**Q2.** A 4-bin distribution has expected proportions [15%, 35%, 35%, 15%] and actual proportions [10%, 30%, 40%, 20%], based on a sample of $n = 300$. Compute the full PSI, the KS statistic, the critical value, and state the interpretation of each test.

> **Answer:**
> PSI, bin by bin:
> Bin 0: $(0.10 - 0.15) \times \ln(0.10/0.15) = -0.05 \times \ln(0.6667) = -0.05 \times (-0.4055) = 0.0203$
> Bin 1: $(0.30 - 0.35) \times \ln(0.30/0.35) = -0.05 \times \ln(0.8571) = -0.05 \times (-0.1542) = 0.0077$
> Bin 2: $(0.40 - 0.35) \times \ln(0.40/0.35) = 0.05 \times \ln(1.1429) = 0.05 \times 0.1335 = 0.0067$
> Bin 3: $(0.20 - 0.15) \times \ln(0.20/0.15) = 0.05 \times \ln(1.3333) = 0.05 \times 0.2877 = 0.0144$
> PSI $= 0.0203 + 0.0077 + 0.0067 + 0.0144 = 0.0491$, which is $< 0.1$: STABLE by PSI.
>
> Empirical CDFs: expected cumulative $= [0.15, 0.50, 0.85, 1.00]$; actual cumulative $= [0.10, 0.40, 0.80, 1.00]$.
> Gaps: $|0.15-0.10|=0.05$, $|0.50-0.40|=0.10$, $|0.85-0.80|=0.05$, $|1.00-1.00|=0$. Max gap: KS $= 0.10$.
> Critical value $= 1.36 \times \sqrt{2/300} = 1.36 \times \sqrt{0.00667} = 1.36 \times 0.0817 = 0.1110$.
> Since KS $= 0.10 <$ critical $0.1110$, this is NO DRIFT by KS either. Both tests agree here: stable.

**Q3.** What is the KS critical value for a sample size of $n = 400$?

> **Answer:**
> Critical $= 1.36 \times \sqrt{2/400} = 1.36 \times \sqrt{0.005} = 1.36 \times 0.0707 = 0.0962$

**Q4.** A 5-bin distribution has empirical CDFs: expected $= [20\%, 45\%, 75\%, 90\%, 100\%]$, actual $= [12\%, 33\%, 68\%, 88\%, 100\%]$, based on $n = 500$ samples. Compute the KS statistic, the critical value, and determine whether drift is detected.

> **Answer:**
> Gaps: $|0.20-0.12|=0.08$, $|0.45-0.33|=0.12$, $|0.75-0.68|=0.07$, $|0.90-0.88|=0.02$, $|1.00-1.00|=0$. Max gap: KS $= 0.12$.
> Critical value $= 1.36 \times \sqrt{2/500} = 1.36 \times \sqrt{0.004} = 1.36 \times 0.0632 = 0.0860$.
> Since KS $= 0.12 > $ critical $0.0860$, DRIFT IS DETECTED.

**Q5.** A 4-bin distribution has expected proportions [25%, 25%, 25%, 25%] (uniform) and actual proportions [15%, 35%, 15%, 35%], based on $n = 50$ samples. Compute PSI and KS (with its critical value), and state whether the two tests agree or disagree on this data.

> **Answer:**
> PSI, bin by bin:
> Bin 0: $(0.15-0.25)\times\ln(0.15/0.25) = -0.10 \times \ln(0.60) = -0.10 \times (-0.5108) = 0.0511$
> Bin 1: $(0.35-0.25)\times\ln(0.35/0.25) = 0.10 \times \ln(1.40) = 0.10 \times 0.3365 = 0.0336$
> Bin 2: $(0.15-0.25)\times\ln(0.15/0.25) = -0.10 \times (-0.5108) = 0.0511$
> Bin 3: $(0.35-0.25)\times\ln(0.35/0.25) = 0.10 \times 0.3365 = 0.0336$
> PSI $= 0.0511 + 0.0336 + 0.0511 + 0.0336 = 0.1695$, which falls in the $0.1$-$0.2$ range: MODERATE DRIFT, monitor, by PSI.
>
> Empirical CDFs: expected cumulative $= [0.25, 0.50, 0.75, 1.00]$; actual cumulative $= [0.15, 0.50, 0.65, 1.00]$.
> Gaps: $|0.25-0.15|=0.10$, $|0.50-0.50|=0$, $|0.75-0.65|=0.10$, $|1.00-1.00|=0$. Max gap: KS $= 0.10$.
> Critical value $= 1.36 \times \sqrt{2/50} = 1.36 \times \sqrt{0.04} = 1.36 \times 0.20 = 0.272$.
> Since KS $= 0.10 < $ critical $0.272$, NO DRIFT by KS.
> The two tests disagree: PSI flags moderate drift because the actual proportions swing symmetrically away from uniform across all four bins (an aggregate effect), while KS does not flag drift because the small sample size ($n = 50$) produces a large critical value, and the maximum CDF gap (0.10) does not clear that higher bar. This is the reverse of the canonical example: here PSI is the more sensitive test because the shift is spread across every bin rather than concentrated in one, and the small $n$ makes KS comparatively lenient.

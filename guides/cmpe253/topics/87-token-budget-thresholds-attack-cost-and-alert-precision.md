# Token-Budget Thresholds, Attack Cost, and Alert Precision

## Overview

Slides 18 to 21 of the Numerical Companion (cited as "slide N") extend the Deep Dive's unbounded-consumption guard (LLM10). Slides 18 and 19 compare three ways of setting the per-request token threshold under normal and skewed traffic. Slide 20 prices the attack with and without a token cap and a rate limit. Slide 21 applies Bayes' rule to a detector with a high true-positive rate and a low false-positive rate when attacks are rare.

The Deep Dive's rule is threshold = mean + 3 x standard deviation = 800 + 3 x 150 = 1,250 tokens. Topic 63 covers the guard and the token budget. This topic covers the numerical comparison.

## Key Concepts

- **Three thresholds (slide 18).** mu + 3 sigma, a MAD-based threshold, and the observed 99.9th percentile (p99.9). Traffic is simulated with 10^6 benign requests per model (NumPy). Stuffing attacks are U(2,000, 8,000) tokens and slow abuse is U(1,300, 1,800) tokens.
- **Normal traffic (slide 18).** Normal(800, 150). The mu + 3 sigma threshold is 1,250 and the false-alarm rate is 0.139%, against 0.135% from normal theory (1 - Phi(3) = 0.00135). MAD gives 1,325 (0.025%), which catches 95.0% of slow abuse. p99.9 gives 1,264 (0.100%).
- **Heavy-tailed traffic (slide 18).** Lognormal with mean 800 and standard deviation 150: mu + 3 sigma gives 1,251 with 0.629% false alarms. With standard deviation 400: threshold 2,001 with 1.479% false alarms, and 0% slow abuse caught because the threshold exceeds the 1,800 maximum. p99.9 there is 3,061 (0.100%), catching 82.5% of stuffing.
- **Recomputed false-alarm rates.** The lognormal tail beyond 1,251 (standard deviation 150) is 0.624%, and beyond 2,001 (standard deviation 400) is 1.474%. These agree with the slide to within simulation noise. The deck's 11x figure is 1.48 / 0.139 = 10.6.
- **Recomputed slow-abuse catch rates.** For U(1,300, 1,800) and threshold t, the share above t is (1,800 - t) / 500. At 1,325 that is 95.0%, matching the slide. At 1,399 it is 80.2% against the slide's 80.1%. For stuffing U(2,000, 8,000) and t = 3,061 the share is 82.3% against the slide's 82.5%, a small difference that this guide did not resolve.
- **Recommendation (slide 19).** Set the threshold from the observed 99.9th percentile, recomputed weekly, and add a rate limit for slow abuse.
- **Cost model (slide 20).** Daily cost to the owner = rho x k x 1,440 x pi, with rho requests per minute, k tokens per request, and pi price per token. The slide uses $5 per million tokens and an illustrative attack rate. No guard: 100 requests per minute x 5,000 tokens = $3,600 per day. Token cap 1,250 only: $900. Rate limit 20 per minute only: $720. Both: 20 x 1,250 = $180, a 95% cut or 20x. Over 30 days: $108,000 against $5,400.
- **Alert precision (slide 21).** Precision = TPR x b / (TPR x b + FPR x (1 - b)), with TPR 95% and FPR 1%. At base rate b = 1%: 49.0% (9,500 true and 9,900 false per million). At 0.1%: 8.7% (950 and 9,990). At 0.01%: 0.94% (95 and 9,999). At b = 0.1% with FPR 0.1%: 48.7% (950 and 999).

### ELI5

A speed limit set from the average plus a fixed margin works only if traffic is evenly spread. If a few requests are naturally huge, the margin is too tight and good traffic is flagged. A fixed price-per-token turns each rule into a dollar figure: capping size and rate together removes most of the bill. Finally, if only one request in a thousand is an attack, a detector that is right 95% of the time still mostly raises false alarms, because there are so many harmless requests.

## Worked Examples

**Example 1: Normal-theory check.** Threshold = 800 + 3 x 150 = 1,250. Tail beyond 3 standard deviations is 0.00135. The simulated 0.139% is 1,390 per million against 1,350 expected, within the spread of about 37 for a count of 1,350.

**Example 2: Why 11x.** Lognormal with standard deviation 400 has false alarms of 1.479%. 1.479 / 0.139 = 10.6, which the deck rounds to 11. The p99.9 rule holds the false-alarm rate at 0.100% by construction, regardless of shape.

**Example 3: Slow-abuse catch rate.** For slow abuse U(1,300, 1,800) with threshold 1,325: (1,800 - 1,325) / 500 = 0.95. For the mu + 3 sigma threshold 1,250 the whole interval lies above the threshold, so 100% is caught. When the threshold is 2,001, none is caught.

**Example 4: Cost.** 100 x 5,000 x 1,440 = 720,000,000 tokens per day; at $5 per million that is $3,600. With a cap of 1,250: 100 x 1,250 x 1,440 = 180,000,000 tokens, $900. With a rate limit of 20 and no cap: 20 x 5,000 x 1,440 = 144,000,000, $720. With both: 20 x 1,250 x 1,440 = 36,000,000, $180. Over 30 days: $5,400 against $108,000.

**Example 5: Alert precision at b = 0.1%.** Per 1,000,000 requests: attacks 1,000, true positives 950, benign 999,000, false positives 9,990. Precision = 950 / (950 + 9,990) = 8.7%.

**Example 6: Which lever moves precision.** At b = 0.1%, reducing FPR from 1% to 0.1% raises precision from 8.7% to 48.7%. Raising TPR from 95% to 99% at FPR 1% gives 990 true positives and 9,990 false positives per million, a precision of 9.0%. The false-positive rate matters far more than the true-positive rate when the base rate is low.

## Practice Questions

**Q1.** An attacker sends 40 requests per minute of 4,000 tokens each at $5 per million tokens. Compute the daily cost, then the cost with a 1,250-token cap and a 20-per-minute rate limit.

> **Answer:** No guard: 40 x 4,000 x 1,440 = 230,400,000 tokens, which is $1,152 per day. With both limits the attacker is bounded by 20 x 1,250 x 1,440 = 36,000,000 tokens, which is $180 per day. The reduction is 84%.

**Q2.** A detector has TPR 95% and FPR 1%. Compute precision at base rates 1%, 0.1%, and 0.01%.

> **Answer:** At 1%: 0.95 x 0.01 / (0.0095 + 0.0099) = 49.0%. At 0.1%: 0.00095 / (0.00095 + 0.00999) = 8.7%. At 0.01%: 0.000095 / (0.000095 + 0.009999) = 0.94%. Precision falls roughly in proportion to the base rate once the false positives dominate.

**Q3.** At base rate 0.1% and TPR 95%, find the FPR at which precision reaches 50%.

> **Answer:** Precision is 50% when true positives equal false positives: 0.95 x 0.001 = FPR x 0.999. FPR = 0.00095 / 0.999 = 0.095%. The value is close to the slide's 0.1% row, which gives 48.7%.

**Q4.** Using a threshold of 2,001 and slow abuse uniform on 1,300 to 1,800, state the catch rate, and say what the deck recommends instead.

> **Answer:** All slow-abuse requests are below 2,001, so the catch rate is 0%. The deck recommends setting the threshold from the observed 99.9th percentile, recomputed weekly, and adding a rate limit for slow abuse. A rate limit does not depend on the size of each request.

**Q5.** A program raises the detector's TPR from 95% to 99% at FPR 1% and base rate 0.1%. Compute the new precision and compare it with lowering FPR to 0.1% at TPR 95%.

> **Answer:** With TPR 99%: 990 true positives and 9,990 false positives per million, precision 9.0%. With FPR 0.1% and TPR 95%: 950 and 999, precision 48.7%. Lowering the false-positive rate is far more effective at this base rate.

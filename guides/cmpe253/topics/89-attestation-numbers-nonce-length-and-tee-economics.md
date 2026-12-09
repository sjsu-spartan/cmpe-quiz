# Remote Attestation Numbers and the Economics of Confidential AI

## Overview

Slides 29 to 34 of the Numerical Companion (cited as "slide N") put numbers on the Deep Dive's confidential-AI material. They show how a measurement chain is computed (slides 29 and 30), how long a nonce must be to prevent replay (slide 31), what a verifier's log looks like over 100,000 attestations (slide 32), how trusted execution environments (TEE), secure multi-party computation (MPC), and homomorphic encryption (HE) compare in slowdown (slide 33), and when a TEE pays for itself (slide 34).

The injected rates on slide 32 and all inputs on slide 34 are illustrative, as the slides state. Topic 65 covers TEE attestation and confidential AI. This topic covers the arithmetic.

## Key Concepts

- **Measurement chain (slides 29 and 30).** The measurement starts at m0 = 256 zero bits and is extended for each loaded component c_k: m_k = SHA-256(m_(k-1) concatenated with SHA-256(c_k)). The final m identifies the whole ordered list. Extend is order-sensitive and cannot be undone.
- **Reproduced outputs (this guide).** Rerunning the slide 30 code on the four components (bootloader v2.1, kernel 6.8, inference-server 1.4, model-weights sha:9f86) gives a measurement beginning 8b5571b0e4b20476, matching the slide. Changing the weights label to 9f87 gives 986afe6ac1a0ca1e, matching the slide. Swapping the first two components (bootloader and kernel) gives 9a29c4918d979faf, matching the slide's "boot order swapped" row. The slide does not say which two components were swapped, so this swap is an inference. The two measurements 8b55... and 986a... differ in 130 of 256 bits.
- **Release rule (slide 29).** Four steps: the verifier sends a nonce N, the TEE signs the measurement m together with N, the verifier checks the signature and that m is on the approved list, and the key is released only on a match. Outcomes: valid signature and approved m releases the key; valid signature and unapproved m denies and alerts (modified workload); invalid signature denies and alerts (forged report); valid signature, approved m, and an old nonce denies (replay).
- **Nonce length (slide 31).** If n is the nonce length in bits and N challenges are issued, the expected number of repeated nonces is about N^2 / 2^(n+1), and the probability of at least one repeat is about 1 - exp(-N^2 / 2^(n+1)) when that number is small. Values (recomputed): n = 32, N = 10^6: 116 expected repeats. n = 64: 2.7e-8 at N = 10^6 and 2.7% at N = 10^9. n = 128: 1.5e-27 and 1.5e-21. Rule on the slide: use at least 128 random bits and reject any report whose nonce is not the one just issued.
- **Verifier log (slide 32).** Of 100,000 attestations with injected rates of 0.1% forged signatures and 0.5% modified workloads: expected 99,400 OK, 500 mismatch, 100 invalid signature. Observed 99,361, 542, 97. The z values (recomputed) are -1.60, +1.88, and -0.30. The 639 denials are 0.64% of requests. The simulation (seed 3) was not rerun, and the z values are consistent with the observed counts.
- **Technology comparison (slide 33).** Typical slowdowns from the literature, as the slide states: TEE about 1.0 to 1.5x, MPC about 10 to 1,000x, HE about 10^3 to 10^6x. The slide plots midpoints on a log scale (1.2x, 100x, 10^4.5x). None of the three stops prompt injection.
- **Economics (slide 34).** Cost: 10 million inferences per month x $0.002 = $20,000 per month. A TEE overhead of 20% adds $4,000 per month, $48,000 per year. Benefit = reduction in breach probability times breach loss L = $5 million. For breach-probability cuts of 0.5%, 1%, and 3% the benefit is $25k, $50k, and $150k, and the net is -$23k, +$2k, and +$102k. Break-even: 48,000 / 5,000,000 = 0.96%. All inputs are illustrative.

### ELI5

A fingerprint is built up one loaded piece at a time, each step mixed with the previous fingerprint. Change a piece or its order and the final fingerprint is different, so the key server can refuse to hand out the secret. The challenge number (nonce) is what stops someone from replaying an old, valid answer, so it must be long enough that the same number is never issued twice. Finally, the lock only pays for itself if the harm it prevents is bigger than its running cost.

## Worked Examples

**Example 1: Extend by hand (structure).** m1 = H(0^256 || H(bootloader)). m2 = H(m1 || H(kernel)). m3 = H(m2 || H(inference-server)). m4 = H(m3 || H(model-weights)). The final m4 depends on every component and on the order, because each step feeds the previous value.

**Example 2: Nonce collisions at 32 bits.** N = 10^6 gives 10^12 / 2^33 = 116.4 expected repeated nonces. A 32-bit nonce is not safe at this volume, since a recorded old report with a repeated nonce could be replayed.

**Example 3: Nonce collisions at 64 bits and 10^9 challenges.** N^2 / 2^65 = 10^18 / 3.69e19 = 0.027. The probability of at least one repeat is about 2.7%, marginal at scale as the slide states.

**Example 4: Reading the verifier log.** Mismatch: expected 500, observed 542. sigma = sqrt(100,000 x 0.005 x 0.995) = 22.3. z = 42 / 22.3 = +1.88. OK: expected 99,400, observed 99,361, sigma 24.4, z = -1.60. Both are within 2 sigma, so there is no evidence of a change in injected rates.

**Example 5: Net value of a TEE.** Annual cost $48,000. At a 3% breach-probability cut the benefit is 0.03 x $5,000,000 = $150,000, so the net is +$102,000. At 0.5% the benefit is $25,000, so the net is -$23,000.

**Example 6: Break-even.** The cut needed is 48,000 / 5,000,000 = 0.96%. The slide's 1% row therefore shows a small gain (+$2k).

## Practice Questions

**Q1.** A verifier uses 96-bit random nonces and issues 10^9 challenges. Compute the expected number of repeated nonces and compare it with the 64-bit and 128-bit values.

> **Answer:** N^2 / 2^97 = 10^18 / 1.58e29 = 6.3e-12. This is far below the 64-bit value (0.027) and above the 128-bit value (1.5e-21). The slide's rule of at least 128 bits gives a wide margin, and 96 bits would also be safe at this volume under the birthday approximation.

**Q2.** A program runs 5 million inferences per month at $0.002 each, with a 20% TEE overhead and a breach loss of $2 million. Compute the annual TEE cost and the net value if the TEE cuts breach probability by 2%.

> **Answer:** Monthly inference cost is $10,000. The overhead is 20%, so $2,000 per month and $24,000 per year. The benefit is 0.02 x $2,000,000 = $40,000. The net is +$16,000. The break-even cut is 24,000 / 2,000,000 = 1.2%.

**Q3.** A verifier log shows 500 expected and 575 observed ATTESTATION_MISMATCH events in 100,000 requests (p = 0.005). Compute z and say whether it is within 2 sigma.

> **Answer:** sigma = sqrt(100,000 x 0.005 x 0.995) = 22.3. z = (575 - 500) / 22.3 = 3.36. This is above 2 sigma, so the count is unlikely under the injected rate, and the rate of modified workloads has probably risen.

**Q4.** Explain why swapping the order of two loaded components changes the final measurement, and why a replayed report is rejected even when its signature and measurement are valid.

> **Answer:** Each extend step hashes the previous measurement together with the component's hash, so the result depends on order. Two orders give different chains and, with overwhelming probability, different final values. A replayed report carries an old nonce. The verifier compares the nonce with the one just issued and rejects the mismatch, so a recorded genuine report cannot be reused.

**Q5.** The deck's TEE economics table shows +$2k at a 1% breach-probability cut. Say what a program should do before relying on that row.

> **Answer:** The row is a small positive net, 0.04 percentage points above the 0.96% break-even. It depends on the illustrative loss of $5 million, the 20% overhead, and the 1% cut, none of which is measured. The program should replace them with its own inference volume, measured overhead, and a sourced estimate of breach loss and probability reduction, then test how the net changes over a range of values.

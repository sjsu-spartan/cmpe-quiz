# Final Review Ch 5: Emerging Topics in AI TI

## Overview

This chapter covers the final-exam formulas, calculations, and traps for Emerging Topics in AI Threat Intelligence from the CMPE 253 Final Study Guide (Chapter 5, Mock Final Q25 to Q30). It spans green-list watermarking and biased softmax, watermark z-tests, required token counts and paraphrase dilution, content provenance survival and Bayes alert precision, layered defense survival, OWASP LLM agent risk reduction, token-budget thresholds and daily attack cost, SLSA tamper probability, Merkle inclusion proofs, birthday collision and nonce-repeat bounds, TEE return on investment, and EU AI Act `10^25` FLOPs compute thresholds.

## Key Concepts

- **Green-list watermarking and biased softmax.**
  - Under equal raw logits, adding bias `delta` to a fraction `gamma` of green tokens yields `P(green) = gamma * e^delta / (gamma * e^delta + 1 - gamma)`. Odds of a green token multiply by `e^delta`.
  - Biased softmax over specific logits: `p_i = exp(l_i + delta * g_i) / sum_j exp(l_j + delta * g_j)`. Red tokens lose probability mass even though their raw logits do not change because the softmax denominator grows.
- **Watermark z-test, sample size, and paraphrase dilution.**
  - Test statistic over `T` scored tokens with `s` green tokens: `z = (s - gamma * T) / sqrt(T * gamma * (1 - gamma))`. Deck flag threshold: `z > 4`.
  - Tokens needed to reach target `z` at true green fraction `g`: `T* = [z * sqrt(gamma * (1 - gamma)) / (g - gamma)]^2`. Notice `T*` scales as `1 / (g - gamma)^2`.
  - Paraphrase dilution (context width 1): replacing fraction `r` of tokens spoils two positions per swap, yielding `g' = (1 - 2r) * g + 2r * gamma`.
- **Provenance survival, layered detection, and Bayes alert precision.**
  - Credential survival after `k` re-shares with strip rate `s`: `survival = (1 - s)^k`.
  - Independent signal union: `P(at least one fires) = 1 - prod_i (1 - p_i)`.
  - Layered defense survivors: `N * prod_i (miss_i)`. Key caveat: assumes independent layers that EVERY attack crosses (for example, prompt injection bypasses signing and TEE attestation).
  - Bayes alert precision at attack base rate `b`: `Precision = TPR * b / (TPR * b + FPR * (1 - b))`. Low base rates produce mostly false alerts unless FPR is tiny.
- **Agent risk, token budgets, and daily attack cost.**
  - Inherent risk `L * I`; residual risk `L * (1 - e) * I` (deck bands: `>= 15` high, `9 to 14` medium, `<= 8` low).
  - Token-budget rule `threshold = mu + k * sigma` assumes Gaussian traffic; heavy-tailed real traffic needs a percentile threshold so false alarms do not far exceed `0.135%`.
  - Daily attack cost: `$/day = req_per_min * tokens_per_req * 1,440 * price_per_token`. Combining a token cap and rate limit multiplies their savings.
- **Supply-chain integrity, Merkle proofs, and birthday bounds.**
  - Tampering over `n` attempts: `P(>= 1 success) = 1 - (1 - p)^n`. Higher SLSA levels cut `p`.
  - Merkle inclusion proof for `n` entries with 32-byte SHA-256 hashes: `ceil(log2(n))` hashes, costing `ceil(log2(n)) * 32` bytes. Always round `log2(n)` UP.
  - Birthday accidental-collision bound: `P(collision) approx n^2 / 2^(b + 1)`. Nonce repeats for `N` challenges and `n`-bit nonces: `approx N^2 / 2^(n + 1)`. Use `>= 128`-bit random nonces. MD5 and SHA-1 are rejected because of deliberate cryptanalytic collisions, not accidental birthday collisions.
- **TEE ROI and EU AI Act training compute.**
  - `Net TEE value = Delta_p * L - overhead_cost`; break-even risk reduction `Delta_p* = overhead_cost / L`.
  - Training compute: `C approx 6 * N * D` FLOPs; `GPU-days = C / (peak_FLOPs_per_s * util * 86,400)`. Threshold `>= 10^25` FLOPs triggers presumed systemic risk under the EU AI Act.

### ELI5

Emerging AI security mixes probability tricks with hardware and crypto math. Watermarking nudges the AI toward secret "green" words just enough that a statistics test (`z > 4`) spots it over hundreds of words, while paraphrasing erases two green spots per swapped word. On the systems side, Merkle trees let you prove one artifact sits in a log of millions using only ~23 hashes, and `6ND` lets regulators estimate whether a massive training run crosses the `10^25` FLOPs line.

## Worked Examples

**Example 1: Biased softmax watermark (Mock Final Q25).**
Tokens: "risk" (`l=2.0`, green), "threat" (`l=1.8`, red), "hazard" (`l=1.5`, green); `delta = 1.5`, `e^1.5 = 4.4817`.
- Before: `e^l = (7.389, 6.050, 4.482)`, sum `17.921`, probabilities `(0.4123, 0.3376, 0.2501)`, green mass `= 0.6624`.
- After: add `1.5` to green logits -> `(3.5, 1.8, 3.0)`, `e^l = (33.115, 6.050, 20.086)`, sum `59.251`, probabilities `(0.5589, 0.1021, 0.3390)`, green mass `= 0.8979`. Red token "threat" drops from 33.8% to 10.2% purely because the denominator grew 3.31x.

**Example 2: Watermark z-test and paraphrasing (Mock Final Q26).**
`T = 300, gamma = 0.5`: `gamma*T = 150`, `SD = sqrt(300 * 0.25) = 8.6603`.
- Suspect (`s = 195`): `z = 45 / 8.6603 = 5.20 > 4` (watermarked). Human (`s = 146`): `z = -4 / 8.6603 = -0.46` (not watermarked).
- Tokens for `z = 4`: at `g = 0.70`, `T* = (4*0.5/0.20)^2 = 100`; at `g = 0.65`, `T* = (4*0.5/0.15)^2 = 177.8` (178 tokens).
- Paraphrase `r = 0.25` on `g = 0.75`: `g' = (1 - 0.50)*0.75 + 0.50*0.50 = 0.625`, giving `z = (0.625 - 0.50)*sqrt(300)/0.50 = 4.33 > 4` (still detected).

**Example 3: TEE ROI and EU AI Act compute (Mock Final Q30).**
- Nonce repeats for `N = 10^8`: 32-bit gives `10^16 / 2^33 = 1.16e6` (unsafe); 64-bit gives `10^16 / 2^65 = 2.71e-4` (acceptable here; 128-bit preferred).
- TEE: `5M/mo * $0.004 * 0.25 * 12 = $60,000/yr`. With `$8M` breach cost, break-even `Delta_p = 60,000 / 8,000,000 = 0.75%`. At `Delta_p = 2%`, net value `= 0.02*$8M - $60k = +$100,000/yr`.
- Compute for `N = 200B, D = 10T`: `C = 6 * 2e11 * 1e13 = 1.2e25` FLOPs (crosses `10^25`). At 989 TFLOP/s and 40% utilization (`3.956e14` FLOP/s): `1.2e25 / (3.956e14 * 86,400) = 351,084` GPU-days.

## Practice Questions

**Q1.** Why does replacing a fraction `r` of tokens in a green-list watermarked text dilute the green fraction by `2r` (`g' = (1 - 2r)g + 2r*gamma`) instead of `r`?

> **Answer:** Under a context-width-1 green list, each token's green list is seeded by the previous token. Swapping one token both destroys the watermark at that token's own position and changes the hash seed for the immediately following token, spoiling two positions per replacement.

**Q2.** A prompt-attack detector has `TPR = 90%`, `FPR = 0.5%`, and attacks make up `0.2%` of `1,000,000` requests. Compute TP, FP, and alert precision.

> **Answer:** Attacks `= 2,000`, `TP = 0.90 * 2,000 = 1,800`. Benign `= 998,000`, `FP = 0.005 * 998,000 = 4,990`. `Precision = 1,800 / (1,800 + 4,990) = 26.51%`. Even with a 0.5% FPR, nearly three-quarters of alerts are false positives due to the low base rate.

**Q3.** An attacker sends `120 req/min` of `6,000` tokens at `$4` per million tokens. Compare daily cost with no guard, a `1,500`-token cap only, a `30 req/min` rate limit only, and both together.

> **Answer:** No guard: `120 * 6,000 * 1,440 * $4 / 10^6 = $4,147.20/day`. Token cap only (4x reduction): `$1,036.80/day`. Rate limit only (4x reduction): `$1,036.80/day`. Both together (16x reduction): `$259.20/day`.

**Q4.** A transparency log has `5,000,000` entries using 32-byte SHA-256 hashes. How many hashes and bytes does an inclusion proof require, and why are MD5 and SHA-1 still banned despite tiny accidental birthday-collision odds?

> **Answer:** `ceil(log2(5,000,000)) = 23` hashes (`2^22 = 4.19M < 5M <= 8.39M = 2^23`), which is `23 * 32 = 736 bytes`. MD5 and SHA-1 are banned because attackers can craft deliberate cryptanalytic collisions far faster than the random birthday bound.

**Q5.** A model is trained with `N = 200B` parameters on `D = 10T` tokens. Using `C = 6ND`, does it cross the EU AI Act `10^25` FLOPs systemic-risk presumption?

> **Answer:** Yes. `C = 6 * 2e11 * 1e13 = 1.2e25` FLOPs, which is 1.2 times the `10^25` FLOPs threshold (about 351,084 H100 GPU-days at 989 TFLOP/s and 40% utilization).

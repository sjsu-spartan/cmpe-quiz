# Provenance Survival, SLSA Tamper Odds, and Hash Mechanics

## Overview

Slides 13 and 22 to 28 of the Numerical Companion (cited as "slide N") put numbers on the Deep Dive's provenance and supply-chain material. Slide 13 computes how often a content credential survives repeated re-shares and how three signals combine. Slide 22 turns the SLSA levels into a tampering-risk curve. Slides 23 to 26 cover the avalanche effect of SHA-256, streaming verification, hash throughput, and collision bounds. Slides 27 and 28 give the size of a Merkle inclusion proof and the code that builds one.

All strip rates, per-signal rates, and per-attempt tamper probabilities are illustrative assumptions, as the slides state. Topic 60 covers provenance and C2PA and topic 64 covers SLSA, Sigstore, and digest comparison. This topic covers the numbers.

## Key Concepts

- **Credential survival (slide 13).** If each re-share ("hop") strips the credentials with probability s, the survival after k hops is (1 - s)^k. At s = 0.3 and k = 5 this is 0.168, which the slide rounds to 17%. At s = 0.5 and k = 5 it is 0.031.
- **Three-layer combination (slide 13).** Credentials 0.40, watermark 0.6 x 0.85 = 0.51, forensics 0.70. If the layers act independently, P(at least one fires) = 1 - (0.6)(0.49)(0.30) = 0.912. The slide's credential value of 0.40 is an assumed per-signal rate, not derived from the strip-rate table on the same slide.
- **SLSA curve (slide 22).** For per-attempt tamper success p and 20 attempts, the expected successes are 20p and P(at least one) = 1 - (1 - p)^20. The slide's p values are L0 0.50, L1 0.35, L2 0.15, L3 0.03, L4 0.005, giving P of 1.00, 1.00, 0.96, 0.46, 0.095 (the slide shows 0.10). The slide states the p values are teaching values and not SLSA figures.
- **Avalanche (slide 23).** Flipping one bit of the input changes each of the 256 digest bits with probability one half, so the number of changed bits is Binomial(256, 1/2), with mean 128 and standard deviation 8. The slide reports a mean of 127.8, a standard deviation of 8.15, and a range of 99 to 152 over 2,000 trials. This experiment was not rerun. The binomial gives P(X <= 99) = 1.7e-4, so about 0.35 trials in 2,000 would be expected at or below 99.
- **Streaming verification (slide 24).** verify_artifact reads the file in 8 KB chunks, so memory stays flat for a 14 GB model. On the slide, a 5,000,000-byte file with one bit flipped gives a different digest, and the comparison returns False.
- **Size of the tamper (slide 24, discrepancy).** One flipped bit in 5,000,000 bytes (40,000,000 bits) is 2.5e-8 of the file, or 0.0000025%. The slide prints 0.00000025%, which is a factor of 10 lower. The digest comparison does not depend on this figure.
- **Throughput (slide 25).** On the slide's machine: SHA-256 1,201 MB/s, SHA-1 1,016, SHA-512 642, MD5 630, BLAKE2b 605, SHA3-256 278. The ranking depends on hardware SHA instructions and was not rerun. A 14 GB model (14,336 MB) takes 14,336 / 1,201 = 11.9 s.
- **Collision bounds (slide 26).** The generic birthday attack costs about 2^(b/2). The probability of an accidental collision among n items is about n^2 / 2^(b+1). For n = 10^12: MD5 1.5e-15, SHA-1 3.4e-25, SHA-256 4.3e-54 (recomputed). The deliberate-collision risk is cryptanalysis: MD5 and SHA-1 fell to attacks far below the generic bound (SHA-1 practical collision, Stevens et al. 2017, as the slide cites).
- **Merkle proof size (slide 27).** An inclusion proof has ceil(log2 n) hashes of 32 bytes. n = 10^3: 10 hashes, 320 B. n = 10^6: 20, 640 B. n = 10^8: 27, 864 B. n = 10^9: 30, 960 B, against a 32 GB log, a ratio of about 33 million.
- **Merkle code (slide 28).** Leaves are hashed with a 0x00 prefix and inner nodes with 0x01, so a leaf cannot be passed off as an inner node. For 1,000 leaves, the proof has 10 hashes. Rerunning the deck's code for this guide gave a 10-hash proof that verifies for the right artifact and fails for a tampered one. The slide's root value was not checked because the artifact contents are not given.

### ELI5

Each re-share is another chance for a screenshot or re-save to wipe the label, and the chances multiply, so labels fade quickly. Several independent clues together are much more likely to leave at least one. A hash is a fingerprint with the property that changing a single bit scrambles about half of it, so a single flipped bit in a huge file is caught. A Merkle tree lets you check one item in a huge log by looking at a short chain of fingerprints, about one per level of the tree.

## Worked Examples

**Example 1: Survival table entries.** s = 0.1: 0.9, 0.81, 0.729, 0.590 for k = 1, 2, 3, 5. s = 0.3: 0.70, 0.49, 0.343, 0.168. s = 0.5: 0.50, 0.25, 0.125, 0.031.

**Example 2: Combining layers.** Misses: 0.60 (credentials), 0.49 (watermark), 0.30 (forensics). The product is 0.0882, so at least one signal fires with probability 0.912. Independence is an assumption. A re-save that strips credentials and degrades a watermark at once breaks it.

**Example 3: SLSA L3 versus L2.** L2: 1 - 0.85^20 = 0.961 and L3: 1 - 0.97^20 = 0.456. Moving from L2 to L3 cuts the expected number of successful tampers from 3.0 to 0.6 and the chance of at least one from 96% to 46%.

**Example 4: Avalanche spread.** With mean 128 and standard deviation 8, a 1-bit flip changes between 112 and 144 bits about 95% of the time. A change of fewer than 100 bits is 3.5 standard deviations below the mean.

**Example 5: Verification time.** 14,336 MB / 1,201 MB/s = 11.9 s. With the 8 KB chunk speed on the slide's chunk table (1,093 MB/s) the time is 13.1 s. Both depend on the machine.

**Example 6: Merkle proof size.** n = 10^6: ceil(log2 10^6) = ceil(19.93) = 20 hashes x 32 B = 640 B. The full log is 32 MB, so the proof is 50,000 times smaller.

## Practice Questions

**Q1.** Credentials are stripped with probability 0.2 per hop. Compute the survival after 4 hops, and the probability that at least one of three signals survives if the watermark (0.51) and forensics (0.70) layers are unchanged.

> **Answer:** Survival = 0.8^4 = 0.410. The three misses are 0.590, 0.49, and 0.30. Their product is 0.0868, so at least one signal fires with probability 0.913 (assuming independence).

**Q2.** Using p = 0.03 per attempt (the slide's L3 teaching value), find the probability of at least one successful tamper over 100 attempts, and compare it with the 20-attempt value.

> **Answer:** 1 - 0.97^100 = 0.952. The 20-attempt value is 0.456. The probability grows with the number of attempts, so a control that is acceptable over a short horizon can fail over a long one.

**Q3.** A log has 4,000,000 entries. Compute the proof size in bytes and the ratio to the full log.

> **Answer:** ceil(log2 4,000,000) = 22 (2^22 = 4,194,304), so 22 x 32 = 704 B. The full log is 4,000,000 x 32 = 128 MB. The ratio is about 181,800.

**Q4.** The slide gives the tamper as "0.00000025% of the file" for one bit in 5,000,000 bytes. Check it and state the result.

> **Answer:** The file has 5,000,000 x 8 = 40,000,000 bits, so one bit is 2.5e-8 of it, or 0.0000025%. The slide's figure is smaller by a factor of 10. The conclusion that the change is tiny holds, and the digest check does not depend on the size of the change.

**Q5.** Explain why the 0x00 and 0x01 prefixes are used in the Merkle code, and why MD5 should not be accepted for model files even though accidental collisions are improbable.

> **Answer:** The prefixes separate leaf hashes from inner-node hashes so that an attacker cannot present an inner node as a leaf (a second-preimage trick). For MD5 the accidental collision probability for 10^12 files is about 1.5e-15, but deliberate collisions can be produced in seconds, as the slide states. The risk is an attacker constructing two different files with one digest, which chance bounds do not address.

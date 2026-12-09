# AI Supply Chain Integrity: SLSA, Sigstore, and the Digest-Compare Algorithm

## Overview

An AI pipeline depends on many artifacts: packages, containers, datasets, model weights, and evaluation reports. Each one is a point where an attacker can substitute a tampered version. The deck's point is that supply-chain attacks target the dependencies and the build and release infrastructure, not only the final model. A model can be sound at training time and still be compromised at download, at build, or at release.

This topic covers three pieces that the deck presents together. SLSA gives a graded checklist for the build pipeline. Sigstore signs and verifies artifacts. The digest-compare algorithm is the consumer-side check that ties the two together. The deck's closing pattern is the same one used for confidential AI in the next topic: compute a verifiable measurement, compare it with a reference, and act only on a match.

## Key Concepts

**Supply-chain surfaces (deck, slide 19).** AI pipelines depend on packages, containers, datasets, model weights, and evaluation artifacts. Each is a potential tampering point.

**SLSA (Supply-chain Levels for Software Artifacts).** The deck describes SLSA as a framework and checklist for reducing artifact tampering risk. Slide 20 gives a five-row ladder:

| Level | Requirement (deck) |
|:-|:-|
| 0 | No guarantees; ad hoc, unscripted builds |
| 1 | Build process documented; provenance generated (unsigned) |
| 2 | Hosted build service; signed provenance |
| 3 | Hardened build platform; non-falsifiable provenance |
| 4 | Two-person reviewed, hermetic, fully reproducible builds |

**Verification note (author).** The deck's ladder runs from 0 to 4. My understanding is that the current SLSA v1.0 Build track is organized as levels 0 to 3, so the deck's level 4 may come from an earlier draft. [VERIFY] against the current SLSA specification before citing a level in a report. The deck's descriptions are used in this guide as the deck's definitions.

**Sigstore (deck, slide 20).** Sigstore signs and verifies artifacts such as containers, weights, SBOMs, and reports, using keyless, identity-based signing. The deck treats a verification failure as a high-signal TI alert for tampering or misconfiguration.

**Digest-compare algorithm (deck, slide 21).**

1. The publisher computes a cryptographic digest (for example SHA-256) of the artifact at release time.
2. The publisher signs the digest with a private key, or uses Sigstore's keyless, identity-bound signing.
3. The consumer downloads the artifact and recomputes its digest.
4. The consumer verifies the signature and checks that the recomputed digest matches the signed digest exactly.
5. Any mismatch, in the digest or the signature, is a tampering alert and not a warning to be ignored.

Step 4 has two parts. A matching digest with an invalid signature fails, and a valid signature with a mismatched digest also fails.

**Deck code (slide 22).** `verify_artifact(path, published_digest_hex)` reads the file in 8,192-byte chunks, computes a SHA-256 hex digest, and returns whether it equals the published value. The code checks the digest only. It does not verify a signature, so step 4 of the algorithm is not implemented in the snippet. The published digest must also be trusted, and that trust comes from the signature.

**Scale of a digest.** A full SHA-256 digest is 64 hexadecimal characters (256 bits). The deck's worked example shows only the first 8 and last 4 characters. A check that compares only the displayed fragments leaves most of the digest unverified. The comparison in the code uses the full string.

### ELI5

Publishing a digest is like sealing a box and writing the seal's serial number on the lid. You check the serial on the box you received. If the serial matches, the box is probably the one that was sealed. The signature is the proof that the serial came from the company that sealed it, and without it, anyone could print a new serial.

## Worked Examples

**Tampered model file (deck, slide 22).**

| Digest (truncated for display) | Match? |
|:-|:-|
| Published (signed): `a3f5e9c1...d47b` | Reference |
| Downloaded, clean: `a3f5e9c1...d47b` | Match |
| Downloaded, tampered: `7c2b91fa...889e` | Mismatch, so raise an alert |

The clean file matches on the displayed prefix and suffix. In practice the function compares all 64 characters, so a tampered file that happened to match the displayed fragments would still fail.

**Applying the algorithm to the tampered file:**

- Step 1 and step 2 happened at release time. The signed digest is `a3f5e9c1...d47b`.
- Step 3: the consumer computes the digest of the downloaded file, which gives `7c2b91fa...889e`.
- Step 4: the digest does not equal the signed value, so the check fails.
- Step 5: the mismatch is recorded as a tampering alert. The file is not loaded.

**Ladder reading (deck, slide 20).** A build that runs on a hosted service and produces signed provenance matches level 2. The same build reaches level 3 only if the build platform is hardened and the provenance cannot be falsified. The deck's ladder therefore separates signing from hardening. Signing alone does not reach level 3.

## Practice Questions

**Q1.** A consumer recomputes the SHA-256 digest of a downloaded model and finds that it equals the published digest. The signature check fails. Using the deck's algorithm, what is the correct outcome and why?

> **Answer:** The outcome is a tampering alert. Step 4 requires both checks, the signature and the exact digest match, and step 5 says that a mismatch in either is treated as tampering. A matching digest does not rescue the file, because the signature is what ties the digest to the publisher. The file should not be loaded, and the event should be logged with the artifact name, the expected digest, and the signature result.

**Q2.** An analyst proposes comparing only the first 8 and last 4 hexadecimal characters of the digest, to save time. Explain why this weakens the check, and state the length of a full SHA-256 digest.

> **Answer:** A full SHA-256 digest has 64 hexadecimal characters, which is 256 bits. Comparing 12 characters checks only a small part of the value. A file that differs in the unchecked middle would pass. The check is only as strong as the part of the digest it compares, so the full digest must be compared, as the code does.

**Q3.** Using the deck's SLSA ladder, a team's build runs on a hosted build service and produces signed provenance. The team says it has reached level 3. Assess the claim.

> **Answer:** Under the deck's ladder, a hosted build with signed provenance is level 2. Level 3 requires a hardened build platform and non-falsifiable provenance. The team's description does not state that the platform is hardened or that the provenance is non-falsifiable, so the claim is not supported by the description. The team would need to show the platform hardening and the provenance properties. The level labels should be checked against the current SLSA specification before the claim is written (see the verification note).

**Q4.** Describe, in words, the additional check needed to bring `verify_artifact` in line with steps 2 and 4 of the algorithm. State the inputs the function would need.

> **Answer:** The function needs the signature and the identity or public key that the publisher used. It would verify the signature over the published digest using that key, or check the Sigstore identity binding. It returns a result only when both the signature check and the digest comparison succeed. Otherwise it returns a failure and records the reason. The inputs are the artifact path, the published digest, the signature, and the trusted identity or key. How the trust root is distributed is a design question the deck does not answer.

**Q5.** The deck calls a Sigstore verification failure a high-signal TI alert. List the fields you would log for each failure, and explain what each field supports in an investigation.

> **Answer:** A useful record includes the artifact name and type (container, weights, SBOM, or report), the expected digest, the computed digest, the signature result, the identity claimed by the signer, the time, and the pipeline or consumer that performed the check. The expected and computed digests show whether the content changed. The signature result and identity show whether the release was signed by the expected party. Together they separate tampering of the artifact from a misconfiguration, such as a wrong key or identity, which the deck also lists as a possible cause.

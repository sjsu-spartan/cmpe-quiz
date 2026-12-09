# Trusted Execution Environments, Remote Attestation, and Confidential AI

## Overview

Most encryption controls protect data at rest or in transit. Confidential computing addresses the gap in between: data and code while they are being processed. The deck's example is an inference server that handles personal health information or model weights that a company would not want an infrastructure operator to read. A trusted execution environment (TEE) is the hardware mechanism that provides this isolation, and remote attestation is the procedure that lets a data owner check the TEE before releasing a secret into it.

This topic follows the supply-chain topic because the attestation pattern is the same one. The deck states it as "compute a verifiable measurement, compare it, act only on a match." The topic also covers the deck's limits for confidential AI. A TEE protects the processing environment and does not fix prompt injection, weak access policy, or output leakage.

## Key Concepts

**Confidential computing (deck, slide 24).** Isolates code and data while in use, during processing, and not just at rest or in transit.

**TEE.** A hardware-backed isolated region that shields memory and execution from other software on the same host. The deck lists Intel SGX and TDX, AMD SEV, and Arm CCA as examples.

**Use cases the deck lists:**

- Sensitive inference inputs such as PII or PHI
- Model weights and intellectual property during serving on shared or untrusted infrastructure
- Multi-party pipelines where the parties do not fully trust each other

**Attestation (deck, slide 25).** The cryptographic proof that a genuine, approved workload is running inside the TEE before any secret is released. The deck's algorithm has four steps:

1. The verifier sends a challenge (a nonce) to the TEE.
2. The TEE hardware measures the running code and configuration, then produces a signed report that includes the measurement and the nonce.
3. The verifier checks the hardware signature, then compares the measurement with an approved reference value.
4. Only if both checks succeed does the verifier release the secret, such as a decryption key or access token.

**Deck code (slide 27).** `verify_and_release(attestation_report, secret)` performs three actions in order. It checks the hardware signature and logs `ATTESTATION_SIG_INVALID` on failure. It checks the measurement against `APPROVED_MEASUREMENTS` and logs `ATTESTATION_MISMATCH` on failure. On success it logs `ATTESTATION_OK` and returns the secret.

**Gaps between the code and the algorithm (author's analysis).** The snippet does not take the nonce from step 1 as an input, so it cannot confirm that the report answers the current challenge. Without that check, a genuine report captured earlier could be replayed. The hardware signature check is a placeholder function (`hardware_signature_valid`), which the deck does not define.

**Approved measurement value (author's check).** Slide 26 shows the approved reference as `9f86d081...e5a2`. The code on slide 27 uses `'9f86d081884c7d659a2feaa0c55ad015a3bf4f1b'`, which ends in `4f1b` and not `e5a2`. The code's value has 40 hexadecimal characters, and it matches the first 40 characters of the SHA-256 digest of the string "test." This suggests a placeholder. The deck's two values should be reconciled before either is used as a reference.

**What confidential AI does not solve (deck, slide 29).**

- Prompt injection, tool misuse, and excessive agency, because logic-level misuse can occur inside an isolated environment.
- Bad governance or access controls, such as who may run workloads or query the system.
- Output leakage, because a poorly designed or logged model can leak sensitive information on its own.

The deck's bottom line is that confidential AI is one layer in defense in depth and not a substitute for guardrails, monitoring, and policy.

**TI relevance.** The deck notes that each attestation success or failure, the measurement checked, and each key-release decision are log entries that a TI program can use.

### ELI5

A TEE is a locked room inside the computer, and the attestation report is a sealed note from the room saying what program is running inside. Before handing over the key, the verifier checks the seal, then checks that the program named in the note is the one it approved. The key goes in only if both match. A note from an earlier day, or a note that describes a different program, gets no key.

## Worked Examples

**Measurement matching (deck, slide 26).**

| Report | Measurement (truncated) | Verifier action |
|:-|:-|:-|
| Approved reference | `9f86d081...e5a2` | Registered value |
| Genuine workload | `9f86d081...e5a2` | Match, so release the decryption key |
| Modified workload | `b3a8f012...7c19` | No match, so deny and alert |

Trace for the modified workload, using the deck's code:

1. The hardware signature is checked. The deck does not show the outcome, so assume it is valid, which means the code moves on to the measurement check.
2. The measurement `b3a8f012...7c19` is not in `APPROVED_MEASUREMENTS`.
3. The code logs `ATTESTATION_MISMATCH` with the measurement and returns `None`.
4. The secret is not released.

If the signature were invalid, the code would log `ATTESTATION_SIG_INVALID` and stop before the measurement comparison.

**Order of checks.** The signature check comes first. A measurement from a report whose signature is not valid has no evidential value, so comparing it with the reference would not be meaningful.

## Practice Questions

**Q1.** A verifier receives a report whose signature is valid and whose measurement is `b3a8f012...7c19`. Using the deck's code, state the outcome, the log event, and whether the secret is released. What should the TI analyst do with the event?

> **Answer:** The measurement is not in the approved set, so the code logs `ATTESTATION_MISMATCH` with the measurement and returns `None`. The secret is not released. The analyst should treat the event as a possible compromise of the workload, record the measurement and the time, and check whether the workload was modified or replaced. The deck's worked example labels this case "Deny + alert (compromise)."

**Q2.** Explain why the signature check must come before the measurement comparison in `verify_and_release`.

> **Answer:** A measurement is only meaningful if the report that carries it came from genuine hardware. If the signature fails, the measurement may have been written by someone other than the TEE, so comparing it with the reference would be comparing unverified data. The code therefore logs the signature failure and returns before the measurement is read.

**Q3.** Step 1 of the attestation algorithm sends a nonce. Explain what attack the nonce prevents, and describe the change that would make `verify_and_release` enforce it.

> **Answer:** The nonce prevents replay. Without it, an attacker who captured a genuine report from an earlier time could present that report again, and the signature and measurement would still be valid. Step 2 requires the report to include the nonce, so the verifier can confirm that the report answers its current challenge. The change is to pass the issued nonce into `verify_and_release`, compare it with the nonce inside the signed report, and deny the release on a mismatch. The deck's snippet does not do this.

**Q4.** A confidential inference service runs in a TEE. An analyst finds that the service's output reproduces customer PII from its training data. Which of the deck's listed gaps applies, and which controls should the team consider?

> **Answer:** This is output leakage. Slide 29 states that a poorly designed or logged model can leak sensitive information on its own, and that a TEE does not prevent this. The team should consider output validation or filtering, a review of what is logged, access policy on who can query the model, and monitoring for leakage patterns. The TEE protects the data while it is processed, but it does not change what the model emits.

**Q5.** Explain how attestation events become evidence for a TI program. Name three event types the deck's code produces, and state what each tells an analyst.

> **Answer:** Each attestation attempt produces a log entry, and each key-release decision is recorded with it. `ATTESTATION_SIG_INVALID` indicates that the report did not come from a verified source. `ATTESTATION_MISMATCH` indicates that the workload's measurement differs from the approved value. `ATTESTATION_OK` indicates that the workload matched and the secret was released. A sequence of mismatches from one service, or a successful attestation with an unexpected measurement, is the kind of pattern a TI analyst would investigate.

# Defense-in-Depth Stack and Frontier/GPAI Regulation

## Overview

The last part of the Week 15 deck puts the earlier topics into one stack and adds the regulatory context for general-purpose models. The stack has five layers: content provenance and watermarking, agent and tool guardrails, supply-chain signing and verification, confidential AI with attestation, and governance. The deck's argument is that each layer catches what the one before it misses. None of the layers is complete on its own.

The regulatory part covers general-purpose AI (GPAI) models whose risk may scale with capability and reach. This topic is the synthesis point for the deck, so it refers back to the topics on provenance, tool guards, digests, attestation, and maturity scoring.

## Key Concepts

**The five-layer stack (deck, slide 34).**

1. Content provenance and watermarking
2. Agent and tool guardrails
3. Supply-chain signing and verification
4. Confidential AI (TEE and attestation)
5. Governance (RMF and ISO maturity)

The deck's stated reasons for layering:

- Content signals can be stripped (topic 60).
- Agent guardrails can be bypassed by novel injections (topics 62 and 63).
- Supply-chain signing assumes key integrity (topic 64).
- Confidential AI does not fix bad governance (topic 65).

The deck's conclusion is that a mature AI TI program produces evidence at every layer, not a single "we use encryption" statement.

**Shared assumptions (author's synthesis).** Several layers depend on the same trust root: keys and identities. Provenance depends on identity verification and key management (slide 6). Supply-chain signing depends on key integrity (slide 34). Attestation depends on the hardware signature and on the approved reference list (slides 25 and 27). A compromise of a signing key or a reference list can therefore weaken more than one layer at once. The deck names the dependency for two layers but does not present it as a stack-wide risk. A team should monitor and protect the key and identity layer explicitly.

**Key takeaways (deck, slide 35).**

- Provenance and watermarking are complementary. Each can fail independently, and the green-list z-test gives a quantitative confidence level.
- Agents turn text risk into action risk. OWASP's Top 10 and least-privilege guards are the engineering response.
- Supply-chain and confidential-AI controls all reduce to one pattern: compute a verifiable measurement, compare it, and act only on a match.
- Governance standards turn "we care about safety" into auditable, scorable artifacts, and a maturity rubric makes progress visible.

**GPAI and systemic risk (deck, slide 33).** General-purpose models can be reused across many contexts, so risk may scale with capability and reach rather than with one use case. Some regulatory regimes add obligations for GPAI providers whose models are considered to carry systemic risk. The deck lists these as risk assessment, incident reporting, and cybersecurity measures.

**Training-compute threshold.** Some frameworks use a training-compute threshold, measured in FLOPs, as a presumption trigger for these obligations. The deck presents this as a way to turn "frontier capability" into a number that can be checked. The deck does not give a threshold value. It states that thresholds vary by jurisdiction and change over time, and that the current text should be checked before any figure is cited. This guide does not supply a figure for the same reason.

### ELI5

The stack is like several locks on one door. A lock on the door can be picked, so the house also has a second lock, a camera, and a rule about who holds the keys. If all the locks use the same key, losing that key weakens every lock at once. The regulation part says that a very large and widely used model may need stronger checks, and the law sets the size that counts as "very large," which changes over time.

## Worked Examples

**Stack trace for the deck's scenario (deck, slide 23).** The deck's example is a customer-support agent with CRM and email tools, a viral screenshot, and a tampered dependency. Each incident touches the stack as follows:

| Incident | Layer that catches it | Evidence the layer records (deck) |
|:-|:-|:-|
| Prompt injection via retrieved content | Agent and tool guardrails (tool allowlist, argument validation) | Blocked tool calls; retrieval source |
| Synthetic disinfo screenshot | Provenance and watermarking (credentials for exports, watermarking) | Signature verification; detector score |
| Tampered dependency or build | Supply-chain signing and verification (SLSA-aligned build, signed artifacts) | Verification failure; CI alert |

The deck notes that a single incident can touch all three themes at once.

**Failure walk-through (author's example).** Suppose the screenshot's credential was stripped by re-saving and its watermark is weakened by a crop. The provenance layer records "no credential." The watermark layer records a lower detector score, which is not proof of absence. The stack does not stop the image, but the record shows that two content signals are missing. The team then depends on the other layers in the chain, such as the workflow controls and the forensic check, rather than on a single signal.

**Frontier trigger (deck, slide 33).** No numeric value appears in the deck, and none is used in this topic. The concept is a presumption threshold: a rule that treats a model above a stated training-compute level as one that may carry systemic risk. The worked point is that a threshold converts a qualitative label into a value that can be checked, which is the same reason the deck uses numeric scores for governance maturity.

## Practice Questions

**Q1.** For each of the three incidents in the deck's scenario, name the layer that catches it and the evidence record that layer produces. Explain why the deck says one incident can touch all three themes.

> **Answer:** Prompt injection via retrieved content is caught by agent and tool guardrails, which record blocked tool calls and the retrieval source. The synthetic screenshot is caught by provenance and watermarking, which record signature verification and a detector score. The tampered dependency is caught by supply-chain signing and verification, which record a verification failure and a CI alert. The deck says one incident can touch all three themes because the scenario combines an agent that reads content, content that may be synthetic, and a build pipeline, so the same event generates evidence in more than one layer.

**Q2.** The deck lists "supply-chain signing assumes key integrity" as one reason for layering. Explain what this assumption means and name one other layer in the stack that depends on the same kind of trust.

> **Answer:** Signing a digest proves the content matches a signature only if the key that made the signature is controlled by the expected party. If the key is stolen, an attacker can sign a tampered artifact that passes the check. Provenance (slide 6) also depends on key management and identity verification. Attestation depends on the hardware signature and on the approved reference list. A key or reference compromise therefore weakens more than one layer, and the team should protect and monitor that trust root explicitly.

**Q3.** Explain what the GPAI systemic-risk concept says about how obligations scale, and why a training-compute threshold is a useful but limited tool. Do not state a numeric threshold.

> **Answer:** The concept says that obligations may scale with a model's capability and reach, not only with a single use case. A training-compute threshold is useful because it turns "frontier capability" into a quantity that can be checked. It is limited because it is one proxy, the thresholds vary by jurisdiction and change over time, and the deck says the current legal text must be verified before any figure is cited. A reader should also not infer from a threshold that the model's actual risk has been measured.

**Q4.** A team deploys an agent with a tool allowlist, a watermark detector, and a build pipeline that signs its artifacts. It does not use a TEE for inference. Which layer of the deck's stack is missing, what does the deck say that layer protects, and what does the deck say it does not protect?

> **Answer:** The confidential AI layer (TEE and attestation) is missing. The deck says that a TEE protects code and data while they are processed, which matters for sensitive inference inputs, model weights in serving, and multi-party workloads. The deck also says it does not solve prompt injection or tool misuse, bad governance or access control, or output leakage. The team's remaining layers therefore still cover those risks, but the in-use data protection is absent.

**Q5.** Write a three-sentence summary of the defense stack for an executive report. State what is established, what is not, and what the team still has to measure. Do not claim that the stack prevents attacks.

> **Answer:** The stack combines content signals, tool guardrails, signed artifacts, attestation, and governance, and each layer produces records that can be reviewed. The layers do not prevent every attack: content signals can be stripped, guardrails can be bypassed by novel injections, and the signing and attestation layers depend on key and reference integrity. The team still has to measure its detection and false-positive rates for each signal, the coverage of its tool guard, and the maturity of each governance function.

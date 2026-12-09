# OWASP Top 10 for LLM Applications and Likelihood-Impact Scoring

## Overview

Once a model can call tools, a successful attack changes what the system does, not only what it says. The deck calls this the move from "text attacks" to "action attacks," and it places agents at the newest and fastest-growing part of the LLM threat surface. This topic covers the deck's use of the OWASP Top 10 for LLM Applications as a checklist. It also covers the likelihood-times-impact (L × I) scoring the deck uses to rank an agent's risks.

The topic sits between the provenance material and the controls topics that follow. The OWASP list supplies the category, the risk pattern table gives the control and the evidence signal for each category, and the L × I score sets the order of work. The next topic covers the two controls the deck implements in code: a tool allowlist and a token budget guard.

## Key Concepts

**OWASP Top 10 for LLM Applications.** The deck describes it as a community-maintained awareness list of the most critical risks in LLM-powered applications. It covers more than the model itself: prompts, RAG and embeddings, tools and agents, integrations, deployment, and monitoring. The deck's stated uses are a threat checklist for attack-surface review, control selection, and logging and telemetry planning, and a bridge between TTPs and indicators on one side and engineering controls on the other.

The 2025 list named on slide 13 has ten entries:

- LLM01 Prompt Injection
- LLM02 Sensitive Information Disclosure
- LLM03 Supply Chain
- LLM04 Data and Model Poisoning
- LLM05 Improper Output Handling
- LLM06 Excessive Agency
- LLM07 System Prompt Leakage
- LLM08 Vector and Embedding Weaknesses
- LLM09 Misinformation
- LLM10 Unbounded Consumption

**Mapping observed signals to categories (deck, slide 14).** The deck maps three observable signals to OWASP categories:

- Unusual tool-call sequences, blocked actions, and step-up authentication triggers map to LLM06 and LLM01.
- Retrieval from unexpected domains and high similarity to known injection strings map to LLM08 and LLM01.
- Token or cost spikes, repeated retries, and long context stuffing map to LLM10.

The deck describes this as the evidence-signal column of a risk register entry. OWASP supplies the category, and the observed signal supplies the evidence.

**Risk pattern, control, and evidence (deck, slide 15).** Each pattern is paired with a control and a signal:

| Risk pattern | Control | Evidence signal |
|:-|:-|:-|
| Prompt injection leading to tool misuse | Least-privilege tools; scoped credentials | Blocked tool calls; anomalous arguments |
| Data exfiltration via tool output or logs | Read-only defaults; output filtering | Unusual data volume in responses |
| System prompt leakage or policy bypass | Prompt hardening; output validation | Leaked-prompt pattern matches |
| Unbounded consumption (cost or denial of service) | Rate and token budget limits | Token or cost spikes; repeated retries |

**Likelihood-impact scoring.** The deck's score is L × I, where L is likelihood and I is impact. The deck does not state the numeric range used for L and I in its example. The ranking that follows depends on the scale chosen, so a register should state the scale.

## Worked Examples

**Scenario (deck, slide 16):** a customer-support agent has CRM and email tool access.

| OWASP category | L | I | L × I |
|:-|:-|:-|:-|
| LLM01 Prompt Injection | 4 | 4 | 16 |
| LLM06 Excessive Agency | 3 | 5 | 15 |
| LLM10 Unbounded Consumption | 3 | 3 | 9 |

The ranking is LLM01 (16), then LLM06 (15), then LLM10 (9). The deck's argument for LLM01 is that injected content is easy to plant (high likelihood) and can trigger the CRM and email tools (high impact). The deck recommends fixing the control path for LLM01 first, then scoping what the agent can do for LLM06, so that excessive agency is limited even if an injection succeeds.

**Sensitivity check (author's arithmetic).** Changing one likelihood changes the order. If LLM06 were scored L = 4 with I = 5, its score would be 20 and it would rank above LLM01. A register score is sensitive to a single estimate, so the team should record the reason for each value. The product also means that a 3 × 5 and a 5 × 3 both score 15, although the two situations call for different controls.

**Register entry skeleton (author's example, values are not from the deck):**

- Risk: prompt injection via retrieved content leads to a tool call that sends email.
- Category: LLM01, with LLM06 as the downstream effect.
- Control: tool allowlist and argument validation (next topic).
- Evidence signal: blocked tool calls and retrieval source domain (deck, slide 23).
- L and I: scored on the stated scale, with a one-line reason for each.

## Practice Questions

**Q1.** Map each of the following observed signals to an OWASP category, using the deck's mapping: (a) unusual tool-call sequences and step-up authentication triggers; (b) retrieval from unexpected domains with high similarity to known injection strings; (c) token and cost spikes with repeated retries.

> **Answer:** (a) LLM06 Excessive Agency and LLM01 Prompt Injection. (b) LLM08 Vector and Embedding Weaknesses and LLM01 Prompt Injection. (c) LLM10 Unbounded Consumption. The deck gives these as the mapping on slide 14.

**Q2.** A hypothetical agent has three risks with the following hypothetical scores: LLM02 with L = 2 and I = 5, LLM05 with L = 4 and I = 2, and LLM07 with L = 3 and I = 3. Compute each L × I score and rank the risks. (These values are invented for the exercise and do not come from the deck.)

> **Answer:** LLM02 = 2 × 5 = 10. LLM05 = 4 × 2 = 8. LLM07 = 3 × 3 = 9. Ranking: LLM02 (10), then LLM07 (9), then LLM05 (8).

**Q3.** In the deck's scenario, LLM06 is scored L = 3 and I = 5. What is the smallest integer likelihood that would make LLM06 rank above LLM01 (score 16), holding I = 5? Show the calculation.

> **Answer:** The score is L × 5. To exceed 16, L × 5 > 16, so L > 3.2. The smallest integer is L = 4, which gives 20. With integer scores, a likelihood change from 3 to 4 is enough to reverse the ranking, which shows that the order is sensitive to a single estimate.

**Q4.** The deck recommends limiting what an agent can do even when an injection succeeds, in addition to fixing the injection path. Explain the reasoning in terms of defense in depth and why the two controls address different points in the attack.

> **Answer:** The injection control reduces the chance that untrusted content changes the agent's plan. The excessive agency control reduces what a changed plan can cause. The two controls fail independently. If the injection control misses a novel injection, a scoped tool set still limits the damage. The deck's own framing of the LLM01 and LLM06 pair (slide 16) supports this reading.

**Q5.** Write a risk register entry for prompt injection leading to tool misuse, using the four fields in the deck's risk pattern table. Include an L × I score and state the scale you assume.

> **Answer:** A sample entry: risk pattern, prompt injection leading to tool misuse; control, least-privilege tools with scoped credentials and argument validation; evidence signal, blocked tool calls and anomalous arguments in the tool log. The scale assumed is 1 to 5 for both L and I (an author assumption, since the deck does not state one). With L = 4 and I = 4, the score is 16. The entry should also record why L = 4 was chosen, for example, the number of untrusted input channels the agent reads.

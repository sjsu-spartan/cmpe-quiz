# Algorithm 73: RACI-Weighted Accountability Score (RAS)

## Overview

Auditors often record that nobody is clearly accountable for a step in a deployment or incident process. The 35-slide companion deck (slides 25 and 26) turns that finding into a number. Each critical step gets a completeness value c_i and a criticality weight w_i. The score is RAS = 100 x sum_i (w_i x c_i). The deck says the score should sit in the model card or governance appendix for high-stakes systems (slide 25).

The name refers to a RACI matrix (Responsible, Accountable, Consulted, Informed). The formula does not use those roles. It uses three completeness levels, defined by owner, backup, and evidence artifact. The score therefore cannot show which role is missing.

RAS, like CAS, EPS, and DDI, is a construct introduced in the companion deck (slide 35). It is not established literature. Its bands and weights are the deck's choices.

## Key Concepts

- **Completeness c_i:** one of three values per step (slide 25). 0 means no owner is assigned. 0.5 means an owner is assigned, but there is no backup or evidence artifact. 1 means an owner is assigned and an evidence artifact is defined, such as a ticket or a change record.
- **Criticality weight w_i:** how much the step matters if it fails. The weights sum to 1 (slide 25). The deck's example uses 0.20, 0.30, 0.25, and 0.25. The slides do not say how weights are chosen. Treat them as value judgments and record them before scoring, as Algorithm 36 recommends for CAS weights.
- **RAS:** a number from 0 to 100. The deck's bands (slide 26) are 85 or more for a strong chain, 60 to 84 for adequate, and below 60 for weak. A weak chain should be remediated before high-risk deployment.
- **Averaging:** a missing owner on one step lowers RAS by w_i x 100 points. The total can still land in the adequate band. Algorithm 36 shows the same problem for CAS, where the remedy is a floor rule. The deck does not propose a floor for RAS.
- **Uniform half-completeness:** if every step has c_i = 0.5, the score is 50 for any weights that sum to 1. That is in the weak band.

### ELI5

Each step in the chain gets a grade for "who owns this, and can we show it." The grade is 0, one half, or 1. The weights say which steps count most. RAS is the weighted average of the grades, scaled to 100.

## Worked Examples

**Example 1, the deck's incident chain (slide 26).**

| Step | w_i | c_i | Contribution w_i x c_i |
|---|---|---|---|
| Triage | 0.20 | 1 (owner and ticket template) | 0.200 |
| Containment | 0.30 | 1 (owner and change record) | 0.300 |
| Root cause | 0.25 | 0.5 (owner, no postmortem template) | 0.125 |
| Remediation | 0.25 | 0.5 (owner, no evidence linkage) | 0.125 |

The weights sum to 1.00. The contributions sum to 0.75, so RAS = 75.0. That is in the adequate band, which matches the deck's label "Adequate with gaps."

**Example 2, the effect of one change.** Starting from Example 1:

- Root cause moves from c = 0.5 to c = 1. Its contribution rises by 0.25 x 0.5 = 0.125. RAS = 87.5, which is in the strong band. One evidence artifact moves the chain across a band edge.
- Remediation moves from c = 0.5 to c = 0. Its contribution falls by 0.125. RAS = 62.5, still adequate.
- Triage moves from c = 1 to c = 0. Its contribution falls by 0.20. RAS = 55.0, which is weak.

**Example 3, averaging hides a missing owner.** Suppose triage has no owner (c = 0) and the other three steps are at c = 1. Then RAS = 100 - 0.20 x 100 = 80.0. The chain has a step with no owner and still reads as adequate. A gate that reads only the band would not block it.

**Example 4, weights change the score.** Keep the completeness values (1, 1, 0.5, 0.5) from Example 1.

- Equal weights of 0.25 each: 0.25 + 0.25 + 0.125 + 0.125 = 0.75, so RAS = 75.0.
- Weights (0.10, 0.20, 0.35, 0.35): 0.10 + 0.20 + 0.175 + 0.175 = 0.65, so RAS = 65.0.

Both values are adequate. The number moves by 10 points from the weights alone, with no change to any control.

## Practice Questions

**Q1.** In Example 1, the root cause step has no owner (c = 0). Keep the other steps as they are. Compute RAS and give its band.

> **Answer:** 0.20 + 0.30 + 0 + 0.125 = 0.625, so RAS = 62.5. That is in the adequate band (60 to 84), only just above the weak threshold. The missing owner on a 0.25-weight step cost 12.5 points, and the chain still does not read as weak.

**Q2.** The name "RACI-weighted" suggests the score checks roles. Describe what the formula does check, and what it does not.

> **Answer:** The formula checks, for each weighted step, whether an owner is assigned, whether a backup exists, and whether an evidence artifact is defined. It does not check the Responsible, Accountable, Consulted, or Informed roles separately. It also does not check whether the named owner has the authority or capacity to act. An auditor who needs role-level evidence has to read the RACI matrix directly and use RAS as a summary only.

**Q3.** Example 3 gives RAS = 80 with one step lacking an owner. Propose a rule that blocks this case without changing the formula. State one cost of the rule.

> **Answer:** A floor rule, borrowed from the floor logic in Algorithm 36: any step with c = 0 blocks release, whatever the total. The cost is that a zero on a low-weight step now blocks a chain that the averaged score would pass. The team has to decide, before scoring, whether any zero is acceptable and on which steps. The deck does not propose this rule. It is a suggestion built on the reasoning in Algorithm 36.

**Q4.** Show that if every step has c_i = 0.5, RAS = 50 for any weights that sum to 1. What does this imply for a chain where owners are named everywhere but no evidence exists?

> **Answer:** RAS = 100 x sum_i (w_i x 0.5) = 100 x 0.5 x sum_i w_i = 100 x 0.5 x 1 = 50. Fifty is below 60, so the chain is weak. Naming owners without evidence artifacts keeps every step at 0.5 and leaves the chain in the weak band under any weights.

**Q5.** The deck uses weights 0.20, 0.30, 0.25, and 0.25. Give one reason a team might choose different weights, and one way to record the choice.

> **Answer:** A team may judge that a root cause failure does more harm than a containment failure for its system, which moves weight toward the root cause step. The choice should be written into the register entry with the reason for each weight and a date, before any completeness value is scored. Changing the weights after the scores are known can change the band, so the record protects the result.

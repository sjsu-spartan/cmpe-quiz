# Algorithm 10: Sequential Bayesian Updating

## Overview

Sequential Bayesian updating is a way of turning a stream of evidence, arriving one piece at a time, into a single running probability that some hypothesis (for example, "this traffic is an attack") is true. Rather than recomputing a full posterior from scratch with each new observation, the algorithm works in odds space: it converts the current probability to odds, multiplies those odds by a likelihood ratio (LR) that represents how strongly the new evidence favors the hypothesis, and converts the result back to a probability. Each piece of evidence is reduced to a single number, its LR, which makes the update mechanical and composable across an arbitrarily long chain of observations.

The feature of this algorithm that trips students up is the direction of the likelihood ratio. Most people implicitly assume that "updating with evidence" always means becoming more confident in the hypothesis being tracked, but that is only true when LR > 1. A likelihood ratio below 1 is exculpatory: it means the observed evidence is more consistent with the hypothesis being false than with it being true, and multiplying the odds by a number less than 1 shrinks those odds, which lowers the resulting posterior probability. Odds are the ratio P/(1-P), so when a fraction less than 1 is multiplied in, the odds, and therefore the probability, move down even though a genuine update just happened. Treating every piece of evidence as confidence-increasing is a conceptual error, not just an arithmetic one; LR = 0.5 is just as much "updating" as LR = 4.0, it is simply updating in the opposite direction.

A second, less error-prone property of the algorithm is that the order in which evidence arrives does not affect the final posterior. Because odds updates are pure multiplication (odds_new = odds_old * LR), and multiplication is commutative, LR_A * LR_B * LR_C produces the same final odds as LR_C * LR_A * LR_B regardless of the sequence in which the evidence was actually observed. This means an analyst does not need to worry about "what if we had seen the IP reputation check before the burst detection"; the chain can be processed in any order and the final belief converges to the same number.

In an AI threat intelligence setting, this algorithm formalizes how an analyst (or an automated triage system) should combine multiple weak or partial signals, such as traffic bursts, IP reputation, pattern matches, and timing, into a single calibrated confidence score rather than making a binary decision off any single signal in isolation. Because the method tracks a continuous posterior rather than a hard yes/no at each step, it naturally supports setting a decision threshold (e.g., block automatically above 0.5, otherwise route to manual triage) and makes explicit exactly how much each piece of evidence moved the needle, in which direction, and by how much.

## Key Concepts

- **What it does:** Converts a stream of evidence into a running posterior probability. Each piece of evidence is represented as a likelihood ratio (LR). The LR multiplies the current odds.
- **Key formulas:**

$$
\begin{aligned}
\text{odds} &= \frac{P}{1 - P} \\
\text{odds}_{\text{new}} &= \text{odds}_{\text{old}} \times \text{LR} \\
P_{\text{new}} &= \frac{\text{odds}_{\text{new}}}{1 + \text{odds}_{\text{new}}}
\end{aligned}
$$

- **The trap:** LR < 1 is exculpatory (lowers belief). Order of evidence does not affect the final posterior, because odds updates are pure multiplication and multiplication is commutative.
- **Why LR < 1 lowers belief:** Odds are the ratio P/(1-P). Multiplying by an LR less than 1 shrinks the odds ratio, which lowers the posterior probability. Example: if P = 0.1 (odds = 1/9 ~= 0.111), and evidence has LR = 0.5 (exculpatory evidence cuts the odds in half), the new odds = 0.111*0.5 = 0.0556, giving a new P ~= 0.053. The belief went down even though an update with real evidence just occurred. This is correct behavior: evidence with LR < 1 is exculpatory, meaning it makes the hypothesis LESS likely, not more. Many students expect every update to increase confidence, but that assumption is wrong.
- **Order independence:** Because LR_A * LR_B * LR_C = LR_C * LR_A * LR_B (multiplication is commutative), the sequence in which evidence is processed does not change the final posterior probability.
- **Common mistakes to avoid:** Converting P to odds as (1-P)/P instead of the correct P/(1-P), then needing to invert the final result to recover the right answer. Always double-check: odds = P/(1-P), and P = odds/(1+odds).

## Worked Examples

**Setup:**
- Prior probability of attack: P_0 = 0.02 (base rate is 2%)
- odds_0 = 0.02 / (1 - 0.02) = 0.02 / 0.98 = 0.0204

Evidence arrives in sequence:

1. **Burst detection** (6 reqs/sec, normal is 1): LR = 6.0
   - odds = 0.0204 * 6.0 = 0.1224
   - P = 0.1224 / 1.1224 = 0.109 (10.9% probability of attack)

2. **IP reputation** (IP is whitelisted as known-good): LR = 0.5
   - odds = 0.1224 * 0.5 = 0.0612
   - P = 0.0612 / 1.0612 = 0.058 (5.8%, evidence LOWERED the attack belief)

3. **Request pattern matches known botnet**: LR = 4.0
   - odds = 0.0612 * 4.0 = 0.2449
   - P = 0.2449 / 1.2449 = 0.196 (19.6%, back up)

4. **Request time is during business hours** (attack less likely off-hours): LR = 3.0
   - odds = 0.2449 * 3.0 = 0.7347
   - P = 0.7347 / 1.7347 = 0.424 (42.4% final posterior)

The final posterior of 0.424 does NOT exceed a 0.5 decision threshold, so no automatic block decision is triggered. Manual triage is recommended instead.

## Practice Questions

**Q1.** Prior probability of a phishing attempt is P_0 = 0.05. Two pieces of evidence arrive: (1) the sender domain was registered 2 days ago, LR = 3.0, and (2) the email passes a strict DKIM/SPF check, LR = 2.0 (because legitimate senders almost always pass this check, so passing it is still mildly incriminating in this scenario). Compute the posterior after each update.

> **Answer:** odds_0 = 0.05 / 0.95 = 0.0526. After evidence 1: odds = 0.0526 * 3.0 = 0.1579, P = 0.1579 / 1.1579 = 0.136 (13.6%). After evidence 2: odds = 0.1579 * 2.0 = 0.3158, P = 0.3158 / 1.3158 = 0.240 (24.0% final posterior).

**Q2.** Prior probability of malicious insider activity is P_0 = 0.10. Evidence A (unusual file access volume) has LR = 5.0 and Evidence B (access occurred from a previously unseen device) has LR = 0.4. Compute the final posterior twice: once applying A then B, and once applying B then A. Confirm the two orders give the same result.

> **Answer:** odds_0 = 0.10 / 0.90 = 0.1111. Order A then B: odds after A = 0.1111 * 5.0 = 0.5556; odds after B = 0.5556 * 0.4 = 0.2222; P = 0.2222 / 1.2222 = 0.182 (18.2%). Order B then A: odds after B = 0.1111 * 0.4 = 0.0444; odds after A = 0.0444 * 5.0 = 0.2222; P = 0.2222 / 1.2222 = 0.182 (18.2%). Both orders converge to the same final posterior of approximately 18.2%, confirming that the update is order-independent because odds multiplication is commutative.

**Q3.** Prior probability of a fraudulent transaction is P_0 = 0.20. A single piece of evidence arrives: the transaction is from a long-standing, verified customer account, LR = 0.2 (strongly exculpatory). Compute the posterior and state in words why the probability moved in the direction it did.

> **Answer:** odds_0 = 0.20 / 0.80 = 0.25. odds_new = 0.25 * 0.2 = 0.05. P_new = 0.05 / 1.05 = 0.048 (4.8%). The posterior dropped sharply from 20% to about 4.8% because LR = 0.2 is well below 1, meaning this evidence is far more consistent with "not fraud" than with "fraud." A likelihood ratio below 1 always lowers the odds, and therefore the probability, regardless of how confident the prior was.

**Q4.** Prior probability of a compromised account is P_0 = 0.01. Three pieces of evidence arrive in sequence: login from a new country, LR = 10.0; failed MFA challenge, LR = 8.0; and password changed within the last hour, LR = 2.0. Compute the posterior after each step.

> **Answer:** odds_0 = 0.01 / 0.99 = 0.0101. After evidence 1: odds = 0.0101 * 10.0 = 0.1010, P = 0.1010 / 1.1010 = 0.092 (9.2%). After evidence 2: odds = 0.1010 * 8.0 = 0.8081, P = 0.8081 / 1.8081 = 0.447 (44.7%). After evidence 3: odds = 0.8081 * 2.0 = 1.6162, P = 1.6162 / 2.6162 = 0.618 (61.8% final posterior). This crosses a typical 0.5 decision threshold, which would justify an automatic containment action rather than manual triage.

**Q5.** Prior probability of an attack is P_0 = 0.30. A single piece of evidence arrives with LR = 1.0 (a neutral observation that neither supports nor refutes the hypothesis). What is the posterior, and what does this illustrate about the meaning of LR = 1.0?

> **Answer:** odds_0 = 0.30 / 0.70 = 0.4286. odds_new = 0.4286 * 1.0 = 0.4286 (unchanged). P_new = 0.4286 / 1.4286 = 0.300 (30%, unchanged from the prior). This illustrates that LR = 1.0 represents perfectly neutral evidence: it is equally likely to be observed whether the hypothesis is true or false, so it carries no information and leaves the posterior exactly where the prior was.

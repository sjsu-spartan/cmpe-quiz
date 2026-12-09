# Severity Triage and Containment Selection

## Overview

Once an alert reaches the playbook, two decisions follow. The first is how urgently to act, which the deck answers with a severity score: impact multiplied by likelihood, mapped to three triage outcomes. The second is how to contain the incident, which the deck answers by comparing the total cost of each containment option and choosing the cheapest. The deck works both decisions on one running example: a model that leaks training data, scored at 20. A second scenario (prompt injection, score 12) reuses the triage rule in topic 58.

The two rules are simple, but the deck's cost figures and thresholds are inputs that an organization must supply. The arithmetic is easy to check. What needs care is knowing which inputs were measured and which were assumed.

## Key Concepts

- **Severity score (slide 9).** Severity = Impact (1 to 5) x Likelihood (1 to 5). Products of integers in this range fall between 1 and 25.
- **Triage bands (slides 9 and 10).** Score 1 to 6: monitor only. Score 7 to 14: triage-team review within the shift. Score 15 to 25: immediate escalation with containment, and owner sign-off required. The code on slide 10 implements these bands as `score <= 6`, `score <= 14`, and otherwise, with `owner_signoff_required = score >= 15`.
- **Containment total cost (slide 11).** Total cost = Downtime cost + Residual-risk cost. The playbook selects the option with the lowest total. Slide 12 implements this as `min(costed, key=costed.get)`.
- **Deck inputs.** The costs ($20,000 per hour of downtime, $500 residual for full rollback, and so on) are illustrative values for one incident. They are not measured across incidents, and the deck does not say how they were estimated.
- **Narrowest containment.** The slide 11 text recommends that the playbook default to "the narrowest containment that resolves the specific finding." The cost minimum in this example happens to select the same option, but the cost rule and the narrowest-containment rule are separate statements.
- **Scenario 1 cost.** Slide 28 gives a containment cost of "~$6,500 (Slide 11 method)" for a score-12 incident. The slide 11 method applied to slide 11 inputs yields $7,000 for the score-20 incident. The $6,500 figure cannot be reproduced from the deck's inputs, so its basis is unstated.

## Worked Examples

**Example 1: Triage outcomes.**

| Impact | Likelihood | Score | Band | Owner sign-off |
|-|-|-|-|-|
| 1 | 2 | 2 | Monitor only | No |
| 3 | 4 | 12 | Triage-team review | No |
| 5 | 4 | 20 | Immediate escalation | Yes (20 >= 15) |

**Example 2: Containment totals for the score-20 incident.**

- Full rollback: 40,000 + 500 = 40,500
- Feature-flag disable: 5,000 + 2,000 = 7,000
- Rate-limit only: 500 + 30,000 = 30,500

Minimum = 7,000 (feature-flag disable). Full rollback costs 40,500 - 7,000 = 33,500 more. Rate-limit costs 30,500 - 7,000 = 23,500 more.

**Example 3: Breakpoints (derived for this guide, not shown on the slides).** Hold the feature-flag downtime at 5,000 and vary its residual-risk cost r. The feature flag remains cheaper than rate-limit only while 5,000 + r < 30,500, which means r < 25,500. It remains cheaper than full rollback while 5,000 + r < 40,500, which means r < 35,500. The binding constraint is the rate-limit option at r = 25,500.

## Practice Questions

**Q1.** An alert has impact 4 and likelihood 4. A second alert has impact 2 and likelihood 6. Give the score, triage band, and owner sign-off status for each.

> **Answer:** Alert 1: 4 x 4 = 16. Band: immediate escalation with containment. Owner sign-off: required (16 >= 15). Alert 2: 2 x 6 = 12. Band: triage-team review within shift. Owner sign-off: not required (12 < 15).

**Q2.** Using the slide 11 inputs, compute the total cost of each containment option and identify the minimum. Then assume the feature-flag downtime cost rises to $12,000 while everything else is unchanged. Does the choice change?

> **Answer:** Baseline totals are 40,500 (rollback), 7,000 (feature flag), and 30,500 (rate limit). The minimum is the feature flag. With downtime at 12,000, the feature-flag total is 12,000 + 2,000 = 14,000. That remains the minimum against 40,500 and 30,500, so the choice does not change.

**Q3.** Explain why the rate-limit option has a low downtime cost but a high total cost, and what the deck assumes about the attacker to produce the high residual figure.

> **Answer:** Rate limiting costs $500 in downtime because it changes little for legitimate users. Its residual-risk cost of $30,000 is high because the deck assumes the attack is likely to continue, and that a determined attacker can still exfiltrate data slowly. The total is dominated by the residual term, so the option is cheap to deploy and expensive to leave in place.

**Q4.** A playbook author proposes: "For any score of 15 or higher, always choose full rollback." Using the deck's numbers, compute what this rule costs for the score-20 incident relative to the cost-minimizing choice, and state which deck statement argues against the rule.

> **Answer:** Full rollback costs 40,500 against 7,000 for the feature flag, a difference of 33,500. The slide 11 text argues against the rule. It says the playbook should default to the narrowest containment that resolves the specific finding, and that full rollback "removes far more functionality than the incident requires." A cost-based rule would also select the feature flag here, so the author's rule conflicts with both the cost rule and the narrowest-containment rule.

**Q5.** Slide 28 states a containment cost of "~$6,500 (Slide 11 method)" for a score-12 incident. Determine whether the slide 11 method, applied to slide 11 values, can produce this figure, and list what information would be needed to check it.

> **Answer:** The slide 11 values belong to the score-20 incident. Their minimum total is $7,000, not $6,500. The method itself is a minimum-total rule, so $6,500 would require a feature-flag option with downtime plus residual equal to 6,500 for the score-12 incident. The scenario does not give those inputs. To check the figure, a reader needs the downtime cost and residual-risk cost for the scenario's containment option.

# Algorithm 74: Escalation Priority Score (EPS)

## Overview

On-call auditors receive several signals at once: a drift statistic, a security alert, an accountability score, and a documentation gap. The 35-slide companion deck (slides 30 to 33) fuses four signals into one triage number, EPS, and maps it to a response tier. The deck builds EPS only from metrics it defines elsewhere, so one review can reuse evidence already on file: PSI (Algorithm 31), the z-score (Algorithm 33), RAS (Algorithm 73), and DDI (Algorithm 37).

EPS is a construct introduced in the companion deck (slide 35). It is not established literature. Its weights, caps, and tier cut-offs are the deck's choices.

## Key Concepts

- **Formula (slide 30):** EPS = 100 x [0.35 x norm(PSI) + 0.35 x norm(z) + 0.15 x (100 - RAS)/100 + 0.15 x DDI/100].
- **Normalizations:** norm(PSI) = min(PSI / 0.25, 1) and norm(z) = min(|z| / 6, 1). Each normalized term lies in [0, 1].
- **Weights:** 0.35, 0.35, 0.15, and 0.15. They sum to 1.00. The deck gives no derivation for them.
- **Tiers (slide 30):** EPS of 70 or more is P1 (immediate escalation). 40 to 69 is P2 (priority review within 24 hours). Below 40 is P3 (routine monitoring).
- **Caps:** PSI above 0.25 scores the same as PSI = 0.25. |z| above 6 scores the same as |z| = 6. The cap on PSI removes the distinction between "major" shifts, which slide 8 treats as one band (PSI > 0.25).
- **Points per term:** the drift term contributes at most 35 points, the security term at most 35, the accountability term at most 15, and the documentation term at most 15. The governance and documentation terms together add at most 30 points.
- **Consequence of the caps:** P1 needs at least 40 points from the drift and security terms together, because the other two terms add at most 30. A single saturated security term (35 points) cannot reach P1 by itself.
- **Mixed windows:** PSI is a distribution comparison over a monitoring window. The z-score in the deck's example is a single day's count. The formula combines the two without a stated rule for matching windows. Record the window with each input.

### ELI5

Each of the four signals is scaled to a 0 to 1 range, then given points. The security and drift signals can each earn up to 35 points. The governance and documentation signals earn up to 15 each. The total is the EPS, and the tier tells the on-call auditor how fast to respond.

## Worked Examples

**Example 1, the deck's end-to-end TrustScore case (slides 31 and 32).** Inputs: PSI = 0.107, |z| = 6.0, RAS = 75, DDI = 29.2%.

- norm(PSI) = min(0.107 / 0.25, 1) = 0.428
- norm(z) = min(6.0 / 6, 1) = 1.000
- (100 - 75) / 100 = 0.250
- DDI / 100 = 0.292

Points per term:

- Drift: 0.35 x 0.428 x 100 = 14.98
- Security: 0.35 x 1.000 x 100 = 35.00
- Accountability: 0.15 x 0.250 x 100 = 3.75
- Documentation: 0.15 x 0.292 x 100 = 4.38

Sum = 58.11, which prints as EPS = 58.1. Tier P2, priority review within 24 hours. The deck's own sentence describes security as "maxed contribution" and drift as "moderate." That matches the points above.

**Example 2, the maximum the other inputs allow.** Keep PSI = 0.107, RAS = 75, and DDI = 29.2. The security term is already saturated at |z| = 6.0. Any larger |z| leaves EPS at 58.1. The result is still P2, and no security reading can move it to P1. Only a change in the drift or accountability inputs can do that.

**Example 3, a security spike alone.** Suppose PSI = 0, RAS = 100, DDI = 0, and |z| = 6.0. EPS = 35.0, which is P3 (routine monitoring). A one-day spike on a single endpoint does not escalate by itself under these weights. The deck's own TrustScore case also includes drift and accountability terms.

**Example 4, the P1 boundary.** Set PSI = 0.25 (drift term 35.0), RAS = 0 (accountability term 15.0), and DDI = 100 (documentation term 15.0). These three terms sum to 65.0. The security term must supply 5.0 points for EPS to reach 70. Its term is 0.35 x (|z| / 6) x 100, so 5.0 requires |z| = 6 x 5.0 / 35 = 0.857. The total is 35.0 + 5.0 + 15.0 + 15.0 = 70.0, which is P1. The maximum EPS is 100, when all four terms are saturated.

**Example 5, a practice-style recomputation.** PSI = 0.20, z = -4.5, RAS = 60, DDI = 10.

- norm(PSI) = 0.80, term = 0.28
- norm(z) = 4.5 / 6 = 0.75, term = 0.2625
- (100 - 60) / 100 = 0.40, term = 0.06
- 10 / 100 = 0.10, term = 0.015

EPS = 100 x (0.28 + 0.2625 + 0.06 + 0.015) = 61.75, which prints as 61.8. Tier P2.

**Example 6, the deck's card inputs.** The DDI of 29.2% is the value for Card B on slide 29. Its missing fields are out-of-scope uses (weight 3), evaluation slices (weight 2), and monitoring triggers (weight 2). The total missing weight is 7 of 24, which gives 7 / 24 = 29.2%. Card C is missing weights 3 + 3 + 2 + 2 + 2 + 1 = 13 of 24, which gives 54.2%. The DDI definition is in Algorithm 37.

## Practice Questions

**Q1.** The TrustScore case uses PSI from a credit-model score distribution (slide 9), |z| from a rarely used internal scoring endpoint (slide 18), RAS from a generic incident chain (slide 26), and DDI from a model card (slide 29). Slide 32 presents all four as one model, TrustScore v3.2. What does the composite represent, and what must an auditor check before trusting the 58.1?

> **Answer:** The 58.1 combines four signals from different worked examples. Each input is correct for its own example, but the deck does not show that the four inputs belong to the same system and time window. An auditor has to confirm that each input was measured on TrustScore v3.2, over the same window, and with the same version of each metric before reading EPS as one system's score. If the inputs come from different systems, the composite is a demonstration of the formula, not a finding about one model.

**Q2.** Using the weights and caps, show that governance and documentation gaps together can add at most 30 points to EPS. What does this imply about P1?

> **Answer:** The accountability term is 0.15 x (100 - RAS)/100 x 100, which is at most 15 when RAS = 0. The documentation term is 0.15 x DDI/100 x 100, which is at most 15 when DDI = 100. Together they add at most 30. A P1 result (EPS of 70 or more) therefore needs at least 40 points from the drift and security terms. Governance and documentation gaps alone cannot escalate a model to P1.

**Q3.** PSI = 0.107, RAS = 75, and DDI = 29.2 stay fixed. Find the smallest |z| that would move EPS from P2 into P1. Give your reasoning.

> **Answer:** No |z| does it. With those three inputs, the non-security terms sum to 14.98 + 3.75 + 4.38 = 23.11. The security term is at most 35, so the largest EPS is 58.11, which is P2. The P1 threshold is 70. To reach P1 at these inputs, the drift or accountability input must change. For example, a PSI of at least 0.25 contributes 35 points, which together with a saturated security term gives 70 before the accountability and documentation terms.

**Q4.** The cap on norm(PSI) is at PSI = 0.25. Slide 8 calls every PSI above 0.25 a "major shift." Explain what the cap discards, and propose one change to the scale that keeps the cap but records the information.

> **Answer:** A PSI of 0.25 and a PSI of 0.60 receive the same drift points (35), so the score does not separate a marginal major shift from a severe one. One change that keeps the cap is to report the raw PSI next to EPS in the escalation record, so the reviewer sees the magnitude. Another is to raise the cap, which changes how far the drift term can move the total. That is a change of scale and must be documented as a new version of the formula. The deck does not discuss either option.

**Q5.** Give one reason to pre-register the EPS weights (0.35, 0.35, 0.15, 0.15) before scoring, and state one way to test whether the tier decision depends on them.

> **Answer:** The weights are value judgments. Without a record made before the scores are known, a team can adjust them until a model's tier matches an expected result. A test is a sensitivity check: recompute EPS with alternative weights such as (0.25, 0.25, 0.25, 0.25) for the same inputs and check whether the tier changes. For the TrustScore inputs, equal weights give 0.25 x (0.428 + 1 + 0.25 + 0.292) x 100, which is about 49. That is still P2, but the number moves by about 9 points from the 58.1 under the deck's weights. The tier held in this case, and the number did not.

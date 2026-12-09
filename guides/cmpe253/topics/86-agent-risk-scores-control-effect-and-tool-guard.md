# Agent Risk Scoring, Control Effect, and the Tool Guard

## Overview

Slides 14 to 17 of the Numerical Companion (cited as "slide N") take the Deep Dive's OWASP-based agent risk worked example for a CRM and email support agent and complete it. Slide 14 scores all ten OWASP LLM risks as likelihood times impact. Slide 15 places them on a 5 x 5 matrix. Slide 16 applies a control to each of five risks and recomputes the total. Slide 17 runs the Deep Dive's tool guard on 10,000 simulated calls.

Three of the ten scores (LLM01, LLM06, LLM10) come from the Deep Dive. The other seven, the control effectiveness values, and the attack mix are illustrative assumptions, as the slides state. Topic 62 covers the L x I method itself and topic 63 covers the guard's code. This topic covers the numerical extensions.

## Key Concepts

- **Score (slide 14).** Risk = L x I, each on a 1 to 5 scale. Bands: 15 and above is high, 9 to 14 is medium, 8 and below is low.
- **Scores (slide 14).** LLM01 (4 x 4) = 16, LLM06 (3 x 5) = 15, LLM02 (3 x 4) = 12, LLM05 (3 x 3) = 9, LLM10 (3 x 3) = 9, LLM03 (2 x 4) = 8, LLM04 (2 x 3) = 6, LLM07 (3 x 2) = 6, LLM08 (2 x 3) = 6, LLM09 (3 x 2) = 6. Total 93, mean 9.3. The top two risks hold (16 + 15) / 93 = 33% of the total.
- **Matrix (slide 15).** Of the 25 cells, 6 have a product of at least 15 (15, 16, 20, 15, 20, 25), 5 are in the 9 to 14 band (9, 10, 10, 12, 12), and 14 are 8 or below. The ten risks occupy seven distinct cells: two high cells (2 risks), two medium cells (3 risks), and three low cells (5 risks).
- **Control effect (slide 16).** Control effectiveness e is the share of likelihood removed, so the residual is L x I x (1 - e). Slide 16 uses LLM01 allowlist e = 0.75 (16 to 4.0), LLM06 scoped tools e = 0.6 (15 to 6.0), LLM02 output filter e = 0.6 (12 to 4.8), LLM05 encoding e = 0.6 (9 to 3.6), LLM10 budgets e = 0.8 (9 to 1.8). The other five risks (8 + 6 + 6 + 6 + 6 = 32) keep their scores.
- **Total after controls (slide 16, recomputed).** 4.0 + 6.0 + 4.8 + 3.6 + 1.8 + 32 = 52.2, a reduction of 40.8 points or 43.9% from 93. The deck rounds to 52 and 44%.
- **Next target (slide 16).** After the five controls, LLM03 supply chain (8) is the highest uncontrolled risk. Its score is above every residual from the five controls (the largest is LLM06 at 6.0).
- **Tool guard (slide 17).** Three checks: tool on an allowlist, write scope for non-read-only tools, and template check for templated email. Traffic: 10,000 calls, 95% benign (9,500, all allowed) and 5% attacker-steered (500, five kinds).
- **Guard result (slide 17).** Blocked: 119 delete_records and 76 export_db (allowlist), 115 rogue-template email (template), 94 email without write scope (step-up). The 96 bulk crm_lookup calls pass, because read-only lookups are allowed. Blocked 404 of 500 = 80.8%, with 0 false blocks. The slide states the attack mix is illustrative, and the simulation (seed 5) was not rerun for this guide.

### ELI5

Give each danger a likelihood score and an impact score and multiply. Controls cut the likelihood part. After the biggest dangers are reduced, the biggest remaining one is now somewhere else, so the list is reordered and the work continues down it. The tool guard stops calls that are not on a short approved list. A call that is on the list but abused, such as asking for the whole customer table, still gets through.

## Worked Examples

**Example 1: Scoring and share.** Sum of the ten scores: 16 + 15 + 12 + 9 + 9 + 8 + 6 + 6 + 6 + 6 = 93. Mean = 9.3. Top two share = 31 / 93 = 0.333.

**Example 2: Residual after one control.** LLM02 starts at 12. The output filter removes 60% of likelihood, so the residual is 12 x 0.4 = 4.8, a drop of 7.2 points.

**Example 3: Total after five controls.** The drops are 12.0 (LLM01), 9.0 (LLM06), 7.2 (LLM02), 5.4 (LLM05), and 7.2 (LLM10), summing to 40.8. 93 - 40.8 = 52.2. 40.8 / 93 = 43.9%.

**Example 4: Which control gave the biggest drop.** LLM01 gave 12.0 points and LLM06 gave 9.0. Both exceed LLM10's 7.2, which had the highest effectiveness (0.8) but a lower starting score. Effect size depends on both e and the starting score.

**Example 5: Guard arithmetic.** Attacks blocked: 119 + 76 + 115 + 94 = 404. Passed: 96. 404 / 500 = 80.8%. Benign calls blocked: 0 of 9,500.

**Example 6: What the 80.8% means.** The guard is evaluated on a mix where 96 of 500 attack calls are bulk lookups that the policy allows by design. If the mix had no bulk lookups, the same four checks would block 404 of 404. The percentage depends on the assumed attack mix, which the slide labels illustrative.

## Practice Questions

**Q1.** Add a control on LLM03 (supply chain, score 8) with e = 0.5 to the five controls of slide 16. Compute the new total and the new reduction from 93.

> **Answer:** The LLM03 residual is 8 x 0.5 = 4.0. The five-control total was 52.2, which includes the unreduced 8. The new total is 52.2 - 8 + 4 = 48.2. The reduction is (93 - 48.2) / 93 = 48.2%.

**Q2.** A reviewer argues LLM10 deserves the first control because its effectiveness is the highest (0.8). Use the slide 16 numbers to respond.

> **Answer:** Effectiveness alone does not set the size of the reduction. LLM10 starts at 9, so e = 0.8 removes 7.2 points. LLM01 starts at 16, and e = 0.75 removes 12.0 points. By total points removed, LLM01 should be first. The deck's e values are illustrative, so the ordering would need real effectiveness estimates.

**Q3.** The guard blocks 404 of 500 attacker-steered calls. Explain which attack kind accounts for the 96 that pass and why, and state what the deck concludes.

> **Answer:** The 96 are bulk crm_lookup calls. The guard allows read-only tools, and a lookup is read-only, so none of the three checks applies. The deck concludes that read-only is not harmless. A bulk lookup can still exfiltrate data. A rate or volume limit would address it, which the guard as written does not include.

**Q4.** A risk register has scores 16, 15, 12, 9, 9, 8, 6, 6, 6, 6. Count how many fall in each band and how many cells of the 5 x 5 matrix belong to each band.

> **Answer:** By risk: high (15 and above) 2, medium (9 to 14) 3 (12, 9, 9), low (8 and below) 5. By cell: 6 high, 5 medium, and 14 low cells, from the products 15, 16, 20, 15, 20, 25 (high), 9, 10, 10, 12, 12 (medium), and the remaining 14 cells.

**Q5.** The deck's guard shows 0 false blocks on 9,500 benign calls. State why this does not show the guard has a false-block rate of zero in production.

> **Answer:** Zero blocks in 9,500 trials supports only an upper bound. By the rule of three, the 95% upper bound on the rate is about 3 / 9,500 = 0.03%. The benign traffic is also simulated from an 80% lookups and 20% emails mix, and real calls may use other tools or templates that the allowlist does not cover.

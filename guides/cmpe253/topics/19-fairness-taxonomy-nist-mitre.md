# Algorithmic Fairness Taxonomy and NIST AI RMF / MITRE ATLAS Governance

## Overview

Algorithm 15 (Reweighting) and Algorithm 16 (Bisection) are mechanisms, but a mechanism is only useful if you know exactly which fairness property it is supposed to produce. The fairness taxonomy gives the vocabulary for that: five distinct, formally defined criteria (disparate impact, demographic parity, equal opportunity, equalized odds, and predictive parity), each capturing a different notion of "fair" by comparing different statistics (positive prediction rates, true positive rates, false positive rates, or precision) across groups. Bisection, as covered earlier, specifically achieves equal opportunity by equalizing true positive rates across groups through per-group threshold adjustment. Reweighting, in contrast, targets demographic parity by rebalancing training weights so that positive prediction rates become more equal across groups. Knowing which mechanism maps to which criterion is what lets you pick the right tool for a given fairness requirement, and avoid assuming that fixing one fairness metric automatically fixes the others.

That last point connects directly to the most important theoretical result in this taxonomy: the impossibility theorem, due to Kleinberg and Chouldechova. It states that three of the criteria, demographic parity, equalized odds, and predictive parity, cannot all be satisfied simultaneously by the same classifier unless either the base rates are identical across groups or the classifier is perfectly accurate. In virtually every real deployment, neither condition holds (base rates differ across groups in the real world, and classifiers are never error-free), so satisfying one of these criteria will generally come at the cost of violating another. This is not a limitation of any particular algorithm, it is a mathematical fact about what is achievable given unequal base rates and imperfect prediction, and it reframes the entire fairness discussion away from "which algorithm is unbiased" toward "which specific fairness tradeoff are we choosing to accept, and why."

The disparate impact criterion deserves special attention because it is the one with direct legal teeth: it compares the ratio of positive prediction rates between two groups, and under the EEOC's Four-Fifths Rule (a federal hiring and credit guideline in the United States), a ratio below 0.80 is treated as evidence of adverse impact against the lower-scoring group. This is a bright-line numeric threshold, distinct from the more abstract equality-based criteria (demographic parity, equal opportunity, equalized odds, predictive parity), which ask whether two rates are equal rather than whether their ratio clears a specific legal bar.

Moving from individual-model fairness metrics to organizational governance, the NIST AI RMF 1.0 provides a four-function lifecycle for managing AI risk at the organizational level (summarized by the mnemonic GMMM: Govern, Map, Measure, Manage), covering everything from top-level policy and accountability structures down to concrete red-teaming and incident response. MITRE ATLAS is the complementary, adversary-focused framework: it catalogs specific tactics and techniques an attacker uses against machine learning systems, directly analogous to how MITRE ATT&CK catalogs tactics against conventional IT systems. Together, NIST AI RMF answers "how does an organization manage AI risk end to end," while MITRE ATLAS answers "what does an attack against an AI system actually look like, tactic by tactic." Both appear in this course under the "AI Threat Intelligence and Governance" umbrella because a complete threat-intelligence posture requires both the organizational risk-management lens (NIST) and the adversary-behavior lens (ATLAS).

## Key Concepts

### Five Fairness Definitions

| Criterion | Formula | Practical meaning |
|-----------|---------|-----------------|
| Disparate Impact (80% rule) | P(Y_hat=1 &#124; A=0) / P(Y_hat=1 &#124; A=1) >= 0.80 | Positive prediction ratio between groups; EEOC federal standard |
| Demographic Parity | P(Y_hat=1 &#124; A=0) = P(Y_hat=1 &#124; A=1) | Equal positive prediction rates; ignores base rates |
| Equal Opportunity | TPR_0 = TPR_1 | Equal true positive rates across groups (Hardt et al. 2016) |
| Equalized Odds | TPR_0 = TPR_1 AND FPR_0 = FPR_1 | Equal TP AND FP rates; stricter than Equal Opportunity |
| Predictive Parity | PPV_0 = PPV_1 | Equal precision: given a positive prediction, equal chance of being a true positive |

- **Bisection (Alg 16) achieves Equal Opportunity** by finding per-group thresholds that equalize TPR. It does NOT guarantee Equalized Odds or Predictive Parity.
- **Reweighting (Alg 15) targets Demographic Parity** by making positive rates equal across groups through training weight adjustments.

### Impossibility Theorem (Kleinberg / Chouldechova)

Demographic Parity, Equalized Odds, and Predictive Parity cannot all be satisfied simultaneously unless:
1. Base rates are equal across groups: P(Y=1 | A=0) = P(Y=1 | A=1), OR
2. The classifier is perfectly accurate (zero error rate).

In any real-world scenario with unequal base rates and imperfect classifiers, satisfying one fairness criterion necessarily violates another.

**Exam implication:** If asked whether all three criteria can be satisfied simultaneously given unequal base rates, the answer is no. Name the theorem and state when it does not apply.

### Disparate Impact Formula

$$
\text{DI Ratio} = \frac{P(\hat{Y} = 1 \mid \text{Group A})}{P(\hat{Y} = 1 \mid \text{Group B})}
$$

If $\text{DI Ratio} < 0.80$, the system violates the EEOC Four-Fifths Rule (federal hiring and credit guidelines).

### NIST AI RMF 1.0 Core Functions

| Function | What it covers |
|----------|---------------|
| GOVERN | Organizational policies, risk tolerance, accountability structures, culture for responsible AI |
| MAP | Context scoping, threat modeling, identifying AI lifecycle dependencies and stakeholder impacts |
| MEASURE | Quantitative benchmarking, adversarial red-teaming, robustness metrics, bias evaluations |
| MANAGE | Risk treatment controls, incident response playbooks, fail-safe degradation, monitoring |

Memory device: GMMM, Govern (policy), Map (context), Measure (test), Manage (respond).

### MITRE ATLAS Tactics (Adversarial ML)

| Tactic | Example technique |
|--------|-----------------|
| Reconnaissance | Gathering model architecture info from public APIs |
| Initial Access | Obtaining model API access or training weights |
| ML Model Access (AML.T0024) | Black-box API queries for model extraction |
| Evasion (AML.T0015) | Adversarial perturbations (FGSM, PGD) |
| Exfiltration | Extracting training data via membership inference |

**Exam angle:** Match a threat scenario to the NIST function that handles it (MAP for threat modeling, MEASURE for red-teaming, MANAGE for incident response). Match an adversarial ML technique to its ATLAS tactic (FGSM = Evasion; model extraction = ML Model Access).

## Worked Examples

No full worked narrative example combining all five fairness criteria exists in the source material; this topic is primarily conceptual and taxonomic (defining criteria, stating the impossibility theorem, and mapping governance functions) rather than built around a single extended numeric scenario like the other algorithms. The one piece of worked arithmetic present in the source is the Disparate Impact calculation structure itself:

$$
\text{DI Ratio} = \frac{P(\hat{Y} = 1 \mid \text{Group A})}{P(\hat{Y} = 1 \mid \text{Group B})}
$$

with the decision rule that if this ratio falls below 0.80, the system violates the EEOC Four-Fifths Rule. The source does not supply specific P(Y_hat=1) values to plug into this formula as a complete worked numeric example; it states the formula and the legal threshold it is compared against.

## Practice Questions

**Q1.** Group A has a positive-prediction rate of P(Y_hat=1 | A) = 0.56, and Group B has P(Y_hat=1 | B) = 0.80. Compute the Disparate Impact ratio (Group A over Group B) and state whether the EEOC Four-Fifths Rule is violated.

> **Answer:** DI Ratio = P(Y_hat=1 | A) / P(Y_hat=1 | B) = 0.56 / 0.80 = 0.70. Since 0.70 < 0.80, the system violates the EEOC Four-Fifths Rule; Group A's positive-prediction rate is less than 80% of Group B's, which is treated as evidence of adverse impact against Group A.

**Q2.** A company's hiring model achieves equal true positive rates across two demographic groups (TPR_0 = TPR_1 = 0.78) but has false positive rates of FPR_0 = 0.12 and FPR_1 = 0.25. Which specific fairness criterion is satisfied, and which stricter criterion is violated?

> **Answer:** Equal Opportunity is satisfied, because TPR_0 = TPR_1 (both equal 0.78). However, Equalized Odds is violated, because Equalized Odds requires both equal TPR AND equal FPR, and here FPR_0 (0.12) does not equal FPR_1 (0.25). This illustrates that Equalized Odds is strictly stronger than Equal Opportunity: satisfying the TPR condition alone is not sufficient to satisfy the FPR condition as well.

**Q3.** A model has unequal base rates across two groups (the true positive label rate genuinely differs between Group A and Group B) and is not a perfect classifier. A stakeholder asks whether the model can be adjusted to simultaneously satisfy demographic parity, equalized odds, and predictive parity. What is the correct answer, and what theorem supports it?

> **Answer:** No, it is not possible to satisfy all three criteria (demographic parity, equalized odds, and predictive parity) simultaneously under these conditions. This follows from the impossibility theorem (Kleinberg / Chouldechova), which states these three criteria can only all be satisfied at once if base rates are equal across groups or the classifier is perfectly accurate. Since the stakeholder has specified unequal base rates and an imperfect classifier, neither exception condition holds, so at least one of the three criteria must be violated no matter how the model is adjusted.

**Q4.** An organization discovers that an attacker queried their deployed model's public API thousands of times to reconstruct a functionally equivalent copy of the model. Which MITRE ATLAS tactic does this match, and which NIST AI RMF function would be responsible for detecting this kind of activity through red-teaming?

> **Answer:** This matches the ML Model Access tactic (AML.T0024), which covers black-box API queries used for model extraction. Detecting this kind of activity through adversarial red-teaming and robustness testing falls under the NIST AI RMF's MEASURE function, which covers quantitative benchmarking, red-teaming, and bias/robustness evaluation.

**Q5.** A company is drafting its initial organizational risk-tolerance policy and accountability structure for its AI systems, before any specific model has been deployed or tested. Which NIST AI RMF function does this activity belong to, and why would it be incorrect to classify it under MEASURE instead?

> **Answer:** This belongs to the GOVERN function, which covers organizational policies, risk tolerance, and accountability structures for responsible AI. It would be incorrect to classify it under MEASURE because MEASURE is specifically about quantitative benchmarking, red-teaming, robustness metrics, and bias evaluation of an actual system, which requires something concrete (a model or system) to test. Drafting policy and accountability structure happens earlier and does not depend on having a system to measure; it is the governance and policy layer that MEASURE's testing activities are later accountable to.

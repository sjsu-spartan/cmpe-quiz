# Adversarial Training

## Overview

Adversarial training sits on the defense side of the AI threat intelligence taxonomy, alongside membership inference, in contrast to attack-taxonomy techniques like label-flip poisoning. Where poisoning corrupts a model during training by an outside attacker, adversarial training is something a defender does deliberately: it augments the training data with adversarial examples generated at a specific attack budget epsilon, then minimizes loss directly on that perturbed batch rather than on clean data alone. The goal is to reshape the model's decision boundary so that small, crafted perturbations around a training point no longer flip its prediction.

The core intuition is that robustness is not a free, general property a model either has or lacks; it is tied to the specific perturbation budget it was trained against. A model trained to resist epsilon=0.05 perturbations has only been shown examples within that budget, so there is no guarantee it resists an attacker using a larger budget such as epsilon=0.10. This is why validation after training checks accuracy on three separate conditions: clean data, FGSM-attacked data, and PGD-attacked data, all at the same epsilon used in training. Checking only clean accuracy, or only a weak attack, would hide the gap between apparent and actual robustness.

Adversarial training is also notably expensive. Because each training batch requires one backward pass to generate the adversarial perturbation (via FGSM or PGD) and a second backward pass to update the model's weights against that perturbed batch, PGD-based adversarial training runs 6 to 10 times slower than standard training. This cost is the price of buying robustness at a given epsilon, and it does not buy robustness at other epsilons for free.

## Key Concepts

- **What it does:** Augments training data with adversarial examples generated at a specific attack budget epsilon. Robustness gained is epsilon-specific and does not transfer to other budgets.
- **Procedure:**
  1. Generate adversarial examples for each training batch using FGSM or PGD at budget epsilon.
  2. Minimize loss on the adversarial batch (not clean data).
  3. Validate: test accuracy on clean data, FGSM-attacked data, and PGD-attacked data (same epsilon).
- **Key insight:** If you train at epsilon=0.05, you are robust to epsilon=0.05 attacks. An attacker using epsilon=0.10 will still breach you.
- **Cost multiplier:** PGD-adversarial training takes 6 to 10x longer than standard training, because each batch requires backprop for the attack generation plus backprop for the defense update.

## Worked Examples

From the source material's example report:

- Baseline (no defense) accuracy on clean data: 98%, but PGD accuracy: 35.4%.
- After adversarial training: clean accuracy drops slightly to 97%, while PGD accuracy rises to 80.9%.
- Recovery in PGD accuracy = 80.9 - 35.4 = 45.5 percentage points.

This illustrates the trade-off directly: a small clean-accuracy cost (98% to 97%, a 1-point drop) buys a large robustness gain (35.4% to 80.9%, a 45.5-point recovery) against the specific attack (PGD) and epsilon the model was trained against.

## Practice Questions

**Q1.** Standard training for a model takes 40 GPU-hours. If PGD-based adversarial training is reported at the low end (6x) and high end (10x) of its typical cost multiplier range, what is the range of total GPU-hours for adversarial training?

> **Answer:**
> Low end: 40 x 6 = 240 GPU-hours.
> High end: 40 x 10 = 400 GPU-hours.
> The adversarial training run would take between 240 and 400 GPU-hours, depending on where in the typical 6-10x range this particular setup falls.

**Q2.** A model is adversarially trained at epsilon=0.07. At deployment, an attacker crafts a PGD attack using epsilon=0.15. Would you expect this model to remain robust against that attack? Explain why, using the epsilon-specificity concept.

> **Answer:**
> No. The model's robustness was learned only against perturbations up to epsilon=0.07 during training; it was never exposed to perturbations as large as epsilon=0.15. Since adversarial robustness does not transfer upward to larger budgets than the one trained against, an attacker using epsilon=0.15 (more than double the training budget) is likely to breach the model. This is the same epsilon-specificity trap illustrated by the epsilon=0.05 trained / epsilon=0.10 attacked example: you are only protected at the budget you trained for.

**Q3.** A defender reports the following accuracy numbers for a new model, all measured at the same epsilon: baseline (no defense) clean accuracy 96%, baseline PGD accuracy 18%; after adversarial training, clean accuracy 93%, PGD accuracy 71%. Compute (a) the clean-accuracy cost of adversarial training and (b) the PGD-accuracy recovery.

> **Answer:**
> (a) Clean-accuracy cost = 96 - 93 = 3 percentage points.
> (b) PGD-accuracy recovery = 71 - 18 = 53 percentage points.
> The model pays a 3-point clean-accuracy cost in exchange for a 53-point recovery in PGD-robust accuracy, consistent with the typical pattern of a small clean-accuracy drop buying a much larger robustness gain.

**Q4.** Why does the validation procedure for adversarial training check accuracy on clean data, FGSM-attacked data, AND PGD-attacked data, rather than just checking PGD accuracy alone?

> **Answer:**
> Checking only PGD accuracy would miss two other important pieces of information. Clean accuracy reveals how much the adversarial training degraded normal-case performance (the robustness-accuracy trade-off). FGSM accuracy, being a weaker single-step attack, can look deceptively high even when PGD-robust accuracy is much lower, so comparing both attack accuracies together exposes whether the apparent robustness is real or just an artifact of testing against a weak attack. Validating on all three conditions, at the same epsilon used in training, gives a complete and honest picture of what was gained and what was given up.

**Q5.** A training pipeline log shows that a standard (clean) training batch takes 0.3 seconds to process, while the same batch under PGD-based adversarial training takes 2.4 seconds. What is the implied cost multiplier, and does it fall within the typical reported range for PGD-adversarial training?

> **Answer:**
> Cost multiplier = 2.4 / 0.3 = 8x.
> Yes, 8x falls within the typical 6-10x range reported for PGD-adversarial training, consistent with the extra backward pass needed to generate the adversarial perturbation on top of the standard training backward pass.

# Case Studies: Zillow Offers and Amazon's Recruiting Tool

## Overview

The last two slides of the companion map the earlier methods onto two published failures (slides 28 and 29). Zillow Offers is a drift and risk-register case: a pricing model bought homes at prices that later estimates did not support. Amazon's recruiting tool is a fairness and documentation case: a ranking model learned from historical hiring data penalized résumés associated with women. The deck uses each case to show which control would have caught the failure earlier.

This section is a reading exercise, not a computation. Every number and quotation below comes from the deck, which cites a Form 8-K filing (Zillow, November 2, 2021) and a Reuters report (Dastin, October 10, 2018) in its references. The facts were not checked against those sources for this guide. Verify them against the originals before citing them in a report.

## Key Concepts

- **Risk register entry:** the deck argues that price-forecast error should have been rated HIGH impact, with an explicit exposure limit (slide 28). The method is the scored register from Algorithm 30, with P(HIGH) reported next to the point score.
- **Drift on residuals:** monitor the forecast error (actual minus predicted), not only the inputs. Algorithms 31 and 34 apply to the residual series.
- **Gate:** the deck proposes pausing automatic purchasing when the residual CUSUM alarms (slide 28). A gate is a control with a stated trigger and an owner.
- **Accountability:** a named owner for model-driven capital at risk (slide 28).
- **Disparate impact screen:** the deck proposes a DI and Fisher test on star ratings by gender before any pilot (slide 29). This is Algorithm 32.
- **Documentation requirements:** the out-of-scope and evaluation-slice fields would force the gender slice to be reported (slide 29). This is the documentation-debt logic of Algorithm 37.
- **Proxy search:** removing one word does not remove a bias. The deck recommends testing for any feature that predicts gender (slide 29).
- **Retirement as an outcome:** the deck lists retiring a model as a legitimate audit result (slide 29).

### ELI5

Zillow's model kept buying houses while its forecasts were drifting, and nothing stopped the buying when the errors grew. Amazon's tool learned from a history of hiring decisions and reproduced it. In both cases the controls are a trigger, an owner, and a decision to stop.

## Worked Examples

**Zillow Offers (slide 28).** Facts printed in the deck:

- Q3 2021 inventory write-down of $304 million.
- Further Q4 losses expected of $240 million to $265 million.
- About 25% of the workforce cut.
- The CEO's statement, as quoted on the slide, that the unpredictability in forecasting home prices far exceeds what the company had anticipated.
- The business was wound down, per the Form 8-K cited in the deck.

Mapping to the methods in this companion:

1. Risk register: a forecast error that drives capital at risk should be HIGH impact with an explicit limit (Algorithm 30 with P(HIGH) reported).
2. Drift: the residual series should be monitored with PSI and CUSUM (Algorithms 31 and 34). Input monitoring alone would not isolate the forecast error.
3. Gate: an alarm on the residual CUSUM pauses purchases until a person reviews the model.
4. Accountability: a named owner for capital at risk.

The audit lens the deck gives is that the model bought homes at prices above later resale estimates, and the error compounded while the market regime shifted.

**Amazon's recruiting engine (slide 29).** The deck's timeline:

1. In 2014 a team built a tool that rated candidates on a one to five star scale.
2. The training data were about ten years of résumés, mostly from men.
3. In 2015 the ratings for technical roles were found not to be gender-neutral. Terms such as "women's" were penalized, and two all-women's colleges were downgraded.
4. The terms were neutralized, but there was no guarantee that other proxies were absent.
5. The team was disbanded in 2017. Recruiters had not relied on the rankings alone.

Mapping to the methods in this companion:

- A DI and Fisher test on star ratings by gender, before any pilot (Algorithm 32). With the four-fifths threshold, a ratio below 0.8 triggers review, and the test shows whether the gap is significant.
- Documentation fields such as out-of-scope and evaluation slices, which force the gender slice to be reported (Algorithm 37).
- A proxy search for any feature that predicts gender, since removing one word is not enough.
- Retirement as a legitimate audit outcome.

## Practice Questions

**Q1.** Zillow's write-down is reported in the deck as $304 million for one quarter. Explain why a risk register entry rated only on the point score could miss this exposure, using the Algorithm 30 framing.

> **Answer:** A point score such as likelihood times impact records one expected rating and hides the tail. A forecast error that compounds while the market shifts has a heavy upper tail in capital at risk. Reporting P(HIGH) next to the point score, with the ranges for likelihood and impact, shows the probability that the exposure lands in the HIGH band, and it prompts an explicit limit on capital at risk.

**Q2.** The deck proposes monitoring forecast residuals rather than only inputs for Zillow's model. Explain what an input-only monitor would miss in a market regime shift.

> **Answer:** An input monitor compares the distribution of features with the training data. A regime shift can change the relationship between features and prices while the feature distribution looks ordinary, so PSI on inputs can stay low. The residual series, actual minus predicted price, changes when that relationship breaks, and a CUSUM on residuals reacts to it. This is why the deck pairs input drift with error drift in the panel of Algorithm 35.

**Q3.** The deck says removing the word "women's" from the Amazon tool's features was not enough. Explain why, and state the test the deck recommends in its place.

> **Answer:** Other features can carry the same information about gender, such as activities, schools, or wording correlated with gender, so the model can recover the penalty through a proxy. The deck recommends a proxy search: test for any feature that predicts gender, and then assess the ranking's dependence on those features. Removing the word is one step, not a verification.

**Q4.** Explain how a documentation field for "eval slices" would change the Amazon case, and why the deck treats this as a control rather than a reporting formality.

> **Answer:** An eval slice field forces the developer to name the subgroups on which the model was evaluated. If the gender slice must be reported with its selection rates and a DI result, the disparity appears before deployment, not after a reporter finds it. The field makes the omission visible, which is the control, rather than leaving the question to a later audit.

**Q5.** Using the four controls from Zillow (register, drift, gate, owner), write a short list of what you would have to verify before the Zillow model was allowed to buy homes without human review, and state which Algorithm supports each item.

> **Answer:** (1) The register lists forecast error as HIGH impact with a stated exposure limit, supported by Algorithm 30 with P(HIGH) reported. (2) Residual PSI and CUSUM are running, with thresholds fixed in advance, supported by Algorithms 31 and 34. (3) The gate pauses automatic purchases on a residual CUSUM alarm, with a documented restart step. (4) A named owner is accountable for capital at risk. The facts of the case are taken from the deck and should be verified against the cited filing before being quoted.

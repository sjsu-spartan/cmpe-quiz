# AI/ML/DL/GenAI/LLM Taxonomy

> **Final exam weight:** this topic is not named in the instructor's final-exam outline, so it carries no stated weight. It is kept for cumulative review.

<!-- tags: module=unmapped | phase=pre | topic="Cumulative Review" | weight=0% -->

## Overview

Artificial Intelligence (AI), Machine Learning (ML), Deep Learning (DL), Generative AI (GenAI), and Large Language Models (LLMs) form a nested hierarchy of capabilities and modeling approaches. This classification establishes the foundational boundary between classical rule-based systems, feature-engineered machine learning, and multi-layer representation learning. Understanding where each paradigm sits, how data flows through the ML lifecycle, and why generalization is the central objective provides the conceptual framework for every neural architecture studied in deep learning.

## Key Concepts

### The Nested Hierarchy

The fields nest from broadest to narrowest:

$$
\text{AI} \supset \text{ML} \supset \text{DL} \supset \text{LLM}
$$

- **Artificial Intelligence (AI):** Any technique that enables computers to mimic human intelligence or perform tasks requiring human-like reasoning, including rule-based expert systems, search algorithms, and learning systems.
- **Machine Learning (ML):** A subset of AI where computers learn patterns directly from data without being explicitly programmed for every rule.
- **Deep Learning (DL):** A sub-class of ML with a higher level of complexity that uses multi-layer artificial neural networks to perform automatic feature extraction across hierarchical layers.
- **Large Language Models (LLMs):** A subset of DL models trained on massive text corpora to model and generate natural language. Depending on their parameter size and training setup, LLMs can also be classified as **Generative AI** models.

### Traditional Programming vs. Machine Learning

Credited to Pedro Domingos, the structural inversion between classical software engineering and machine learning is defined by their inputs and outputs:

$$
\begin{aligned}
\text{Traditional Programming:} &\quad \text{Data} + \text{Program (Rules)} \longrightarrow \text{Output} \\
\text{Machine Learning:} &\quad \text{Data} + \text{Output (Labels)} \longrightarrow \text{Program (Model)}
\end{aligned}
$$

### Key Essence of Machine Learning

Machine learning is appropriate and necessary when three conditions hold simultaneously:

1. **An underlying pattern exists:** If outcomes are purely random noise with no structure, there is nothing to learn.
2. **No easy programmable definition exists:** We cannot write down closed-form mathematical equations or explicit `if/else` rules to solve the task (for example, recognizing a pedestrian in rain).
3. **Data about the pattern is available:** We have empirical observations from which an algorithm can infer the underlying relationship.

### Generalization and Herbert Simon's Definition of Learning

- **H. Simon (1983) Definition of Learning:** *"Learning denotes changes in the system that are adaptive in the sense that they enable the system to do the same task or tasks drawn from the same population more efficiently and more effectively the next time."* In short, learning is the ability to perform a task in a situation that has never been encountered before.
- **Generalization:** The most important property of machine learning. It is the ability of a model to apply patterns learned from finite training data to new, unseen real-world data rather than memorizing the training set.
- **Failure Mode (Overfitting):** When a model memorizes training examples and noise instead of extracting the true underlying pattern, training error is low but unseen test error is high.

### Autonomous Driving Corner Cases and Imitation Learning

- **Corner Cases:** Rare, dangerous, or unexpected driving scenarios (such as unusual road debris or erratic jaywalking) that cannot be exhaustively enumerated in hand-coded rules. ML addresses corner cases by learning from massive datasets, generalizing beyond explicit programming, and adapting to unseen situations.
- **Imitation Learning (IL):** A technique where an agent learns a skill by observing and mimicking expert demonstrations. It learns a direct state-to-action mapping $\pi(a \mid s)$ without requiring a manually defined reward function, distinguishing it from standard Reinforcement Learning (RL).

### Shallow Learning vs. Deep Learning ("Black Box")

| Dimension | Shallow Learning (Conventional ML) | Deep Learning |
| :--- | :--- | :--- |
| **Feature Engineering** | Manual: human domain experts and data scientist teams analyze raw data and craft features by hand. | Automatic: hierarchical feature extraction happens internally across layers of the network. |
| **Interpretability** | Often higher because features are human-designed and explicit. | Described as a "black box" because intermediate representations are learned internally inside the algorithm. |
| **Motivations** | Works well on small, structured tabular datasets. | Unprecedented performance, data abundance, automation and efficiency (healthcare, finance, manufacturing), and innovation. |

### The Machine Learning Lifecycle

The end-to-end production pipeline divides responsibilities across three sequential stages:

1. **Model Development (Data Scientist):** Data collection, data cleaning, exploratory analysis, feature engineering, and initial model design.
2. **Training (Data Engineer / ML Engineer):** Large-scale model training, hyperparameter tuning, and validation pipelines.
3. **Inference (Data Engineer / Prediction Service):** Deploying the trained model into production to serve predictions to end users on live data.

### ELI5

Imagine teaching a child to recognize dogs:

- **Traditional Programming** is like writing a strict checklist: "If it has four legs, fur, a snout between 3 and 10 inches, and barks, output DOG." The moment a three-legged dog or a silent husky appears, the checklist breaks.
- **Shallow Machine Learning** is like measuring every animal's ear length, weight, and tail ratio yourself on a clipboard, then letting a calculator find the best dividing line on a graph.
- **Deep Learning** is like showing the child ten thousand photos of dogs and cats. The child figures out on their own what visual shapes matter (edges, ears, snouts, whole breeds) without you ever measuring an ear. Because the child builds those internal mental rules automatically inside their head, we call it a "black box."

## Worked Examples

### Trace 1: Diagnosing When to Use ML vs. Traditional Programming vs. DL

Suppose you are given three engineering tasks. We trace the "Key Essence of ML" criteria and feature-extraction requirements to select the right paradigm:

1. **Task A: Computing payroll taxes from gross income.**
   - *Does a pattern exist?* Yes.
   - *Is there an easy programmable definition?* Yes, tax brackets are exact legal formulas.
   - *Decision:* **Traditional Programming** ($\text{Data} + \text{Program} \to \text{Output} $). Machine learning is unnecessary.

2. **Task B: Predicting loan default from 8 clean tabular columns (income, debt ratio, credit score).**
   - *Does a pattern exist?* Yes.
   - *Programmable definition?* No exact rule exists, and historical data is available.
   - *Feature extraction needed?* Features are already clean, human-engineered quantities.
   - *Decision:* **Shallow ML** (e.g., logistic regression or decision trees).

3. **Task C: Autonomous vehicle steering from raw $1920 \times 1080$ RGB camera pixels in rainy weather.**
   - *Pattern exists and data available?* Yes (expert human driving logs).
   - *Programmable definition?* Impossible to write pixel-level `if/else` rules for every corner case.
   - *Feature extraction needed?* Raw pixels require hierarchical abstraction (edges $\to$ lane lines/pedestrians $\to$ steering angle). Furthermore, designing a manual reward function for every traffic nuance is difficult, so **Deep Imitation Learning** learns the state-to-action mapping directly from expert demonstrations.

## Practice Questions

**Q1.** Explain the difference between Traditional Programming and Machine Learning using Pedro Domingos's input/output formulation.

> **Answer:** In Traditional Programming, a human provides the **Data** and the explicit **Program** (rules), and the computer produces the **Output**. In Machine Learning, we provide the **Data** and the desired **Output** (labels/examples), and the computer learns and produces the **Program** (the trained model) that maps inputs to outputs.

**Q2.** What are the three conditions that form the "Key Essence of Machine Learning," and why is each required?

> **Answer:** First, an underlying **pattern must exist** (if data is pure random noise, nothing can be learned). Second, **no easy programmable definition exists** (if we could write explicit mathematical rules, we would just use traditional programming). Third, **data about the pattern must be available** so the learning algorithm has empirical examples from which to infer the rule.

**Q3.** How does Imitation Learning (IL) differ from Reinforcement Learning (RL) in the context of autonomous driving?

> **Answer:** Imitation Learning trains an agent by observing and mimicking an expert's demonstrations to learn a direct state-to-action mapping. Unlike standard Reinforcement Learning, Imitation Learning does **not** require a manually defined reward function, which is often difficult to specify safely for complex driving scenarios.

**Q4.** Why is Deep Learning referred to as a "black box" in contrast to conventional (shallow) Machine Learning?

> **Answer:** In conventional or shallow machine learning, human data scientists manually analyze raw data and engineer explicit, interpretable features before feeding them into the model. In Deep Learning, raw data is fed directly into the network, and multi-layer feature extraction happens automatically inside the algorithm, making the intermediate decision logic opaque to humans.

**Q5.** Why is generalization considered the single most important part of machine learning, and how does it relate to H. Simon's (1983) definition of learning?

> **Answer:** Memorizing training data is trivial (a lookup table can achieve zero training error), but a model is only useful if it performs accurately on new, unseen real-world data. This aligns directly with H. Simon's definition of learning as adaptive changes that enable a system to perform tasks from the same population more efficiently and effectively in situations never before encountered.

---

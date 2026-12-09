# Pre-Training Data Engineering: Pipeline, Mixtures, and Decontamination

> **Final exam weight:** Module 3, Encoder-Decoder vs. Decoder-Only LLMs, Evaluation, Scaling Laws and Decoding: **15% of the exam** (post-midterm), the instructor's figure. Topic: Scaling laws and data engineering, about **3.8% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M3 | phase=post | topic="Scaling laws and data engineering" | weight=15.0% -->

## Overview

Architecture decides how cheaply a model can run, but data decides what it knows. Lecture 20 covers how pre-training corpora are built: where the tokens come from, the pipeline that filters them, how domains are mixed, and why leaked benchmark questions must be removed. It also covers why next-word prediction can lead to reasoning (compression), and the difference between memorizing and generalizing. This topic follows Part 71 and completes the scaling-law and data bullet of the outline.

## Key Concepts

- **Scale of growth** (deck). Pre-training corpora grew about 100 times in five years. A modern corpus is mostly filtered web crawl, plus code, books, academic papers, and mathematical data.
- **The data wall.** Training Llama 3 8B took 15 trillion tokens, and there are not 15 trillion unique, high-quality tokens of human text on the public internet.
- **Strategic up-sampling.** To reach the token count without low-quality spam, developers repeat their best data. A general web scrape may be seen once, while gold-standard data such as Wikipedia, verified code, or synthetic logic puzzles is seen for 3 to 4 epochs.
- **The pipeline** (deck): crawl, extract text, language identification, deduplication (MinHash), quality filter, decontaminate, mixture.
  - **Extraction:** crawl the web, pull text out of HTML, identify language.
  - **Deduplication (MinHash):** detect and remove near-duplicate content. It reduces memorization risk and avoids spending compute on redundant text.
  - **Quality filtering:** heuristics and quality classifiers, because quality matters more than quantity. FineWeb-Edu trained a classifier on LLM-annotated data to keep text with high educational value.
- **Mixtures.** Domains are blended on purpose, and high-value reasoning data is often up-weighted late in the mix.
  - Filtered web crawls (mainly Common Crawl): general knowledge and diverse language. The bulk of the data.
  - Code and math (GitHub, competitive programming sites, Stack Overflow): strict step-by-step logic and formatting. Heavily up-weighted.
  - Academic papers (arXiv, PubMed, university repositories): technical, domain-specific knowledge.
  - Books: long-form context, narrative consistency, and complex grammar over thousands of words.
- **Annealing (mid-training).** Late in training, many labs concentrate long documents and only the highest-quality data to refine the model.
- **Decontamination.** Benchmark questions often leak into web crawls. If they are not removed, public test scores are inflated and represent an upper bound, not true reasoning ability.
- **Compression is intelligence** (deck, Hutter Prize principle). To compress data perfectly you must find the patterns that generated it. For the sequence $1, 2, 4, 8, 16, \ldots$, predicting $32$ means inferring the rule (doubling).
  - **Memorization:** high storage cost, roughly one parameter per token.
  - **Generalization:** low storage cost, one rule for millions of tokens. The model finds the shortest program (set of weights) that reproduces the data.
- **Memorization versus generalization** (deck). We want a model to memorize facts (the capital of France) and generalize rules (grammar, coding logic).
  - **Grokking:** sometimes a model first memorizes the training data (overfits) and then, after a great deal more training, switches to generalizing, when validation loss drops.
  - **Regularization by scale:** with trillions of tokens the model cannot memorize everything, so it is forced to learn rules to compress the data.

### ELI5

Teaching a student from a giant pile of books. First you throw out the duplicates and the junk, because reading the same page 50 times wastes time. Then you decide how much of each subject to read, and you re-read the very best books several times. Before the exam you make sure the practice questions were not hidden in the study pile, or the grade means nothing. And the student who learns the rule behind a pattern needs far less memory than one who memorizes every example.

## Worked Examples

**Up-sampling arithmetic.** Suppose a corpus has $600\text{B}$ tokens of general web text seen once and $100\text{B}$ tokens of gold-standard data seen $4$ times. The model sees $600 + 100\times 4 = 1{,}000\text{B}$ tokens from only $700\text{B}$ unique tokens. The numbers are an illustration of the deck's 3 to 4 epoch idea, not figures from it.

**Reading the data wall.** Llama 3 8B needed $15\text{T}$ tokens. If a hypothetical clean human-text pool were $5\text{T}$ unique tokens, reaching $15\text{T}$ would need an average of $3$ passes over it. This is only an illustration, since the deck gives no figure for the size of the clean pool.

**Compression example.** The sequence $1, 2, 4, 8, 16$ can be stored as five numbers (memorization) or as one rule, $x_{n+1} = 2x_n$ (generalization). Predicting $32$ requires the rule.

**MinHash, background (not on the slide).** MinHash is a standard way to estimate the Jaccard similarity of two documents' shingle sets without comparing them in full. Two sets with $4$ shared items out of $6$ in their union have Jaccard similarity $4/6 \approx 0.67$.

## Practice Questions

**Q1.** List the stages of the data pipeline in order and say what deduplication achieves.

> **Answer:** Crawl, extract text, language identification, deduplication (MinHash), quality filter, decontaminate, mixture. Deduplication removes near-duplicate text, which lowers memorization risk and avoids wasting compute on redundant data.

**Q2.** What is decontamination and why does it matter?

> **Answer:** It removes benchmark questions that leaked into the web crawl. Without it, public test scores are inflated and show an upper bound on ability instead of real reasoning.

**Q3.** Explain "compression is intelligence" and what it implies about memorization versus generalization.

> **Answer:** To compress data perfectly a model must find the patterns that generated it, such as the doubling rule in $1, 2, 4, 8, 16$. Memorizing costs about one parameter per token, while a learned rule covers millions of tokens at low cost, so generalization is the cheaper way to reproduce the data.

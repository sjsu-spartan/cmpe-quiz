# Greedy Decoding and Beam Search

> **Final exam weight:** Module 3, Encoder-Decoder vs. Decoder-Only LLMs, Evaluation, Scaling Laws and Decoding: **15% of the exam** (post-midterm), the instructor's figure. Topic: Decoding strategies, about **3.8% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

<!-- tags: module=M3 | phase=post | topic="Decoding strategies" | weight=15.0% -->

## Overview

A trained language model gives a probability for every possible next token. Decoding is the rule that turns those probabilities into text. Lecture 20 starts with the two deterministic rules: greedy decoding, which picks the single most likely token at each step, and beam search, which keeps the best $k$ partial sequences. Both are shown on the Hugging Face GPT-2 example. This topic follows Part 72 and comes before the sampling methods in Part 74.

## Key Concepts

- **Autoregressive generation.** The probability of a word sequence factors into a product of conditional next-word distributions given the earlier words, starting from an initial context $w_0$.
- **Training versus decoding.** The model is trained one token at a time by maximum likelihood, with teacher forcing (every step is given the ground-truth previous token). At inference a decoding algorithm must choose a token from the predicted distribution, and the deck names two deterministic choices: greedy and beam search.
- **Greedy decoding.** At each step choose the highest-probability next token:

$$
\hat y_t = \arg\max_{y} P(y \mid y_{<t}, X)
$$

  - It is the simplest method. Its flaw in open-ended text is that it degenerates into repetition. The deck's GPT-2 output on "I enjoy walking with my cute dog" repeats "I'm not sure if I'll ever be able to walk with my dog".
  - **Why it loops** (deck, four steps): (1) greedy keeps picking generic, high-probability words such as "the", "and", "I", so text becomes bland and simple. (2) A slightly repetitive structure appears ("I saw the man and I saw..."). (3) Once a pattern is in the context, the network recognizes it, and the most probable way to complete a repeating pattern is more repetition. (4) The highest-probability next word is then locked into continuing the pattern, a local optimum of the probability landscape that the model cannot leave.
- **Beam search.** Exhaustive search over all sequences is far too expensive, so beam search keeps the $k$ most probable partial hypotheses at every step, where $k$ is the beam size.
  - Scores are log-probabilities, so all scores are negative and higher is better. A hypothesis score is the sum of the log-probabilities of its tokens.
  - It is not guaranteed to find the optimal sequence, but it is much more efficient than exhaustive search.
  - **Stopping.** A hypothesis that produces the end token is complete and is set aside while the search continues. Search usually stops at a cutoff step $T$ or once at least $n$ hypotheses are complete. Each completed hypothesis is scored with length normalization.
  - **Hugging Face call:** `model.generate(..., num_beams=5, early_stopping=True)`. The deck notes the result is more fluent but still repeats the same word sequences.
- **Repetition is a property of the objective.** Holtzman et al. (ICLR 2020): scale does not fix it, since even a 175-billion-parameter model repeats when decoding for the most likely string. The most likely string also does not match the uncertainty of human-written text. A simple remedy is to ban repeated $n$-grams: `no_repeat_ngram_size=2` sets the probability of any next word that would complete an already-seen $n$-gram to 0 (Paulus et al. 2017, Klein et al. 2017).
- **Where beam search is used.** Tasks that need accuracy and coherence: machine translation (GNMT, OpenNMT), summarization (BART, PEGASUS), and speech recognition (DeepSpeech). The deck says GPT-style chat models, including GPT-4, typically use sampling (top-k and top-p) instead, and calls beam search largely abandoned for chat because of high compute cost and repetitive, boring text, now limited to machine translation and strict formal proofs.

### ELI5

Imagine finishing a sentence one word at a time. Greedy always grabs the most obvious next word and ends up saying "I saw the man and I saw the man and..." forever. Beam search is like keeping your best $k$ drafts open at once and extending each, so you can discover that a slightly less obvious first word leads to a much better sentence. It is better for tasks with one right answer, like translation, and too dull for open chat.

## Worked Examples

**Beam search with $k = 2$** (the deck's figure). Scores are running log-probabilities.

- Step 1: the best two first words are "he" ($-0.7 $) and "I" ($-0.9 $).
- Step 2: expanding each gives four candidates. "he hit" is $-1.7 = \log P(\text{hit} \mid \text{he}) + (-0.7)$, so $\log P(\text{hit} \mid \text{he}) = -1.0$ and $P \approx 0.37$. "he struck" is $-2.9$, "I was" is $-1.6$, and "I got" is $-1.8$. Keep the top two: "I was" ($-1.6 $) and "he hit" ($-1.7 $).
- Step 3: the candidates are "he hit a" ($-2.8 $), "he hit me" ($-2.5 $), "I was hit" ($-2.9 $), and "I was struck" ($-3.8 $). Keep "he hit me" ($-2.5 $) and "he hit a" ($-2.8 $).

**Greedy can miss the best sequence.** Suppose the first token A has probability $0.6$ and B has $0.4$. After A the best next token has $0.5$, but after B the best next token has $0.9$. Greedy picks A then the $0.5$ token, giving $0.6 \times 0.5 = 0.30$. The sequence B then the $0.9$ token has $0.4 \times 0.9 = 0.36$, which is higher. Beam search with $k = 2$ keeps both first tokens and finds it. In log space the greedy path is $\log 0.6 + \log 0.5 = -1.204$.

**Why exhaustive search fails.** With a 50,000-token vocabulary and 20 generated tokens there are $50{,}000^{20} \approx 10^{94}$ sequences. Beam search with $k = 5$ scores only $5 \times 50{,}000 = 250{,}000$ candidates per step.

**Length normalization.** A hypothesis of 4 tokens with total log-probability $-4.0$ has per-token score $-1.0$. One with 2 tokens and total $-3.0$ has $-1.5$. Without normalization the shorter one looks worse only because sums favor short strings in general, and the comparison needs the per-token view to be fair.

## Practice Questions

**Q1.** Write the greedy decoding rule and explain why it repeats itself on long open-ended text.

> **Answer:** $\hat y_t = \arg\max_y P(y \mid y_{<t}, X)$. It keeps choosing generic high-probability words. Once a repetitive pattern appears in the context, the most probable continuation of a repeating pattern is more repetition, so the output locks into a loop.

**Q2.** Describe beam search and state two of its limits.

> **Answer:** At each step it keeps the $k$ highest-scoring partial hypotheses (beam size $k$), expands each, and keeps the top $k$ overall, scoring by summed log-probability. It is not guaranteed to find the optimal sequence, and for open-ended generation it still produces repetitive, dull text.

**Q3.** Show a case where greedy decoding gives a lower-probability sequence than the best one, with numbers.

> **Answer:** If A has probability $0.6$ and B has $0.4$, and the best continuation after A is $0.5$ while after B it is $0.9$, then greedy gives $0.6 \times 0.5 = 0.30$ and the best sequence is B then $0.9$ with $0.4 \times 0.9 = 0.36$.

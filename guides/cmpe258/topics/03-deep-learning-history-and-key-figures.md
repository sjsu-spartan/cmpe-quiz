# Deep Learning History and Key Figures

> **Final exam weight:** this topic is not named in the instructor's final-exam outline, so it carries no stated weight. It is kept for cumulative review.

<!-- tags: module=unmapped | phase=pre | topic="Cumulative Review" | weight=0% -->

## Overview

Although modern deep learning dominates contemporary artificial intelligence, its mathematical and algorithmic foundations stretch back nearly eight decades. Studying the history of deep learning contextualizes why neural networks experienced multiple "boom-and-bust" cycles (AI Winters) before achieving breakthrough success in 2012. This topic tracks the key milestones, terminology origins, and pioneering researchers whose work on backpropagation, convolutional architectures, representation learning, and GPU-scaled training launched the modern deep learning revolution.

## Key Concepts

### Historical Timeline and Ages of Core Ideas

- **First Computational Model for Neural Networks (~80 years ago):** Proposed in the 1940s (McCulloch and Pitts, 1943), showing that neural network concepts are nearly as old as modern computing itself.
- **Backpropagation Algorithm (>40 years ago):** Popularized in the mid-1980s (Rumelhart, Hinton, and Williams, 1986), providing the reverse-mode gradient computation rule still used to train deep networks today.
- **AI Winters and Boom-and-Bust Cycles:** The history of AI research is characterized by a chain of boom-and-bust cycles. An **AI Winter** refers to a period when inflated expectations were not met, causing the general public to lose interest and government or industry funding for AI research to dry up. The field is currently in its **third cycle of optimism**.

### Origins of the Term "Deep Learning"

Historically, there is a clear distinction between the first use of the phrase in machine learning broadly versus its specific introduction to artificial neural networks:

| Year | Researcher(s) | Contribution |
| :--- | :--- | :--- |
| **1986** | **Rina Dechter** | First introduced the term **"Deep Learning"** to the **machine learning community** (in the context of constraint satisfaction and search). |
| **2000** | **Igor Aizenberg** and colleagues | First introduced the term **"Deep Learning"** specifically to **artificial neural networks** (Boolean and multi-valued threshold neurons). |
| **2006** | **Geoffrey Hinton** (and colleagues) | Published the seminal paper on training deep belief networks (*"A fast learning algorithm for deep belief nets"*), which **marked the beginning of the modern era known as Deep Learning**, though it did not gain widespread popularity until **2012**. |

### The 2018 ACM A.M. Turing Award ("Fathers of the Deep Learning Revolution")

Three researchers jointly received the **2018 ACM A.M. Turing Award** (often called the "Nobel Prize of Computing") for their conceptual and engineering breakthroughs that made deep neural networks a critical component of computing:

1. **Yoshua Bengio** (Universite de Montreal / Mila)
2. **Geoffrey Hinton** (University of Toronto / Google)
3. **Yann LeCun** (NYU / Meta AI)

### The 2012 ImageNet Watershed: AlexNet, DNNResearch, and Key Figures

- **AlexNet (2012):** Built by **Ilya Sutskever**, **Alex Krizhevsky**, and **Geoffrey Hinton** at the University of Toronto. AlexNet won the **2012 ImageNet Large Scale Visual Recognition Challenge (ILSVRC)** by a dramatic margin over traditional computer vision methods, validating Hinton's 2006 deep learning agenda and igniting the modern DL boom.
- **Alex Krizhevsky:** Alongside co-creating AlexNet, Krizhevsky also created the widely used **CIFAR-10 and CIFAR-100** benchmark datasets (with Geoffrey Hinton and Vinod Nair).
- **DNNResearch Acquisition:** Shortly after winning the 2012 ImageNet contest, Hinton, Sutskever, and Krizhevsky spun off a startup company called **DNNResearch**, which **Google acquired for 5 million USD**.
- **Ilya Sutskever's Path to OpenAI (End of 2015):** After working at Google Brain following the DNNResearch acquisition, Ilya Sutskever left Google at the **end of 2015** to become **co-founder and Chief Scientist** of the newly founded non-profit organization **OpenAI**.

### ELI5

Think of the history of deep learning like the history of electric cars:

- The basic invention (neural networks) was sketched out **almost 80 years ago**, and the training engine (backpropagation) was worked out **more than 40 years ago**.
- Twice, people got overly excited, promised human-level AI right away, ran into hardware and data limits, and watched investors pull funding out. Those funding freezes were the **AI Winters**.
- In **2006**, Geoffrey Hinton showed how to train deep multi-layer networks effectively, and in **2012**, he and his students (**Ilya Sutskever** and **Alex Krizhevsky**) trained their deep network (**AlexNet**) on GPUs and won the **ImageNet** visual recognition challenge by a wide margin. Google soon acquired their three-person company (**DNNResearch**) for **5 million USD**, and the third wave of AI took off.

## Worked Examples

*Note: This topic is historical and conceptual rather than mathematical. Below is a chronological trace of the key milestones and researcher attributions.*

### Chronological Verification Trace

$$
\begin{aligned}
\sim 1943 \text{ (almost 80 yrs ago)} &\longrightarrow \text{First computational model of neural networks} \\
1986 \text{ (>40 yrs ago)} &\longrightarrow \text{Backpropagation popularized; Rina Dechter introduces "Deep Learning" in ML} \\
2000 &\longrightarrow \text{Igor Aizenberg et al. introduce "Deep Learning" to Artificial Neural Networks} \\
2006 &\longrightarrow \text{Geoffrey Hinton's deep nets paper marks start of the Deep Learning era} \\
2012 &\longrightarrow \text{AlexNet (Hinton, Sutskever, Krizhevsky) wins ImageNet; Google acquires DNNResearch for 5M USD} \\
\text{End of } 2015 &\longrightarrow \text{Ilya Sutskever leaves Google to co-found OpenAI as Chief Scientist} \\
2018 &\longrightarrow \text{Bengio, Hinton, and LeCun jointly win the ACM A.M. Turing Award}
\end{aligned}
$$

## Practice Questions

**Q1.** Roughly how old is the first computational model for neural networks, and how old is the backpropagation algorithm?

> **Answer:** The first computational model for neural networks was proposed **almost 80 years ago** (1943), and the backpropagation algorithm was popularized **more than 40 years ago** (1986).

**Q2.** Distinguish the roles of Rina Dechter (1986), Igor Aizenberg (2000), and Geoffrey Hinton (2006) in the history of the term and era of "Deep Learning."

> **Answer:** **Rina Dechter (1986)** first introduced the term "Deep Learning" to the general machine learning community. **Igor Aizenberg and colleagues (2000)** first introduced the term "Deep Learning" specifically to artificial neural networks. **Geoffrey Hinton (2006)** published the paper on training deep neural networks that marked the beginning of the modern era known as Deep Learning (though it did not gain broad popularity until 2012).

**Q3.** What are "AI Winters," and where is the field currently in the historical cycle of AI research?

> **Answer:** AI Winters are historical periods when the general public lost interest in AI and research funding dried up after inflated expectations went unfulfilled. Overall, AI history has been a chain of boom-and-bust cycles, and the field is currently in its **third cycle of optimism**.

**Q4.** Who built AlexNet in 2012, what competition did it win, and what happened to their startup company DNNResearch?

> **Answer:** AlexNet was built by **Ilya Sutskever**, **Alex Krizhevsky**, and **Geoffrey Hinton**. It won the **2012 ImageNet challenge**, and shortly afterward **Google acquired their spin-off company DNNResearch for 5 million USD**.

**Q5.** Which three scientists received the 2018 ACM A.M. Turing Award for Deep Learning, and what major career move did Ilya Sutskever make at the end of 2015?

> **Answer:** **Yoshua Bengio, Geoffrey Hinton, and Yann LeCun** jointly received the 2018 ACM A.M. Turing Award as the "Fathers of the Deep Learning Revolution." At the end of 2015, **Ilya Sutskever** left Google to become co-founder and Chief Scientist of the newly founded non-profit organization **OpenAI**.

---

# Faster R-CNN and the Region Proposal Network (RPN)

> **Final exam weight:** this topic is not named in the instructor's final-exam outline, so it carries no stated weight. It is kept for cumulative review.

## Overview

Faster Regions with Convolutional Neural Networks (R-CNN) (Ren et al., NeurIPS 2015 / TPAMI 2016) removes Fast R-CNN's final external bottleneck (Selective Search on CPU) by introducing a learned, fully convolutional **Region Proposal Network (RPN)** that shares feature maps directly with the Fast R-CNN detection head. This completes the end-to-end two-stage pipeline: $\text{Image} \to \text{Shared CNN Backbone} \to \text{RPN (learned proposals)} \to \text{RoI Pooling (fixed-size features)} \to \text{R-CNN Head (multi-class classification + box refinement)}$. Because both proposal generation and detection run on graphics processing unit (GPU) over one shared convolutional map, Faster R-CNN achieves near-real-time GPU inference (roughly $20\text{ ms}$ to $50\text{ ms}$ per image depending on backbone and hardware, versus $\approx 45\text{ s}$ for R-CNN).

**RPN architecture:** A small $3 \times 3$ sliding convolutional layer runs densely across the shared backbone feature map (stride $16$ in standard ResNet/VGG configurations), followed by two sibling $1 \times 1$ convolutional branches predicting across $k$ reference **anchor boxes** at every spatial location:
- **Objectness classification branch ($2k$ scores):** Binary foreground (object) versus background probabilities for each of the $k$ anchors.
- **Box regression branch ($4k$ coordinates):** Four parameterized coordinate refinements $(t_x, t_y, t_w, t_h)$ for each of the $k$ anchors.

**Anchor design:** Every feature-map cell centers $k$ predefined anchors formed from the Cartesian product of multiple scales and aspect ratios. The canonical Faster R-CNN configuration uses $3$ scales ($s \in \{128, 256, 512\}\text{ px}$, corresponding to areas $128^2, 256^2, 512^2 $) and $3$ aspect ratios ($r \in \{1:1, 1:2, 2:1\} $), giving $k = 3 \times 3 = 9$ anchors per spatial location (other task-specific setups vary scales such as $64, 128, 256\text{ px}$ while keeping the same $3 \times 3 = 9$ grid). For an anchor of scale $s$ and ratio $r$:

$$
w_a = s \sqrt{1/r}, \qquad h_a = s \sqrt{r}
$$

On an image of size $W \times H$ with backbone stride $S$, the feature map has spatial size $W_{\text{feat}} = \lfloor W / S \rfloor$ by $H_{\text{feat}} = \lfloor H / S \rfloor$, yielding $N_{\text{anchors}} = W_{\text{feat}} \times H_{\text{feat}} \times k$ total anchors. After scoring and regressing all anchors, Non-Maximum Suppression (NMS) filters the top candidates (typically $\approx 2{,}000$ during training and $300$ at test time) to feed region of interest (RoI) Pooling.

**Anchor labeling and balanced mini-batch sampling:** During RPN training, every anchor is assigned one of three roles based on intersection over union (IoU) with ground-truth boxes. Under the canonical Faster R-CNN rule:
- **Positive (foreground):** $\text{IoU} \ge 0.7$ with any ground-truth box, **or** the single anchor achieving highest IoU for a ground-truth box (guaranteeing every object gets at least one positive anchor even if its best IoU falls below $0.7 $).
- **Negative (background):** $\text{IoU} < 0.3$ with all ground-truth boxes.
- **Neutral (ignored):** $\text{IoU} \in [0.3, 0.7)$, excluded from the loss so ambiguous partial overlaps do not inject conflicting gradients.

(Alternative training recipes sometimes tighten or loosen these cutoffs, such as foreground $> 0.5$ and background $< 0.1$, while keeping the exact same three-zone positive/neutral/negative structure.)

Because background anchors vastly outnumber foreground anchors, the RPN randomly samples a **balanced mini-batch of $256$ anchors per image** (targeting up to $128$ positive and $128$ negative; padding with negatives if fewer than $128$ positives exist) so background loss does not overwhelm foreground learning.

**Box regression parameterization (log-space width/height):** Relative to anchor $(x_a, y_a, w_a, h_a)$, ground-truth box $(x, y, w, h)$ is encoded as:

$$
t_x = \frac{x - x_a}{w_a}, \quad t_y = \frac{y - y_a}{h_a}, \quad t_w = \ln\!\left(\frac{w}{w_a}\right), \quad t_h = \ln\!\left(\frac{h}{h_a}\right)
$$

At inference time, predictions are decoded via $x = t_x w_a + x_a$, $y = t_y h_a + y_a$, $w = w_a \exp(t_w)$, and $h = h_a \exp(t_h)$. Encoding width and height in log-space mathematically guarantees $w > 0$ and $h > 0$ for any real-valued network output.

**RPN multi-task loss:**

$$
L_{\text{RPN}}(\{p_i\}, \{t_i\}) = \frac{1}{N_{\text{cls}}} \sum_i L_{\text{cls}}(p_i, p_i^*) + \lambda \frac{1}{N_{\text{reg}}} \sum_i p_i^* \, L_{\text{reg}}(t_i, t_i^*)
$$

where $L_{\text{cls}}$ is binary cross-entropy (foreground vs. background), $L_{\text{reg}}$ is Smooth L1 loss applied only to positive anchors ($p_i^* = 1 $), and $\lambda$ balances the two terms (typically $\lambda \approx 10 $).

## Key Concepts

- **End-to-end learned proposals:** The RPN replaces Selective Search, sharing backbone convolutional features with the Fast R-CNN head to cut latency and enable joint optimization.
- **RPN output tensor shapes:** For a $W_{\text{feat}} \times H_{\text{feat}}$ feature map and $k$ anchors per location, the classification branch emits $W_{\text{feat}} \times H_{\text{feat}} \times 2k$ logits and the regression branch emits $W_{\text{feat}} \times H_{\text{feat}} \times 4k$ values (combined $6k = 54$ channels when $k = 9 $).
- **Total anchor count scaling:** $N_{\text{anchors}} = \lfloor W / S \rfloor \cdot \lfloor H / S \rfloor \cdot k$; doubling linear image resolution quadruples anchor count ($4\times $).
- **Three-zone IoU assignment:** Canonical Faster R-CNN labels $\text{IoU} \ge 0.7$ (plus max-IoU fallback per ground-truth box) as positive, $\text{IoU} < 0.3$ as negative, and ignores neutral anchors in $[0.3, 0.7)$ to avoid conflicting gradients.
- **Balanced $256$-anchor mini-batch:** Sampling up to $128$ positives and $128$ negatives per image prevents overwhelming background anchors from biasing the RPN toward predicting "no object."
- **Log-space $t_w, t_h$ encoding:** Decoding $w = w_a \exp(t_w)$ and $h = h_a \exp(t_h)$ guarantees strictly positive box dimensions for all real outputs, whereas linear offsets could yield invalid negative dimensions.
- **Smooth L1 + Binary Cross-Entropy:** Binary cross-entropy classifies objectness ($2k$ scores), while Smooth L1 regresses $(t_x, t_y, t_w, t_h)$ with gradients clamped to $\pm 1$ for large errors and quadratic behavior near zero.
- **Intermediate RPN NMS:** Before RoI Pooling, NMS prunes tens of thousands of raw RPN anchors down to the top $\approx 2{,}000$ training proposals (or $\approx 300$ inference proposals).

### ELI5: Why anchor count governs memory and speed

With $16{,}650$ anchors on an $800 \times 600$ image, the RPN predicts $6$ numbers per anchor ($2$ objectness logits and $4$ box offsets), totaling $99{,}900$ outputs. During training, IoU must be computed between every anchor and every ground-truth box before sampling the $256$-anchor mini-batch. Doubling input width and height quadruples feature-map area and anchor count, creating a classic tradeoff: too many anchors inflate memory and compute, while too few anchors miss extreme object scales or aspect ratios.

## Worked Examples

**Total anchors and RPN tensor dimensions ($800 \times 600$, stride $16$, $k = 9 $).**
- Feature map size: $\lfloor 800 / 16 \rfloor \times \lfloor 600 / 16 \rfloor = 50 \times 37 = 1{,}850$ spatial cells.
- Total anchors: $1{,}850 \times 9 = 16{,}650$.
- Objectness branch ($2k = 18$ channels): $50 \times 37 \times 18 = 33{,}300$ logits ($16{,}650$ foreground/background pairs).
- Regression branch ($4k = 36$ channels): $50 \times 37 \times 36 = 66{,}600$ box coordinate offsets.
- Combined RPN head channels: $2k + 4k = 6k = 54$ channels ($50 \times 37 \times 54 = 99{,}900$ values).

**Anchor count across image resolutions (stride $16$, $k = 9 $).**
- $640 \times 480$: $\lfloor 640/16 \rfloor \times \lfloor 480/16 \rfloor \times 9 = 40 \times 30 \times 9 = 10{,}800$ anchors.
- $600 \times 400$: $\lfloor 600/16 \rfloor \times \lfloor 400/16 \rfloor \times 9 = 37 \times 25 \times 9 = 8{,}325$ anchors.
- Doubling $800 \times 600 \to 1600 \times 1200$: $100 \times 75 \times 9 = 67{,}500$ anchors, a factor of $67{,}500 / 16{,}650 \approx 4.05\times$ (quadratic growth with linear scale).

**Anchor dimensions for $s = 256$ across aspect ratios.**
- $r = 1:1$: $w_a = 256\text{ px}$, $h_a = 256\text{ px}$.
- $r = 1:2$ (tall): $w_a = 256 / \sqrt{2} \approx 181\text{ px}$, $h_a = 256\sqrt{2} \approx 362\text{ px}$ (preserving area $w_a h_a = 256^2 $).
- $r = 2:1$ (wide): $w_a \approx 362\text{ px}$, $h_a \approx 181\text{ px}$.

**Log-space target and Smooth L1 gradient stability.** Consider an anchor $(x_a, y_a, w_a, h_a) = (100, 100, 50, 50)$ matched to ground truth $(10, 10, 200, 200)$:

$$
t_x^* = \frac{10 - 100}{50} = -1.8, \qquad t_w^* = \ln\!\left(\frac{200}{50}\right) = \ln(4) \approx 1.386
$$

If predicted $t_x = 0$, the error is $e_x = -1.8$ ($\lvert e_x \rvert \ge 1 $). Plain L2 produces gradient magnitude $2 \times 1.8 = 3.6$ (and would explode to $180$ on raw pixel residuals like $-90 $), whereas Smooth L1 caps the gradient magnitude strictly at $1.0$, stabilizing RPN optimization.

## Practice Questions

**Q1.** Why does the number of RPN anchors depend on the input image size, and what controls how many anchors each location contributes?

> **Answer:** Anchors are tiled at every cell of the shared feature map, so a larger image at a fixed backbone stride gives a larger feature map and therefore more anchors. The number of anchors per location is $k$, the product of the predefined scales and aspect ratios.

**Q2.** What does the RPN's objectness branch predict for each anchor, how does it differ from the regression branch, and why is multi-class labeling left out?

> **Answer:** The objectness branch gives two logits per anchor (foreground versus background), while the regression branch gives four offsets $(t_x, t_y, t_w, t_h)$ that refine the anchor box. The RPN only needs to propose class-agnostic regions, so multi-class labeling is left to the second-stage head.

**Q3.** If input image resolution doubles from $800 \times 600$ to $1600 \times 1200$ at fixed stride $16$ and $k = 9$, how does total anchor count change?

> **Answer:** It grows from $50 \times 37 \times 9 = 16{,}650$ to $100 \times 75 \times 9 = 67{,}500$, an increase of roughly $4\times$ ($4.05\times $), because feature-map area scales quadratically with linear image scale.

**Q4.** Why does RPN training label anchors into three zones (positive, negative, neutral) and sample a balanced mini-batch of $256$ anchors?

> **Answer:** Ignoring neutral anchors in the intermediate IoU band ($[0.3, 0.7)$ in canonical Faster R-CNN) prevents ambiguous partial overlaps from sending contradictory positive/negative gradients. Sampling a balanced mini-batch of $256$ anchors (up to $128$ positive, $128$ negative) prevents the overwhelming majority of background anchors from biasing the RPN toward predicting "no object" everywhere.

**Q5.** Why are RPN width and height regression targets ($t_w, t_h $) parameterized in log-space while center targets ($t_x, t_y $) remain linear?

> **Answer:** Decoding $w = w_a \exp(t_w)$ and $h = h_a \exp(t_h)$ guarantees strictly positive widths and heights for any real-valued network prediction, preventing invalid negative box sizes. Center coordinates $(x, y)$ have no positivity constraint relative to the anchor center, so linear normalized offsets $(x - x_a)/w_a$ suffice.

---

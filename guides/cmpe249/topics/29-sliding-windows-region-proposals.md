# Before and Beyond Sliding Windows: Region Proposals and R-CNN

## Overview

Before region proposals existed, the naive way to detect objects in an image was the sliding-window approach: classify every possible crop of the image, at every location and every scale, to decide whether an object is present. The deck frames the central weakness of this approach directly: it requires classifying millions of windows, which produces unacceptably high latency. The "main missing idea" that sliding-window detection failed to exploit, and which region proposals later addressed, was simply avoiding the need to classify every possible crop in the first place. Instead of exhaustively scanning the entire image at every scale and position, region proposal methods narrow the search down to a much smaller set, hundreds or thousands of candidate regions, that are likely to contain an object, before any expensive classification happens.

Two specific region proposal methods are described in the deck as ways of generating this smaller candidate set. Selective Search works through hierarchical segmentation: it starts from superpixels (small, visually coherent groups of pixels) and progressively merges them using color, texture, size, and shape cues, building up a hierarchy of region candidates at increasing scales. EdgeBoxes takes a different, edge-based approach: it scores candidate bounding boxes based on the number of contour edges that are fully contained within the box, minus the edges that cross the box's boundary, under the intuition that a well-fitted box around an object will have most of the object's edges inside it and relatively few edges crossing in or out.

This shift, from exhaustively classifying every crop to pre-filtering with a much smaller set of promising candidate regions, is the conceptual breakthrough that made region-proposal-based detection practical. It reduces the detection problem from "classify everything" to "classify only the likely candidates," which is a search-space reduction, not a classification accuracy improvement; Selective Search and EdgeBoxes are not learned, trainable models in the deck's framing, but algorithmic procedures that use low-level visual cues (color, texture, size, shape for Selective Search; edge density for EdgeBoxes) to propose regions.

R-CNN was the architecture that put this region-proposal idea into a full detection pipeline, using Selective Search to generate roughly 2,000 proposed regions, warping and running each through a CNN to extract features, and then applying an SVM classifier and bounding-box regressor to each region's features. The deck's assessment of R-CNN is a balanced pros-and-cons framing: R-CNN is accurate and modular, since it decomposes the detection problem into clean, separable stages. However, it still requires many CNN forward passes (because each of the roughly 2,000 proposals must be processed independently), leading to slow training, slow inference, and the use of ad hoc, separately-trained objectives for classification and box regression rather than a single unified loss. This specific set of weaknesses, called out explicitly by the deck as "ad hoc objectives" alongside the speed problems, is what directly motivated the development of Fast R-CNN and Faster R-CNN as successors.

## Key Concepts

- **Sliding-window problem:** classifying every possible crop at every location and scale requires evaluating millions of windows, producing high latency.
- **Main missing idea addressed by region proposals:** avoid classifying every possible crop; narrow the search from millions of windows down to hundreds or thousands of candidate regions.
- **Selective Search:** performs hierarchical segmentation, merging superpixels using color, texture, size, and shape cues to build up region candidates.
- **EdgeBoxes:** scores candidate boxes based on internal edges minus boundary-crossing edges, favoring boxes that tightly enclose an object's contours.
- **Region proposal methods are not learned classifiers:** both Selective Search and EdgeBoxes are algorithmic procedures using low-level visual cues, not trained neural networks, distinguishing the proposal stage from the later learned classification stage.
- **R-CNN's stated pros:** accurate and modular.
- **R-CNN's stated cons:** many CNN forward passes, slow training, slow inference, and ad hoc (separately trained) objectives, which the deck states directly motivates Fast R-CNN and Faster R-CNN.

## Worked Examples

**Search-space reduction from sliding windows to region proposals (as framed in the deck):** sliding-window detection requires evaluating on the order of millions of windows across all locations and scales in an image. Region proposal methods such as Selective Search reduce this to hundreds or thousands of candidate regions. This order-of-magnitude reduction in the number of candidates to classify, not any improvement in per-candidate classification accuracy, is the specific motivation the deck attributes to the shift toward region proposals.

## Practice Questions

**Q1.** What specific inefficiency in sliding-window detection motivated the development of region proposal methods?

> **Answer:** Sliding-window detection requires classifying every possible crop of an image, at every location and scale, which amounts to millions of windows and produces unacceptably high latency. Region proposals address this by narrowing the candidate set down to only hundreds or thousands of likely regions before classification happens.

**Q2.** Describe how Selective Search generates its region proposals.

> **Answer:** Selective Search performs hierarchical segmentation, starting from superpixels and merging them progressively using color, texture, size, and shape cues, building a hierarchy of candidate regions at increasing scales rather than scanning the image exhaustively.

**Q3.** How does EdgeBoxes decide whether a candidate box is a good proposal?

> **Answer:** EdgeBoxes scores a candidate box by counting the contour edges fully contained inside the box and subtracting the edges that cross the box's boundary. A high score indicates the box likely tightly encloses an object's edges, with few edges straddling the boundary.

**Q4.** Are Selective Search and EdgeBoxes trained, learned models, according to the deck's framing? Why does this distinction matter?

> **Answer:** No; both are algorithmic procedures based on low-level visual cues (color, texture, size, shape for Selective Search; edge density for EdgeBoxes), not trained classifiers. This distinction matters because the proposal stage is about reducing the search space using generic visual structure, while the later classification stage (handled by a trained model such as an SVM in R-CNN) is where learned object recognition actually happens.

**Q5.** What specific weaknesses of R-CNN, beyond raw speed, does the deck cite as motivating Fast R-CNN and Faster R-CNN?

> **Answer:** Beyond the speed problems from many CNN forward passes and slow training/inference, the deck cites "ad hoc objectives," meaning the classification (SVM) and bounding-box regression components were trained separately rather than jointly with a single unified loss. This separation, alongside the per-region redundant computation, is what the deck says motivated the move to Fast R-CNN and Faster R-CNN.

# R-CNN Pipeline (2014) and Its Bottleneck

## Overview

R-CNN (Girshick et al. 2014) operates in four distinct phases:

1. **Region Proposal.** The Selective Search algorithm runs on the raw image in roughly 1.5 to 2 seconds on CPU. It outputs approximately 2,000 region-of-interest (RoI) candidates ranked by likelihood of containing an object. These are axis-aligned rectangular bounding boxes.

2. **Feature Extraction.** Each of the 2,000 region proposals is warped or cropped to a fixed size (227x227 for AlexNet) and fed through a pre-trained CNN backbone. With 2,000 proposals and GPU processing time of about 0.02s per proposal, this step dominates runtime. Output: a 4,096-dimensional feature vector per region (using AlexNet's final hidden layer).

3. **Classification.** A binary SVM classifier is trained independently for each object class, using the pre-extracted features. At test time, each region's feature vector is run through all k SVMs to get a class prediction per region per class.

4. **Bounding Box Regression.** A linear ridge regression model refines the proposal's coordinates. Input: the same 4,096-d feature vector. Output: four adjustments (delta-x, delta-y, delta-w, delta-h) to the region's bounding box.

**Key insight:** R-CNN cannot be trained end-to-end. Features are cached after one forward pass through the network. The SVMs and regressors are trained with frozen features in a separate offline phase. This prevents backpropagation from reaching the CNN backbone.

**Why R-CNN is slow:** the dominant cost is the 2,000 forward passes through AlexNet (about 45 seconds per image). Even with GPU acceleration, this is far too slow for real-time deployment.

## Key Concepts

- Acronym for the four stages: Propose, Extract, Classify, Refine (PECR).
- Selective Search generates the proposals; it is not learned and not differentiable.
- Features are cached and frozen; the SVM and regression models are trained separately, after feature extraction, not jointly with the CNN.
- The pipeline runs in strict sequence: propose, then extract, then classify, then refine. There is no feedback loop between stages.
- Bounding-box regression target format: the regressor outputs four numbers (delta-x, delta-y, delta-width, delta-height) that adjust the proposal's location and size, not a class label or a confidence score directly.
- Loss for the regressor: L_reg = ||t - r||^2 (L2 loss on the target vs. predicted adjustment vector).

### ELI5: why 2,000 forward passes is the real bottleneck

Imagine identifying all people in a photograph. R-CNN's approach: mark 2,000 candidate regions where people might be (Selective Search does this), then look at each region individually and ask a trained expert, "is there a person here, and where exactly?"

The expert is AlexNet. Looking at one region takes about 20 milliseconds. Multiply by 2,000: 2,000 times 20ms equals 40,000ms, or 40 seconds per image.

Compare this to a single-stage detector like YOLO: instead of marking 2,000 candidates and checking each one, divide the image into a grid and ask "what's in each cell?" once, in a single forward pass. That is roughly 20ms total, about 2,000 times faster.

The core issue is redundancy. Many of the 2,000 regions overlap. If the network has already looked at the image once to extract features, re-extracting features for overlapping regions wastes computation. This redundancy is exactly what every successor (SPP-Net, Fast R-CNN, Faster R-CNN) fixes by running the CNN once and reusing the shared feature map.

## Worked Examples

**Runtime breakdown for an 800x600 image with 2,000 proposals** (Selective Search 1.5s, each CNN forward pass 0.02s, post-processing 0.5s total):
- Selective Search: 1.5s
- 2,000 CNN passes: 2,000 x 0.02s = 40s
- Post-processing (SVM + regression): 0.5s
- Total: 42s per image

The CNN forward pass dominates at about 95 percent of total runtime. This is the bottleneck every successor architecture targets.

**Rough per-pass estimate:** for a 227x227 warped region through an 8-layer AlexNet, if each layer takes roughly 2 to 3ms, one forward pass takes about 8 x 2.5ms = 20ms. This matches the 0.02s assumption used above. For 2,000 regions, that is 40 seconds, far too slow for real-time use.

## Practice Questions

**Q1.** How many forward passes through the CNN does R-CNN require per image, and why is this a fundamental bottleneck?
> **Answer:** Approximately 2,000 forward passes, one for each region proposal from Selective Search. The CNN must process each proposal independently because the proposals come at arbitrary image locations and sizes. This sequential dependency prevents batching across proposals, making the system inherently slow (about 45 seconds per image with AlexNet on GPU).

**Q2.** Name the two models trained after feature extraction and state what each outputs.
> **Answer:** (1) A binary SVM per class, outputting a class score or binary decision (object vs. background). (2) A linear ridge regression model, outputting four coordinate adjustments (delta-x, delta-y, delta-w, delta-h) that refine the region's bounding box. Both operate on the frozen 4,096-dimensional feature vectors extracted earlier.

**Q3.** Why can't R-CNN be trained end-to-end? What would have to change to enable it?
> **Answer:** R-CNN cannot backpropagate through the SVMs and regressors to the CNN backbone, because those models are trained offline with frozen features. To enable end-to-end training, the SVMs and regressors would need to be replaced with differentiable loss functions so gradients can flow from the output all the way back to the CNN weights. This is exactly what Fast R-CNN accomplishes with a single unified loss function.

**Q4.** Estimate the total runtime breakdown for R-CNN on an 800x600 image with 2,000 proposals, assuming Selective Search takes 1.5s, each CNN forward pass takes 0.02s, and post-processing (SVM plus regression) takes 0.5s total.
> **Answer:** Selective Search: 1.5s. 2,000 CNN passes: 2,000 x 0.02s = 40s. Post-processing: 0.5s. Total: 42s per image. This shows the CNN forward pass dominates at about 95 percent of the time, which is the bottleneck all successors try to fix.

**Q5.** For a 227x227 warped region, if AlexNet has 8 layers and each layer takes 2 to 3ms to compute, approximately how long does one forward pass through AlexNet take?
> **Answer:** 8 layers x 2.5ms per layer is approximately 20ms. This matches the 0.02s (20ms) assumption used in runtime planning. For 2,000 regions, that totals 40 seconds, far too slow for real-time detection.

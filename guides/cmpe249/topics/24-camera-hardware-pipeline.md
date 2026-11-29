# Camera Hardware Pipeline (Lens to Model Input)

## Overview

Before any neural network ever sees a camera frame, that frame passes through a long chain of physical and electronic processing stages. The deck lays out this pipeline in a strict order: Lens -> CMOS -> Exposure -> ISP -> Compression -> Timestamp -> Model. Light first passes through the lens optics, then strikes the CMOS image sensor, where exposure control determines how much light is captured. The raw sensor output then passes through an Image Signal Processor (ISP), which performs operations such as demosaicing, color correction, and noise reduction. The processed image is then compressed, timestamped, and only at that final point handed to the neural network as "model input."

The deck's central point about this pipeline is captured in a single statement: the neural network never sees the physical world directly. What the model actually receives is a processed pixel stream that has already been shaped by lens optics, sensor characteristics, exposure settings, ISP algorithms, compression artifacts, and timestamping. This matters because any distortion, delay, or artifact introduced at an earlier stage is invisible to the model as a distinct error source. It just becomes part of the input the network learns to interpret, for better or worse.

Several concrete design tradeoffs exist along this pipeline. Field of view (FOV) is one of them: a wide FOV captures near-field pedestrians and nearby context well, but makes far-away vehicles appear tiny in the frame, which hurts long-range detection. A narrow FOV does the opposite, helping with long-range perception of distant objects but sacrificing the broader scene context near the vehicle. Neither choice is strictly better; it is a tradeoff that system designers must make based on the camera's role in the overall sensor suite.

A second, safety-relevant tradeoff involves motion blur and rolling shutter effects, both of which are artifacts of how the CMOS sensor captures a moving scene over a non-instantaneous exposure window. The deck states plainly that these effects can systematically shift bounding boxes and corrupt tracking velocity estimates. In other words, an object's apparent position and estimated speed, as derived from the camera pipeline, can be measurably wrong, not due to any flaw in the detection model, but due to artifacts introduced earlier in the hardware pipeline, well before the model ever processes the frame.

## Key Concepts

- **Pipeline order (exact, per the deck):** Lens -> CMOS -> Exposure -> ISP -> Compression -> Timestamp -> Model.
- **Core framing statement:** "The neural network never sees the physical world directly, it sees a processed pixel stream," referring to the full lens-to-model chain.
- **Field of view (FOV) tradeoff:** wide FOV captures near-field pedestrians but makes far vehicles tiny; narrow FOV helps long-range perception but loses surrounding context.
- **Motion blur and rolling shutter as a safety issue:** these effects can systematically shift bounding boxes and corrupt velocity estimates used for tracking, independent of model accuracy.
- The ISP (Image Signal Processor) and compression stages sit between the raw sensor output and the final model input, meaning the model's "ground truth" input is already a processed, lossy representation of the scene.

## Worked Examples

No numerical worked example for this topic; it is primarily conceptual. (The deck specifies the pipeline stages and their ordering, but no numeric parameters such as frame rate, resolution, or latency figures are given for this topic.)

## Practice Questions

**Q1.** List the camera hardware pipeline stages in order, from physical light to neural network input.

> **Answer:** Lens, CMOS, Exposure, ISP, Compression, Timestamp, Model. Light enters through the lens, is captured by the CMOS sensor under a given exposure setting, is processed by the ISP, then compressed and timestamped before reaching the model as its input.

**Q2.** Why does the deck claim the neural network "never sees the physical world directly"?

> **Answer:** Because every frame the model receives has already passed through lens optics, the CMOS sensor, exposure control, the ISP, compression, and timestamping. What the model actually processes is a processed pixel stream shaped by all of these stages, not raw physical light.

**Q3.** An AV team wants a camera that excels at both long-range highway detection and near-field pedestrian awareness. Why can't a single FOV choice fully satisfy both goals?

> **Answer:** The deck describes an explicit FOV tradeoff: wide FOV captures near-field pedestrians well but makes far vehicles appear tiny, hurting long-range detection, while narrow FOV improves long-range perception but loses the broader scene context. A single camera's FOV cannot optimize both simultaneously, which is why AV sensor suites typically use multiple cameras with different FOVs.

**Q4.** How can motion blur or rolling shutter cause a tracking algorithm to report an incorrect velocity for a detected vehicle, even if the detector itself is accurate?

> **Answer:** The deck states that motion blur and rolling shutter effects can systematically shift bounding box positions and corrupt tracking velocity estimates. Because these artifacts occur during sensor capture, before the frame ever reaches the detection model, they distort the apparent position of objects across frames, which in turn corrupts velocity estimates derived from frame-to-frame tracking, independent of how accurate the detector itself is.

**Q5.** At what stage in the pipeline does the frame first become a processed, compressed digital representation rather than a raw sensor reading, per the deck's ordering?

> **Answer:** The ISP stage is where the raw CMOS sensor output is processed, and the following Compression stage is where it becomes a compressed digital representation, both occurring before the Timestamp and Model stages in the pipeline Lens -> CMOS -> Exposure -> ISP -> Compression -> Timestamp -> Model.

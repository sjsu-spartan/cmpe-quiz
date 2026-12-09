# Camera Hardware Pipeline (Lens to Model Input)

> **Final exam weight:** this topic is not named in the instructor's final-exam outline, so it carries no stated weight. It is kept for cumulative review.

<!-- tags: module=unmapped | phase=pre | topic="Cumulative Review" | weight=0% -->

## Overview

Before a neural network processes a camera frame, the incoming light passes through a sequence of optical, electronic, and digital stages:

$$
\text{Lens} \to \text{CMOS} \to \text{Exposure} \to \text{ISP} \to \text{Compression} \to \text{Timestamp} \to \text{Model}
$$

Light first travels through the lens optics and strikes the CMOS image sensor, where exposure control governs how long light integrates on the photodiodes. The raw sensor readout then enters an Image Signal Processor (ISP), which performs operations such as demosaicing, white balance, tone mapping, and noise reduction. Finally, the processed image is compressed for transport or storage, assigned a capture timestamp, and delivered to the neural network as model input.

The central implication of this chain is that a perception model never observes the physical world directly. It consumes a processed pixel stream already shaped by optical distortion, sensor noise, exposure clipping, ISP nonlinearities, lossy compression artifacts, and timestamping latency. Because these transformations occur upstream of the network, hardware-induced errors blend into the input pixels rather than appearing as separate flags.

Camera selection also imposes a fundamental field-of-view (FOV) tradeoff. A wide-FOV lens captures broad near-field context, such as pedestrians stepping off curbs or vehicles cutting into adjacent lanes, but spreads a fixed sensor resolution over a large angular span so distant vehicles occupy very few pixels. A narrow-FOV (telephoto) lens concentrates pixels on the far road for long-range detection, at the expense of losing peripheral context near the vehicle. Production AV suites resolve this tension by combining multiple cameras with distinct fields of view.

A further safety-critical issue arises from sensor capture timing: motion blur and rolling shutter distortion. Because CMOS sensors integrate light over a nonzero exposure duration and often read out rows sequentially rather than instantaneously, fast ego motion or high-speed cross traffic skews object geometry and smears edges. These upstream artifacts systematically shift 2D bounding boxes and corrupt frame-to-frame velocity estimates used by downstream trackers, even when the neural detector itself is accurate.

## Key Concepts

- **Ordered hardware pipeline:** $\text{Lens} \to \text{CMOS} \to \text{Exposure} \to \text{ISP} \to \text{Compression} \to \text{Timestamp} \to \text{Model}$.
- **Processed pixel stream:** The neural network never sees raw physical light; every pixel value reflects optical, electronic, ISP, compression, and timing transformations applied upstream.
- **ISP and compression effects:** Demosaicing, tone mapping, sharpening, and lossy compression sit between the raw CMOS readout and the model, altering edge contrast, dynamic range, and fine texture.
- **Field-of-view (FOV) tradeoff:** Wide FOV captures near-field pedestrians and peripheral context but shrinks distant vehicles to tiny pixel footprints; narrow FOV improves long-range pixel resolution but sacrifices surrounding context.
- **Motion blur:** Nonzero exposure duration smears fast-moving objects along their image-plane velocity vector, softening edges and biasing bounding-box boundaries.
- **Rolling shutter distortion:** Sequential row-by-row CMOS readout captures the top and bottom of a frame at slightly different instants, skewing vertical structures and shifting apparent object positions under ego rotation or cross-traffic motion.
- **Safety impact on tracking:** Motion blur and rolling shutter can systematically shift bounding boxes and corrupt velocity estimates derived from consecutive frames, independent of detector weight quality.

### ELI5

A neural network never sees the real road. It sees a picture that has already passed through a lens, a sensor, exposure settings, image processing, compression, and a timestamp, and each step can change the picture. A wide lens sees a lot of the scene but makes far cars tiny. A telephoto lens sees far cars well but misses the sides, so cars carry several cameras. Fast motion can also blur objects, and a sensor that reads rows one after another can skew them, which throws off box positions and speed estimates.

## Worked Examples

**FOV angular resolution tradeoff.** Compare two cameras sharing a $1920\text{ px}$ horizontal CMOS sensor: a wide camera with horizontal $\text{FOV}_w = 120^\circ$ and a narrow camera with horizontal $\text{FOV}_n = 30^\circ$.

Their average horizontal angular resolutions are:

$$
\rho_w = \frac{1920}{120^\circ} = 16\text{ px/deg}, \qquad \rho_n = \frac{1920}{30^\circ} = 64\text{ px/deg}
$$

A $1.8\text{ m}$ wide vehicle at $Z = 100\text{ m}$ subtends an angle $\theta \approx \frac{1.8}{100} \times \frac{180^\circ}{\pi} \approx 1.03^\circ$. Its approximate pixel width is:

$$
w_w \approx 1.03^\circ \times 16\text{ px/deg} \approx 16.5\text{ px}, \qquad w_n \approx 1.03^\circ \times 64\text{ px/deg} \approx 66.0\text{ px}
$$

The narrow-FOV camera gives $4\times$ more horizontal pixels across the distant vehicle, improving long-range detection, while covering only one-quarter of the horizontal scene angle near the ego vehicle.

**Rolling shutter timing skew.** Suppose a rolling-shutter CMOS sensor requires $t_{\text{read}} = 20\text{ ms}$ to read out from top row to bottom row, and a crossing vehicle moves laterally at $v = 15\text{ m/s}$. Between the top and bottom of the frame, the vehicle translates by:

$$
\Delta x = v \cdot t_{\text{read}} = 15\text{ m/s} \times 0.020\text{ s} = 0.30\text{ m}
$$

If an object spans half the frame height ($10\text{ ms}$ of readout skew), its lower edge is captured $0.15\text{ m}$ further along its path than its upper edge. Combined with timestamp misalignment, such systematic shifts bias bounding-box centers and corrupt tracker velocity estimates.

## Practice Questions

**Q1.** List the seven stages of the camera hardware pipeline in exact order from physical light to neural network input.

> **Answer:** Lens, CMOS, Exposure, ISP, Compression, Timestamp, Model. Optical light enters the lens, is converted by the CMOS sensor over an exposure window, is processed by the ISP, compressed, timestamped, and finally fed to the perception model.

**Q2.** Why does a perception neural network never observe the physical world directly?

> **Answer:** Every frame passes through lens optics, CMOS sensing, exposure control, ISP transformations (demosaicing, tone mapping, noise reduction), compression, and timestamping before reaching the network. The model therefore operates on a processed, lossy pixel stream rather than raw physical light.

**Q3.** Why can a single camera field of view not simultaneously optimize near-field pedestrian awareness and long-range highway vehicle detection?

> **Answer:** For a fixed sensor pixel count, a wide FOV captures broad near-field context and curbside pedestrians but allocates very few pixels to distant vehicles. A narrow FOV concentrates pixels on distant vehicles for long-range detection but sacrifices peripheral context near the vehicle.

**Q4.** How do motion blur and rolling shutter corrupt tracking velocity estimates even when the 2D detector itself is well trained?

> **Answer:** Motion blur smears moving edges over the exposure interval and rolling shutter reads out image rows at different instants. Both occur upstream of the detector and systematically shift apparent bounding-box positions across frames, which directly biases velocity estimates computed from frame-to-frame box displacement.

**Q5.** Where do the ISP and Compression stages sit in the camera pipeline, and why do they matter to perception engineers?

> **Answer:** ISP follows Exposure and immediately precedes Compression, both occurring before Timestamp and Model input. Because ISP algorithms alter dynamic range and texture and compression discards high-frequency detail, misconfigured ISP or aggressive compression can degrade small-object detection without any bug in the neural network architecture.

---

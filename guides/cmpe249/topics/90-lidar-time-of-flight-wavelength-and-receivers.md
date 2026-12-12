# LiDAR Time-of-Flight, Wavelength, and Receivers

> **Final exam weight:** Module 2, light detection and ranging (LiDAR) Sensing Physics, 3D Segmentation and Panoptic Perception: **15% of the exam** (post-midterm), the instructor's figure. Topic: LiDAR time-of-flight sensing, about **5.0% of the exam** (an equal split of the module across its outline bullets, which is an assumption).

## Overview

Every 3D LiDAR perception method starts from a sensor that turns light into range. The sensing deck (Week 9, Lectures 16 and 17) treats a LiDAR as a system-level compromise among a light source, a beam-steering scheme, a receiver, and timing electronics. Three ideas carry most of the exam weight: how a pulse's round-trip time becomes a range, why the choice of 905 nm or 1550 nm changes the detector and the cost, and how point formation turns scan angles into 3D coordinates. This topic sits before the representation and detector topics (Parts 57 to 63), which all assume a point cloud already exists.

## Key Concepts

- **Pulsed direct time-of-flight (dToF) range equation.** The sensor emits a pulse and times its return. Light travels to the target and back, so the one-way range is half the round-trip distance:

$$
R = \frac{c\,\Delta t}{2}, \qquad \Delta R \approx \frac{c\,\Delta t_{\text{res}}}{2}
$$

  - $R$ is range, $c$ is the speed of light, and $\Delta t$ is the round-trip delay. The factor of 2 is the round trip.
  - Time resolution maps directly to range resolution. The deck's rule of thumb is about $6.7\text{ ns}$ of round-trip delay per $1\text{ m}$ of range.
- **Point formation.** A LiDAR samples rays. Each return has a range $R$ at an azimuth $\varphi$ and an elevation $\theta$, and spherical-to-Cartesian conversion gives the 3D point:

$$
x = R\cos\theta\cos\varphi, \qquad y = R\cos\theta\sin\varphi, \qquad z = R\sin\theta
$$

  - A point carries more than coordinates: $p_i = (x_i, y_i, z_i, I_i, t_i, r_i)$, with intensity $I$, timestamp $t$, and return index $r$ (multiple returns are possible).
- **Why point clouds are hard** (deck list): sparse and irregular rather than an image grid; density falls roughly with distance; occlusion leaves missing surfaces; different LiDAR models give different scan patterns; weather and surface reflectivity change the point statistics.
- **The six optical blocks.** Laser source (edge-emitting laser (EEL), fiber laser, vertical-cavity surface-emitting laser (VCSEL) array, at 905 nm or 1550 nm), beam steering, optics, receiver (avalanche photodiode (APD), single-photon avalanche diode (SPAD), silicon photomultiplier (SiPM), indium gallium arsenide (InGaAs)), timing and signal processing (time-to-digital converter (TDC) or a coherent I/Q receiver, ambient-light filtering, multi-return handling), and the point cloud. Pulse energy, chirp linearity, and thermal and eye-safety limits constrain the source.
- **905 nm versus 1550 nm** (deck table):

| Wavelength | Detector ecosystem | Advantages | Tradeoffs |
| :--- | :--- | :--- | :--- |
| 905 nm NIR | Silicon APD, SPAD, SiPM | Low cost, mature CMOS-compatible supply chain, common in ADAS LiDAR | Lower maximum permissible exposure, more ambient sunlight sensitivity |
| 1550 nm SWIR | InGaAs or coherent receiver | Higher eye-safe transmit power, long range, FMCW compatibility | Detector and laser cost, integration and manufacturing complexity |

  - Design takeaway from the deck: passenger-car advanced driver-assistance systems (ADAS) often prioritizes cost and manufacturability, while robotaxi and long-range highway systems may justify higher cost for range, redundancy, and velocity sensing.
- **Receivers.**
  - **APD** (linear avalanche): good sensitivity, mature at 905 nm, used in scanning time of flight (ToF) LiDAR.
  - **SPAD** (Geiger-mode single photon): very high sensitivity and precise timing, used in flash dToF and solid-state arrays.
  - **SiPM** (an array of SPAD microcells): high gain and reliable photon counting, used in automotive 905 nm receiver arrays.
  - **InGaAs** (short-wave infrared (SWIR) photodiode): works at 1550 nm and supports coherent detection, used in long-range and FMCW systems.
- **Detection statistics** (deck): the signal-to-noise ratio and the detection probability of a photon-counting detector are

$$
\text{SNR} \propto \frac{N_{\text{signal}}}{\sqrt{N_{\text{signal}} + N_{\text{background}} + N_{\text{dark}}}}, \qquad P_{\text{detect}} = 1 - \exp(-\eta N_{\text{photon}})
$$

  - Photon budget and noise statistics limit range. SPAD and SiPM receivers also need ambient-light filtering and pile-up correction.
- **Beam steering is the hidden bottleneck.** Steering enough optical power over enough angles at enough speed is often harder than measuring distance. Options: spinning mechanical (360 degrees, mature, high power, but large and costly), micro-electro-mechanical systems (MEMS) or hybrid solid-state (compact, limited aperture), flash or addressable array (no scanner, power spread over the field), and optical phased array (chip-scale, efficiency and thermal limits).
- **VCSEL arrays with SPAD receivers.** A scalable 905 nm direction: 2D semiconductor arrays are manufacturable and can be addressed for electronic scanning, with single-photon, picosecond-scale timing on the receive side. Eye safety and photon budget still limit range.
- **Hardware examples named in the deck.**
  - Hesai AT128: 905 nm, 128 multi-junction VCSEL arrays for 128-channel electronic scanning, 200 m range at 10 percent reflectivity, ground detection out to about 70 m, over 1.53 million points per second (single return).
  - Luminar Iris: 1550 nm fiber laser with an InGaAs receiver, used in the Volvo EX90.
  - Aeva (FMCW): 4D points $(x, y, z, v)$ with direct velocity.
- **Camera versus LiDAR versus radar** (deck sensing table). Camera: semantics and texture, but no direct metric depth and sensitive to lighting and weather. LiDAR: accurate 3D geometry and free space, but sparse, weather-sensitive, costly, with scanning limits. Radar: direct velocity, long range, and weather tolerance, but lower angular resolution, multipath, and ghosting.

### ELI5

LiDAR shouts a flash of light and times the echo. Light is so fast that the echo from something 1 meter away returns in about 6.7 billionths of a second, so the clock has to be extremely fine. The color of the light matters too: the cheap invisible color (905 nm) uses ordinary silicon detectors but must stay at low power to be safe for eyes, while the longer wavelength (1550 nm) can shout louder and still be eye-safe but needs rarer, pricier detectors.

## Worked Examples

**Range from round-trip time.** A return arrives $1.0\ \mu\text{s}$ after the pulse leaves:

$$
R = \frac{c\,\Delta t}{2} = \frac{(3.0\times 10^{8}\text{ m/s})(1.0\times 10^{-6}\text{ s})}{2} \approx 150\text{ m}
$$

**Delay for a given range.** The deck's maximum range for the Hesai AT128 is 200 m. The round-trip delay is

$$
\Delta t = \frac{2R}{c} = \frac{2 \times 200}{3.0\times 10^{8}} \approx 1.33\ \mu\text{s}
$$

**Timing precision needed.** To resolve range to $5\text{ cm}$, the timing resolution must satisfy

$$
\Delta t_{\text{res}} = \frac{2\,\Delta R}{c} = \frac{2 \times 0.05}{3.0\times 10^{8}} \approx 333\text{ ps}
$$

This is why SPAD and SiPM receivers, with picosecond-scale timing, matter for compact solid-state LiDAR.

**Check of the 6.7 ns rule.** For $R = 1\text{ m}$, $\Delta t = 2/c \approx 6.67\text{ ns}$, so the deck's "6.7 ns per 1 m" is the round-trip delay per metre of range, not the one-way travel time ($3.34\text{ ns} $).

**Point formation.** A return at $R = 20\text{ m}$, azimuth $\varphi = 30^\circ$, elevation $\theta = 0^\circ$:

$$
x = 20\cos 0^\circ \cos 30^\circ \approx 17.3\text{ m}, \quad y = 20\cos 0^\circ \sin 30^\circ = 10.0\text{ m}, \quad z = 20\sin 0^\circ = 0\text{ m}
$$

The same range at $\theta = 5^\circ$ gives $z = 20\sin 5^\circ \approx 1.74\text{ m}$, a point above the sensor plane.

## Practice Questions

**Q1.** State the pulsed time-of-flight range equation and explain the factor of 2.

> **Answer:** $R = c\,\Delta t / 2$. The measured delay $\Delta t$ covers the trip to the target and back, so the one-way range is half of $c\,\Delta t$.

**Q2.** Why does resolving range to a finer step demand finer timing, and what does that imply for the receiver?

> **Answer:** Range resolution follows time resolution, $\Delta R \approx c\,\Delta t_{\text{res}} / 2$, so a smaller range step needs a shorter timing step. The timing electronics and detector jitter must be well below that step, which favors fast photon-counting receivers such as SPAD and SiPM arrays.

**Q3.** Compare 905 nm and 1550 nm LiDAR on detector technology, eye-safety headroom, and cost, and say which application each suits.

> **Answer:** 905 nm uses silicon APD, SPAD, or SiPM detectors from a mature low-cost supply chain, but has a lower maximum permissible exposure and more ambient sunlight sensitivity, so it suits cost-driven passenger-car ADAS. 1550 nm uses InGaAs or coherent receivers, allows higher eye-safe transmit power and long range and FMCW, but costs more and is harder to manufacture, so it suits robotaxi and long-range highway systems that value range and velocity.

**Q4.** Why does the deck call beam steering "the hidden bottleneck"? Name two steering architectures and one tradeoff each.

> **Answer:** The hard part is often steering enough optical power over enough angles at enough speed, not timing the return. Spinning mechanical gives 360 degree coverage and high power but is large, has moving parts, and costs more. MEMS or hybrid solid-state is compact and easier to integrate but has a limited aperture and scan pattern.

**Q5.** Write the spherical-to-Cartesian conversion for a LiDAR return and list three reasons point clouds are harder to process than images.

> **Answer:** $x = R\cos\theta\cos\varphi$, $y = R\cos\theta\sin\varphi$, $z = R\sin\theta$. Point clouds are sparse and irregular rather than a grid, density falls with distance, and occlusion leaves missing surfaces. Different scan patterns across LiDAR models and weather or reflectivity effects also change the statistics.

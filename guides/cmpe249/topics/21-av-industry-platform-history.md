# AV Industry Platform History: Waymo, Apollo, Cruise, Ford/Argo, Uber, Aptiv, Aurora, Zoox

> **Final exam weight:** this topic is not named in the instructor's final-exam outline, so it carries no stated weight. It is kept for cumulative review.

## Overview

Over roughly fifteen years of autonomous vehicle (AV) development, major industry programs followed a clear pattern: heavily funded initiatives either survived by iterating hardware and adapting their business model, or scaled back and shut down when capital burn, regulatory scrutiny, and safety operations proved unsustainable.

**Waymo**, a continuation of Google's self-driving project, was officially established as a separate Alphabet company in 2016. Its hardware evolved from a 5th-generation platform built on the Jaguar I-PACE (29 cameras, 5 LiDAR units, 6 radar units) to a 6th-generation platform with 13 higher-resolution cameras, 4 LiDAR units, and 6 radar units, paired with a purpose-built all-electric robotaxi called the **Ojai**. **Baidu** took an open-ecosystem route, officially launching its **Apollo** open-source autonomous driving platform in April 2017 and later introducing the **Apollo RT6** as its next-generation robotaxi vehicle.

Several high-profile robotaxi efforts did not survive in their original form:

- **GM Cruise:** In December 2024, GM abruptly pulled funding for Cruise's autonomous ride-hailing business after spending roughly 9 billion USD and facing intense regulatory scrutiny following a severe late-2023 pedestrian incident, while also canceling the purpose-built **Cruise Origin** vehicle. GM absorbed Cruise LLC's software and technical teams into its internal engineering division to work on **Ultra Cruise**, a hands-free driving system using radar, camera, and LiDAR.
- **Ford / Argo AI / Latitude AI:** Volkswagen invested 2.6 billion USD in Argo AI in 2020 as part of an alliance with Ford, yet Ford and VW shut Argo AI down entirely in late 2022 after judging that profitable mass-market robotaxis were still years away. Ford redirected Argo's technology into **Latitude AI**, whose sole objective is building "hands-free, eyes-off" Level 3 automated driving systems for personally owned Ford vehicles rather than operating a commercial robotaxi service.
- **Uber (ATG and 2026 platform re-entry):** Following a 2018 fatal pedestrian crash in Tempe, Arizona, and heavy spending on its Advanced Technologies Group (ATG), Uber sold ATG to **Aurora Innovation** in late 2020. By 2026, Uber re-entered autonomous mobility through **Uber Autonomous Solutions** with an asset-light partnership model: signing multi-billion-dollar deals (including with NVIDIA and Rivian, alongside an existing Waymo partnership) to buy and deploy robotaxi fleets built by others rather than developing vehicle hardware in-house.

Three additional platforms highlight diverse engineering and commercial strategies:

- **Aptiv:** The latest incarnation of Delphi (GM's former automotive parts division), operating a self-driving ride-hailing fleet in Las Vegas since 2018 with Lyft. Its **nuTonomy** subsidiary collected the real-world driving data for the **nuScenes** dataset in Boston and Singapore, spanning both left-hand-drive and right-hand-drive traffic.
- **Aurora:** Focused on autonomous long-haul trucking rather than passenger robotaxis. After logging over 250,000 fully driverless miles in 2025, Aurora by 2026 is the only autonomous trucking company legally operating on public US highways without human safety drivers as it transitions from R&D to commercialization.
- **Zoox:** Distinguished by its corner-pod sensor architecture, where each corner pod contains **two separate LiDAR units** (one for surround view and one angled downward to cover blind spots near the wheels), supplemented by **long-wave infrared (LWIR) cameras** for detecting people and animals in low light, fog, or steam.

Across all eight programs, the overarching industry lesson is clear: by 2020, success depended less on any single superior algorithm and more on the full autonomy operational stack (sensors, data, maps, simulation, labeling, and safety operations). Even heavily funded programs such as Cruise, Argo AI, and Uber ATG scaled back or shut down when the combined capital, regulatory, and safety burden exceeded viable commercial timelines.

## Key Concepts

| Company / Platform | Key Engineering and Business Facts |
| :--- | :--- |
| **Waymo** | Continuation of Google's self-driving project; established as a separate Alphabet company in 2016. 6th-gen hardware reduced cameras from 29 (5th-gen Jaguar I-PACE) to 13 (17-megapixel imagers) and LiDAR units from 5 to 4, keeping radar at 6. Flagship 6th-gen vehicle is the **Ojai**, an all-electric glider built by **Zeekr** with sliding doors, flat floor, no B-pillar, low step-in height, and no steering wheel. |
| **Baidu Apollo** | Officially launched as an open-source autonomous driving platform in April 2017. **Apollo RT6** is Baidu's next-generation autonomous vehicle for self-driving taxi operations. |
| **GM Cruise** | GM pulled funding for Cruise's robotaxi business in December 2024 after spending roughly 9 billion USD and facing intense regulatory scrutiny after a severe late-2023 pedestrian incident; canceled the **Cruise Origin**. Absorbed Cruise LLC's software and technical teams into GM internal engineering for **Ultra Cruise** (radar, camera, LiDAR). |
| **Ford / Argo AI / Latitude AI** | VW invested 2.6 billion USD in Argo AI in 2020 within a Ford alliance; Ford and VW shut Argo AI down entirely in late 2022 because profitable mass-market robotaxis remained years away. Ford pivoted the technology to **Latitude AI**, focused solely on "hands-free, eyes-off" Level 3 driving for personally owned Ford cars. |
| **Uber (ATG and 2026 comeback)** | Sold its Advanced Technologies Group (ATG) to **Aurora Innovation** in late 2020 following a 2018 fatal pedestrian crash in Tempe, Arizona, and heavy spending. Returned by 2026 via **Uber Autonomous Solutions**, signing multi-billion-dollar deals (including with NVIDIA and Rivian, plus a Waymo partnership) to buy and deploy third-party robotaxi fleets rather than building hardware itself. |
| **Aptiv** | Latest incarnation of **Delphi** (GM's former automotive parts division). Operated a Las Vegas self-driving ride-hailing fleet since 2018 with **Lyft**. Its **nuTonomy** subsidiary collected the **nuScenes** dataset in Boston and Singapore (both left- and right-hand-drive traffic). |
| **Aurora** | Focuses on autonomous long-haul trucking. Logged over 250,000 fully driverless miles in 2025; by 2026, the only autonomous trucking company legally operating on public US highways without human safety drivers. |
| **Zoox** | Corner-pod sensor layout houses **two separate LiDAR units per corner pod** (one surround-view, one angled downward for near-wheel blind spots) plus **long-wave infrared (LWIR) cameras** to detect pedestrians and animals in low light, fog, or steam. |

- **Cross-Company Platform Lesson:**
  - By 2020, viable AV deployment depended less on one standout algorithm and more on the full operational autonomy stack: sensors, data pipelines, maps, simulation, labeling, and safety operations.
  - Well-funded programs (Cruise, Argo AI, Uber ATG) exited robotaxi development when capital burn, regulatory friction, and safety operations outpaced commercial returns.

## Worked Examples

### Example 1: Quantitative Sensor Consolidation in Waymo Gen 5 vs. Gen 6

Comparing Waymo's 5th-generation (Jaguar I-PACE) and 6th-generation (Ojai) sensor suites illustrates how higher-resolution imagers reduce sensor count and system cost without reducing coverage:

| Sensor Modality | Gen 5 Count | Gen 6 Count | Relative Change |
| :--- | :--- | :--- | :--- |
| Cameras | $29$ | $13$ (17 MP imagers) | $-55.2\%$ |
| LiDAR | $5$ | $4$ | $-20.0\%$ |
| Radar | $6$ | $6$ | $0.0\%$ |
| **Total Listed Units** | **$40$** | **$23$** | **$-42.5\%$** |

Specifically, the camera reduction fraction is:

$$
\frac{29 - 13}{29} = \frac{16}{29} \approx 55.2\%
$$

and the total reduction across cameras, LiDAR, and radar is:

$$
\frac{40 - 23}{40} = \frac{17}{40} = 42.5\%
$$

Consolidating hardware lowers bill-of-materials cost, simplifies extrinsic calibration, and reduces onboard sensor-ingestion bandwidth while preserving multi-modal redundancy across camera, LiDAR, and radar.

### Example 2: Strategic Pivots After Robotaxi Exits

| Program | Original Goal | Exit Trigger and Timing | Post-Exit Strategy |
| :--- | :--- | :--- | :--- |
| **GM Cruise** | Owned L4 commercial robotaxi fleet + Cruise Origin | ~9 billion USD burn + regulatory scrutiny after late-2023 pedestrian incident (Dec 2024) | Teams absorbed internally by GM for **Ultra Cruise** (consumer hands-free radar/camera/LiDAR system) |
| **Argo AI** | Commercial robotaxi stack backed by Ford + VW (2.6 billion USD VW investment in 2020) | Profitable mass-market robotaxis judged still years away (late 2022) | Technology redirected to **Latitude AI** for consumer **Level 3** ("hands-free, eyes-off") Ford vehicles |
| **Uber ATG** | In-house self-driving hardware + software stack | 2018 fatal pedestrian crash in Tempe, AZ + heavy R&D burn (sold to Aurora, late 2020) | Re-entered by 2026 via **Uber Autonomous Solutions**, partnering (NVIDIA, Rivian, Waymo) to deploy third-party fleets |

## Practice Questions

**Q1.** Compare the shutdowns of GM Cruise and Ford/VW's Argo AI in terms of timing, capital scale, and underlying commercial cause.

> **Answer:** Argo AI was shut down in late 2022 (after VW invested 2.6 billion USD in 2020) and GM pulled Cruise's robotaxi funding in December 2024 (after roughly 9 billion USD in spending and regulatory scrutiny following a severe late-2023 pedestrian incident). In both cases, backers concluded that profitable, mass-market commercial robotaxi deployment was not viable within an acceptable capital and regulatory timeline.

**Q2.** How did GM and Ford repurpose personnel and technology from Cruise and Argo AI, and how do Ultra Cruise and Latitude AI differ from the original robotaxi objectives?

> **Answer:** GM absorbed Cruise LLC's software and technical teams into its internal engineering division to build Ultra Cruise, a hands-free system using radar, camera, and LiDAR. Ford redirected Argo AI's technology into Latitude AI to build "hands-free, eyes-off" Level 3 automated driving systems for personally owned Ford cars. Both pivoted away from commercial robotaxi fleets toward consumer-owned vehicle automation.

**Q3.** Contrast Uber's original ATG autonomy strategy with its 2026 comeback through Uber Autonomous Solutions.

> **Answer:** Under ATG, Uber developed its own autonomous vehicle hardware and software stack in-house before selling ATG to Aurora Innovation in late 2020 following the 2018 Tempe, Arizona fatal pedestrian crash and heavy spending. By 2026, Uber Autonomous Solutions shifted to a fleet-partner model, signing multi-billion-dollar deals (including with NVIDIA and Rivian, alongside a Waymo partnership) to buy and deploy robotaxis built by third parties rather than developing hardware itself.

**Q4.** How do Zoox's sensor suite and Aurora's commercial domain each stand out among major AV platforms?

> **Answer:** Zoox mounts two separate LiDAR units in each corner pod (one for surround view and one angled downward for near-wheel blind spots) along with long-wave infrared cameras for detecting pedestrians and animals in low light, fog, or steam. Aurora differentiates commercially by targeting autonomous long-haul trucking rather than passenger robotaxis, logging over 250,000 fully driverless miles in 2025 and legally operating driverless trucks on public US highways by 2026.

**Q5.** What overarching platform lesson emerges from comparing surviving AV programs with exits like Cruise, Argo AI, and Uber ATG?

> **Answer:** By 2020, sustainable AV deployment depended less on any single superior algorithm and more on integrating the full operational autonomy stack (sensors, data, maps, simulation, labeling, and safety operations). Even heavily funded, technically strong programs exited when the combined capital, regulatory, and operational safety burden became unsustainable.

---

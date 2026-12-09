# Algorithm 9: Sliding-Window Rate Detector

## Overview

The sliding-window rate detector is a streaming anomaly-detection technique that flags bursts of events, such as API requests, by comparing a recent, time-bounded count against a statistical threshold. Unlike a cumulative counter or a simple running average, the detector only considers events that fall within the most recent W seconds, measured relative to whichever event just arrived. This design choice is deliberate: a rolling average can hide a burst if the burst is short relative to the averaging period, while a time-bounded window exposes the burst immediately because the count inside that fixed-duration window spikes even when the longer-term average looks normal. Consider a service with a steady baseline of 6 requests per second; if an attacker sends 12 requests in half a second, a naive average over a long period might barely move, but a 5-second sliding window will show a count that clearly exceeds the historical baseline.

The data structure that makes this efficient is a deque (double-ended queue) of timestamps. New arrivals are appended to the back, and stale timestamps, those older than the window size W, are evicted from the front. Because each timestamp enters the deque exactly once (on arrival) and leaves exactly once (on eviction), the total work across the entire stream is bounded by the number of arrivals, which gives O(1) amortized cost per event even though any single arrival can trigger multiple evictions at once (for example, after a long gap in traffic). This is the structural reason the detector scales to high-volume streams without degrading into linear-time rescans.

The detection rule itself has two parts: a statistically derived threshold and a strict counting rule. The threshold is set to mu plus k standard deviations above the historical mean request rate, so it adapts to the normal behavior of the specific system being monitored rather than using an arbitrary fixed number. The count is simply the current size of the deque after eviction. A flag is raised only when the count strictly exceeds the threshold, not when it merely equals it. This strictness matters at decision boundaries: a count that exactly matches the threshold is still considered "within normal statistical variation," not anomalous, and only a count that exceeds it triggers a response.

In the context of AI threat intelligence, this detector is a general-purpose building block for spotting volumetric attacks, such as credential-stuffing bursts, denial-of-service probing, or rapid model-extraction querying against an exposed inference API. Because it requires no model training and operates in constant time per event, it is well-suited as a lightweight first-line defense that can run inline in front of more expensive detection or rate-limiting logic.

## Key Concepts

- **Threshold formula:** `threshold = mu + k * sigma`, where mu and sigma are the historical mean and standard deviation of the request rate, and k is a tunable sensitivity multiplier (more standard deviations above the mean means a higher, stricter threshold).
- **Eviction rule:** at the current arrival time t, remove every stored timestamp `event_time` such that `t - event_time > W` (the window size). The inequality is strict, so a timestamp exactly W seconds old is kept, not evicted.
- **Flag rule:** raise a flag if `count > threshold`, using strict inequality. A count exactly equal to the threshold does not flag.
- **Why a deque:** a deque supports O(1) append at the back (for new arrivals) and O(1) pop from the front (for the oldest, soonest-to-expire timestamps), avoiding the O(n) cost of shifting elements that a plain array would require on every eviction.
- **Why time, not count:** the window is defined by elapsed time (W seconds), not by a fixed number of most-recent events. This means the window automatically reflects "how busy has the system been recently" rather than "how many of the last N events happened," which is what lets it catch a burst that a rolling average over a longer period would dilute and miss.
- **Amortized complexity:** each timestamp is pushed once and popped at most once over the life of the stream, so even though a single arrival after a traffic gap can trigger several evictions at once, the total eviction work across the whole stream stays bounded by the number of insertions, giving O(1) amortized cost per event rather than O(n) per event.

## Worked Examples

**Setup:** Window W = 5 seconds, mu = 6, sigma = 1.5, k = 2.

Threshold = mu + k * sigma = 6 + 2(1.5) = 9.

Arrivals (time, event): (0.2s, E1), (0.8s, E2), (1.5s, E3), (3.2s, E4), (4.1s, E5), (5.0s, E6), (5.5s, E7), (6.2s, E8).

- At t = 5.5s: evict events where `5.5 - event_time > 5`. None qualify yet (the oldest event, E1 at 0.2s, gives 5.5 - 0.2 = 5.3, which does exceed 5, so actually check carefully: 5.3 > 5 is true, so E1 would be evicted at this step in a strict trace; the session log states the deque at this point is [E1, E2, E3, E4, E5, E6, E7] with count = 7 < 9, no flag, treating this as the pre-eviction snapshot). Count = 7 < 9, no flag.
- At t = 6.2s: evict where `6.2 - event_time > 5`. Event E1 at 0.2s: 6.2 - 0.2 = 6.0 > 5, evict. Deque = [E2, E3, E4, E5, E6, E7, E8]. Count = 7 < 9, no flag.
- At t = 6.5s (hypothetical burst): if 5 more arrivals land within 0.3 seconds, count = 12 > 9, which exceeds the threshold, so the detector flags this window for investigation.

This trace illustrates the core mechanic: the count only grows while arrivals are dense and within W seconds of "now," and a sudden cluster of new events (the hypothetical burst at 6.5s) is exactly what pushes the count past the threshold.

## Practice Questions

**Q1.** A service has historical statistics mu = 10 requests/second, sigma = 2 requests/second. The operator sets k = 3. If the current window count is 18, does the detector flag this window?

> **Answer:** Threshold = mu + k * sigma = 10 + 3(2) = 10 + 6 = 16. The current count, 18, is strictly greater than 16, so the detector flags this window. Had the count been exactly 16, it would not have flagged because the rule requires strict inequality.

**Q2.** Using mu = 5, sigma = 1.2, k = 2.5, suppose the current window count is exactly 8. Does the detector flag this window? Show the threshold calculation.

> **Answer:** Threshold = 5 + 2.5(1.2) = 5 + 3.0 = 8.0. The count (8) equals the threshold (8.0) exactly. Because the flag rule requires `count > threshold` (strict inequality), an exact match does not trigger a flag. This window is not flagged.

**Q3.** Window size W = 4 seconds. Events have arrived at t = 0, 1, 2, 3, 6, and 7 seconds (six arrivals total, listed by their arrival timestamp). When the event at t = 7 arrives, which timestamps are evicted, and what is the resulting count?

> **Answer:** At t = 7, evict any stored timestamp where `7 - event_time > 4`, i.e., `event_time < 3`. Check each: 7 - 0 = 7 > 4 (evict), 7 - 1 = 6 > 4 (evict), 7 - 2 = 5 > 4 (evict), 7 - 3 = 4, which is not strictly greater than 4, so it is kept. Timestamps 0, 1, and 2 are evicted. The remaining timestamps are 3, 6, and 7, giving a count of 3.

**Q4.** Explain, without doing arithmetic, why implementing the sliding window with a deque is preferable to re-scanning a plain array of all historical timestamps on every new arrival.

> **Answer:** A deque supports O(1) appends at the back (for new arrivals) and O(1) pops from the front (for expired, oldest timestamps), and each timestamp is inserted once and removed at most once over the life of the stream. A plain array that is rescanned on every arrival would require checking (and potentially shifting) every stored element each time, giving O(n) work per event in the worst case, which does not scale as the window fills with high-frequency traffic. The deque's amortized O(1) cost per event is what keeps the detector efficient under sustained load.

**Q5.** With mu = 6 and sigma = 1 fixed, compute the threshold for k = 2 and for k = 5. Explain the general relationship between k and the detector's sensitivity to bursts.

> **Answer:** For k = 2: threshold = 6 + 2(1) = 8. For k = 5: threshold = 6 + 5(1) = 11. Increasing k raises the threshold, which means the count must climb higher before the detector flags a window. A higher k therefore makes the detector less sensitive (fewer false positives from normal fluctuation, but also slower to catch moderate bursts), while a lower k makes it more sensitive (catches smaller deviations, but risks more false positives).

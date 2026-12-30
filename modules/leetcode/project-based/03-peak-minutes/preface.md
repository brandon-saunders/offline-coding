# Preface: 3. Peak Minutes

> **Topic:** `intervals` · **Difficulty:** Medium · **Core Pattern:** Sweep line

---

## 1. Prerequisites & Core Concepts

An event marks a change in a count. The distance between two consecutive event times is the duration of a constant count.

## 2. Problem Reframing

How long does the count stay fixed between successive arrivals and departures?

## 3. Problem Signals & Pattern Recognition

The number of recorded boundaries is small compared with the time range. A sparse table of changes captures every transition.

## 4. The Trap: Why the Obvious Approach Fails

Counting active slots at every minute costs O(nT) for a time range T. Even a dense difference array may need a billion entries.

## 5. Core Intuition & Invariant

Before applying the change at time t, the active count describes exactly the span from the previous boundary to t. The stored duration covers every earlier span tied for the greatest count seen so far.

## 6. Visual Dry Run

`[0,1): 1` → `[1,2): 2` → `[2,3): 1` → `[3,5): 2`. The two highest spans have widths 1 and 2.

## 7. Implementation Blueprint

Combine starts and ends at each minute as signed changes. In increasing time order, score the preceding span. Reset its accumulated duration on a higher peak and add its width on a positive tie. Then apply the change.

## 8. Edge Cases & Common Pitfalls

Events at the same time have zero time between them. An idle gap contributes nothing, even before the first arrival.

## 9. Related Problems in This Repo

- Lit Minutes (`run pb 44`)
- Show Slots (`run pb 43`)

## 10. Recall Check (For Future Review)

Why score a span before applying the next change? What happens to the old duration when a larger peak arrives?

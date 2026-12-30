# Preface: 11. Quiet Span

> **Topic:** `sliding-window` · **Difficulty:** Medium · **Core Pattern:** Variable window

---

## 1. Prerequisites & Core Concepts

Track the number of noisy samples.

## 2. Problem Reframing

What changes when the left edge passes a zero?

## 3. Problem Signals & Pattern Recognition

Extending a segment cannot reduce its noise count.

## 4. The Trap: Why the Obvious Approach Fails

One noisy sample can force removal of several leading zeros. A single shrink may leave the window invalid.

## 5. Core Intuition & Invariant

Track the number of noisy samples. Advance the left edge only while over budget, leaving the longest legal suffix at each right edge.

## 6. Visual Dry Run

Only the middle sample is noisy, so all three fit.

## 7. Implementation Blueprint

Increment the noise count on entry. While it exceeds k, subtract the outgoing contribution and advance left. Measure the remaining width.

## 8. Edge Cases & Common Pitfalls

For `[1, 0], 0` the answer is `1`.

## 9. Related Problems in This Repo

- Warm Window (`run pb 12`)
- Full Palette (`run pb 13`)

## 10. Recall Check (For Future Review)

Can a legal window ever need to shrink?

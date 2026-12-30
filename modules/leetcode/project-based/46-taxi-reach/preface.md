# Preface: 46. Taxi Reach

> **Topic:** `math-and-geometry` · **Difficulty:** Medium · **Core Pattern:** Signed projections

---

## 1. Prerequisites & Core Concepts

For any pair either the sum or difference of their coordinate changes attains the Manhattan distance in absolute value.

## 2. Problem Reframing

How can you remove absolute values using signed sums?

## 3. Problem Signals & Pattern Recognition

Absolute differences allow each direction to choose a sign independently.

## 4. The Trap: Why the Obvious Approach Fails

The minimum x and minimum y may occur at different stops. Bounding-box corners may be absent.

## 5. Core Intuition & Invariant

For any pair either the sum or difference of their coordinate changes attains the Manhattan distance in absolute value. Compare the ranges of x+y and x−y.

## 6. Visual Dry Run

The horizontal change is 2 and the vertical change is 1.

## 7. Implementation Blueprint

For each sign scan the stops for the minimum and maximum of x plus signed y. Keep the larger spread.

## 8. Edge Cases & Common Pitfalls

For `[[1, 1]]` the answer is `0`.

## 9. Related Problems in This Repo

- Tile Cuts (`run pb 45`)
- Signal Spacing (`run pb 21`)

## 10. Recall Check (For Future Review)

Why are two projections sufficient?

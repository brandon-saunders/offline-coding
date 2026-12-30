# Preface: 19. Crate Limit

> **Topic:** `binary-search` · **Difficulty:** Medium · **Core Pattern:** Capacity feasibility

---

## 1. Prerequisites & Core Concepts

Fill each trip as far as possible.

## 2. Problem Reframing

If a capacity works, what about a larger one?

## 3. Problem Signals & Pattern Recognition

Feasibility changes just once as capacity increases.

## 4. The Trap: Why the Obvious Approach Fails

An average load is only a lower bound. Crates cannot be split.

## 5. Core Intuition & Invariant

Fill each trip as far as possible. No other first trip can cover more crates. Repeat on the remainder and binary search the first capacity needing at most k trips.

## 6. Visual Dry Run

A capacity of 3 allows loads [3] and [1,2]. The first crate rules out anything smaller.

## 7. Implementation Blueprint

Search between the heaviest crate and total weight. Simulate trips at each midpoint and keep the feasible half including the midpoint when possible.

## 8. Edge Cases & Common Pitfalls

For `[4, 3], 1` the answer is `7`.

## 9. Related Problems in This Repo

- Last Beacon (`run pb 20`)
- Signal Spacing (`run pb 21`)

## 10. Recall Check (For Future Review)

Why can a trip take every crate that still fits?

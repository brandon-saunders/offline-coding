# Preface: 50. Queue Peak

> **Topic:** `design` · **Difficulty:** Easy · **Core Pattern:** Queue size

---

## 1. Prerequisites & Core Concepts

Track a nonnegative balance and the highest balance reached.

## 2. Problem Reframing

Which events change the number waiting?

## 3. Problem Signals & Pattern Recognition

An unused service cannot reduce the number of future arrivals.

## 4. The Trap: Why the Obvious Approach Fails

A service during an empty period cannot be saved to serve a future arrival.

## 5. Core Intuition & Invariant

Track a nonnegative balance and the highest balance reached. Visitor identities never affect a count.

## 6. Visual Dry Run

The initial service is unused. Two arrivals raise the count to 2 before the last service.

## 7. Implementation Blueprint

Increase the count on arrival. Decrease it on service with a floor at zero. Track the largest value seen.

## 8. Edge Cases & Common Pitfalls

For `'ss'` the answer is `0`.

## 9. Related Problems in This Repo

- Cache Misses (`run pb 49`)
- Relay Depth (`run pb 18`)

## 10. Recall Check (For Future Review)

Why must the count stay nonnegative?

# Preface: 21. Signal Spacing

> **Topic:** `binary-search` · **Difficulty:** Hard · **Core Pattern:** Distance feasibility

---

## 1. Prerequisites & Core Concepts

For a trial gap always take the earliest feasible next position.

## 2. Problem Reframing

Does a smaller gap ever make placement harder?

## 3. Problem Signals & Pattern Recognition

Increasing the required gap can only reduce the number of sensors that fit.

## 4. The Trap: Why the Obvious Approach Fails

A repeated position is still a separate entry. The answer may be zero and the upper midpoint must advance.

## 5. Core Intuition & Invariant

For a trial gap always take the earliest feasible next position. By induction each choice leaves at least as much room as any alternative. Search for the greatest feasible gap.

## 6. Visual Dry Run

The endpoints 0 and 9 give a gap of 9.

## 7. Implementation Blueprint

Sort positions. Search from zero to the full span. Count greedy placements for the upper midpoint and keep that gap if the count reaches k.

## 8. Edge Cases & Common Pitfalls

For `[1, 1, 4], 3` the answer is `0`.

## 9. Related Problems in This Repo

- Crate Limit (`run pb 19`)
- Last Beacon (`run pb 20`)

## 10. Recall Check (For Future Review)

Why take the earliest available position?

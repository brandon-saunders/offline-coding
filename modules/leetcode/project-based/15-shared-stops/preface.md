# Preface: 15. Shared Stops

> **Topic:** `two-pointers` · **Difficulty:** Easy · **Core Pattern:** Sorted merge

---

## 1. Prerequisites & Core Concepts

Advance the smaller cursor because its value cannot appear later on the other route.

## 2. Problem Reframing

Can the smaller stop appear later on the other route?

## 3. Problem Signals & Pattern Recognition

Both routes have the same ordering guarantee.

## 4. The Trap: Why the Obvious Approach Fails

Advancing both cursors on a mismatch can skip a future match.

## 5. Core Intuition & Invariant

Advance the smaller cursor because its value cannot appear later on the other route. Count a match only once per distinct value.

## 6. Visual Dry Run

Stop 1 occurs twice on the first route but contributes one shared stop.

## 7. Implementation Blueprint

Use one index per route. Move the smaller one, or both on a match. Save the last counted stop.

## 8. Edge Cases & Common Pitfalls

For `[], [1]` the answer is `0`.

## 9. Related Problems in This Repo

- Dock Pairs (`run pb 14`)
- Stock Gap (`run pb 10`)

## 10. Recall Check (For Future Review)

How do repeated equal stops affect the count?

# Preface: 20. Last Beacon

> **Topic:** `binary-search` · **Difficulty:** Easy · **Core Pattern:** Upper bound

---

## 1. Prerequisites & Core Concepts

Find the first position strictly beyond range.

## 2. Problem Reframing

Which values belong to the left of the search boundary?

## 3. Problem Signals & Pattern Recognition

The predicate reading ≤ k goes from true to false at most once.

## 4. The Trap: Why the Obvious Approach Fails

Searching for an exact match fails when k falls between readings.

## 5. Core Intuition & Invariant

Find the first position strictly beyond range. Its predecessor is the last reachable index.

## 6. Visual Dry Run

Both 2s are reachable and 5 is too far. The second 2 has index 1.

## 7. Implementation Blueprint

Use bisect_right to find the insertion point after equal readings. Subtract one even when the insertion point is zero.

## 8. Edge Cases & Common Pitfalls

For `[4], 1` the answer is `-1`.

## 9. Related Problems in This Repo

- Crate Limit (`run pb 19`)
- Signal Spacing (`run pb 21`)

## 10. Recall Check (For Future Review)

What happens if every beacon is in range?

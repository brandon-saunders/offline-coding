# Preface: 25. Busy Floor

> **Topic:** `trees` · **Difficulty:** Medium · **Core Pattern:** Level histogram

---

## 1. Prerequisites & Core Concepts

Append child depths in input order, then count how often each depth occurs.

## 2. Problem Reframing

How can node counts be grouped by depth?

## 3. Problem Signals & Pattern Recognition

All departments on a floor share a depth, regardless of their branch.

## 4. The Trap: Why the Obvious Approach Fails

The last node need not be deepest. A chain has equal occupancy on every floor.

## 5. Core Intuition & Invariant

Append child depths in input order, then count how often each depth occurs. Compare tied counts by smaller depth.

## 6. Visual Dry Run

Two siblings occupy floor 1, twice the occupancy of floor 0.

## 7. Implementation Blueprint

Build a depth list, then a histogram indexed by depth. Find the first index of the maximum count.

## 8. Edge Cases & Common Pitfalls

For `[0, 1]` the answer is `0`.

## 9. Related Problems in This Repo

- Tower Height (`run pb 24`)
- Leaf Load (`run pb 26`)

## 10. Recall Check (For Future Review)

Which floor wins a chain of ties?

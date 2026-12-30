# Preface: 37. Panel Plans

> **Topic:** `1d-dp` · **Difficulty:** Easy · **Core Pattern:** Last piece recurrence

---

## 1. Prerequisites & Core Concepts

Classify layouts by the final panel.

## 2. Problem Reframing

What lengths are possible for the last panel?

## 3. Problem Signals & Pattern Recognition

The last tile determines the remaining length to solve.

## 4. The Trap: Why the Obvious Approach Fails

A zero-length remainder contributes one valid finish. A negative remainder contributes none.

## 5. Core Intuition & Invariant

Classify layouts by the final panel. Removing it gives an arbitrary layout of the remaining length, and the two classes are disjoint.

## 6. Visual Dry Run

Choose one long panel or three short panels.

## 7. Implementation Blueprint

Start the table with one empty layout. Append the previous count plus the count three positions back when that index exists.

## 8. Edge Cases & Common Pitfalls

For `0` the answer is `1`.

## 9. Related Problems in This Repo

- Shift Pay (`run pb 38`)
- Safe Codes (`run pb 32`)

## 10. Recall Check (For Future Review)

Why is an empty layout counted once?

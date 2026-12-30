# Preface: 31. Kit Count

> **Topic:** `backtracking` · **Difficulty:** Medium · **Core Pattern:** Include or skip

---

## 1. Prerequisites & Core Concepts

Branch on taking or skipping each index.

## 2. Problem Reframing

How many choices does each index offer?

## 3. Problem Signals & Pattern Recognition

The small item limit permits a binary decision per index.

## 4. The Trap: Why the Obvious Approach Fails

Stopping at a remaining budget of zero ignores later zero-weight parts.

## 5. Core Intuition & Invariant

Branch on taking or skipping each index. Every selection follows one unique path to a leaf. Prune a negative remaining budget.

## 6. Visual Dry Run

Use either both unit parts or the part weighing 2.

## 7. Implementation Blueprint

Use a recursive function of index and remaining weight. Add the results of both branches. At the end return one exactly when the remainder is zero.

## 8. Edge Cases & Common Pitfalls

For `[], 0` the answer is `1`.

## 9. Related Problems in This Repo

- Safe Codes (`run pb 32`)
- Stamp Cost (`run pb 39`)

## 10. Recall Check (For Future Review)

What happens when a weight is zero?

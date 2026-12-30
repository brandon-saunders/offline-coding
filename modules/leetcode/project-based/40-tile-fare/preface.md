# Preface: 40. Tile Fare

> **Topic:** `2d-dp` · **Difficulty:** Medium · **Core Pattern:** Rolling path costs

---

## 1. Prerequisites & Core Concepts

Sweep row by row.

## 2. Problem Reframing

Where could you have been before reaching a tile?

## 3. Problem Signals & Pattern Recognition

Every permitted move increases the row or column index.

## 4. The Trap: Why the Obvious Approach Fails

Treat missing neighbors as unreachable so a route cannot start midway along an edge.

## 5. Core Intuition & Invariant

Sweep row by row. The current entry still holds the cost from above, while the previous entry holds the cost from the left. Take the cheaper and add the fare.

## 6. Visual Dry Run

Going down then right costs 1 + 1 + 2. Right then down costs 6.

## 7. Implementation Blueprint

Use one array of column costs. Seed the first position with zero and others with infinity. Sweep left to right adding each fare to the cheaper predecessor.

## 8. Edge Cases & Common Pitfalls

For `[[7]]` the answer is `7`.

## 9. Related Problems in This Repo

- Dark Square (`run pb 41`)
- Sync Length (`run pb 42`)

## 10. Recall Check (For Future Review)

Why can the previous row be overwritten?

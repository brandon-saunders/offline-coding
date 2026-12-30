# Preface: 12. Warm Window

> **Topic:** `sliding-window` · **Difficulty:** Easy · **Core Pattern:** Rolling sum

---

## 1. Prerequisites & Core Concepts

Subtract the outgoing reading and add the incoming one.

## 2. Problem Reframing

What leaves and enters when the start moves by one?

## 3. Problem Signals & Pattern Recognition

Consecutive candidates share every reading except one.

## 4. The Trap: Why the Obvious Approach Fails

Recomputing each sum takes O(nk) time. A greater-or-equal comparison favors later starts.

## 5. Core Intuition & Invariant

Subtract the outgoing reading and add the incoming one. Update the winning index only on a strictly larger sum.

## 6. Visual Dry Run

Both windows total 4. Index 0 wins the tie.

## 7. Implementation Blueprint

Sum the first k entries. Slide the window by one and compare each total with the best so far.

## 8. Edge Cases & Common Pitfalls

For `[1, 4], 1` the answer is `1`.

## 9. Related Problems in This Repo

- Quiet Span (`run pb 11`)
- Full Palette (`run pb 13`)

## 10. Recall Check (For Future Review)

Which comparison keeps the earliest winner?

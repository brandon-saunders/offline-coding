# Preface: 39. Stamp Cost

> **Topic:** `1d-dp` · **Difficulty:** Medium · **Core Pattern:** Unbounded minimum

---

## 1. Prerequisites & Core Concepts

For every amount, try each possible last stamp.

## 2. Problem Reframing

Which amount remains after taking the last stamp?

## 3. Problem Signals & Pattern Recognition

The target is small enough to index a table even when the number of choices is large.

## 4. The Trap: Why the Obvious Approach Fails

Greedily using a largest stamp can leave an unreachable remainder. Zero costs no stamps.

## 5. Core Intuition & Invariant

For every amount, try each possible last stamp. Positive values guarantee a smaller already solved remainder.

## 6. Visual Dry Run

Two 3s pay 6. No single stamp covers it.

## 7. Implementation Blueprint

Drop oversized stamps and collapse duplicates. Seed amount zero with cost zero. Fill increasing subtotals and translate the unreachable sentinel to -1.

## 8. Edge Cases & Common Pitfalls

For `[2], 3` the answer is `-1`.

## 9. Related Problems in This Repo

- Kit Count (`run pb 31`)
- Shift Pay (`run pb 38`)

## 10. Recall Check (For Future Review)

How do you represent an impossible subtotal?

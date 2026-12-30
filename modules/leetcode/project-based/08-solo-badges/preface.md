# Preface: 8. Solo Badges

> **Topic:** `arrays-and-hashing` · **Difficulty:** Easy · **Core Pattern:** Frequency table

---

## 1. Prerequisites & Core Concepts

Keep a count per badge.

## 2. Problem Reframing

Which count distinguishes a single scan from a repeat?

## 3. Problem Signals & Pattern Recognition

Every repeat changes the status of a single ID.

## 4. The Trap: Why the Obvious Approach Fails

Counting each badge by rescanning the log takes quadratic time. A third scan still disqualifies a badge.

## 5. Core Intuition & Invariant

Keep a count per badge. A badge is eligible only when its final count is one.

## 6. Visual Dry Run

Badge 2 appears twice. Only badge 3 qualifies.

## 7. Implementation Blueprint

Build a Counter from the log. Iterate over its values and count the ones.

## 8. Edge Cases & Common Pitfalls

For `[4, 5]` the answer is `2`.

## 9. Related Problems in This Repo

- Late Echo (`run pb 9`)
- Stock Gap (`run pb 10`)

## 10. Recall Check (For Future Review)

When does a badge stop qualifying?

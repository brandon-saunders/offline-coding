# Preface: 47. Switch Cost

> **Topic:** `bit-manipulation` · **Difficulty:** Easy · **Core Pattern:** XOR population count

---

## 1. Prerequisites & Core Concepts

XOR produces a one precisely at each differing position.

## 2. Problem Reframing

Which mask marks exactly the switches that differ?

## 3. Problem Signals & Pattern Recognition

Each position can be corrected independently.

## 4. The Trap: Why the Obvious Approach Fails

Integer subtraction allows borrowing across bits. Each switch operates independently.

## 5. Core Intuition & Invariant

XOR produces a one precisely at each differing position. Every such bit must flip once, and flipping each once suffices.

## 6. Visual Dry Run

011 and 101 differ at the two leftmost positions.

## 7. Implementation Blueprint

Form the exclusive-or mask, then call bit_count on the result.

## 8. Edge Cases & Common Pitfalls

For `0, 0` the answer is `0`.

## 9. Related Problems in This Repo

- Odd Lights (`run pb 48`)
- Safe Codes (`run pb 32`)

## 10. Recall Check (For Future Review)

Does a leading zero cost anything?

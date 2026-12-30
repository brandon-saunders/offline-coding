# Preface: 30. Cooling Rack

> **Topic:** `heap-and-priority-queue` · **Difficulty:** Medium · **Core Pattern:** Max heap

---

## 1. Prerequisites & Core Concepts

Negate the readings to expose a maximum at the heap root.

## 2. Problem Reframing

Which rack entry changes after a round?

## 3. Problem Signals & Pattern Recognition

Only one element changes each round but its rank may change completely.

## 4. The Trap: Why the Obvious Approach Fails

Floor division of a negative odd number rounds in the wrong direction. Restore the sign before halving.

## 5. Core Intuition & Invariant

Negate the readings to expose a maximum at the heap root. Replace the root with the negated cooled value each round.

## 6. Visual Dry Run

8 drops to 4 and then 2. The untouched 3 brings the total to 5.

## 7. Implementation Blueprint

Heapify the negatives. Replace the first entry with the negative of its halved original value. Negate the final sum.

## 8. Edge Cases & Common Pitfalls

For `[5], 0` the answer is `5`.

## 9. Related Problems in This Repo

- Splice Bill (`run pb 29`)
- Toll Route (`run pb 36`)

## 10. Recall Check (For Future Review)

How does odd rounding interact with negative keys?

# Preface: 18. Relay Depth

> **Topic:** `stack` · **Difficulty:** Easy · **Core Pattern:** Stack depth

---

## 1. Prerequisites & Core Concepts

Only the stack size affects the answer.

## 2. Problem Reframing

What information about open relays is actually needed?

## 3. Problem Signals & Pattern Recognition

Open relays are interchangeable when measuring peak usage.

## 4. The Trap: Why the Obvious Approach Fails

The final balance is always zero. Record the maximum during the scan.

## 5. Core Intuition & Invariant

Only the stack size affects the answer. An opening adds one and a closing subtracts one.

## 6. Visual Dry Run

Depths are 1, 2, 1, 0. The peak is 2.

## 7. Implementation Blueprint

Start both counters at zero. Update depth on each symbol and record its maximum.

## 8. Edge Cases & Common Pitfalls

For `'udud'` the answer is `1`.

## 9. Related Problems in This Repo

- Echo Fold (`run pb 16`)
- Queue Peak (`run pb 50`)

## 10. Recall Check (For Future Review)

Which event can set a new peak?

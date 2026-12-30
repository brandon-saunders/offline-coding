# Preface: 9. Late Echo

> **Topic:** `arrays-and-hashing` · **Difficulty:** Easy · **Core Pattern:** First occurrence

---

## 1. Prerequisites & Core Concepts

Record only the first tick for each value.

## 2. Problem Reframing

Which earlier occurrence gives the largest gap?

## 3. Problem Signals & Pattern Recognition

The solution needs two positions of the same value, potentially far apart.

## 4. The Trap: Why the Obvious Approach Fails

Overwriting a tick after every match loses the longest gap when a value appears three times.

## 5. Core Intuition & Invariant

Record only the first tick for each value. For any later tick that first tick gives the largest possible gap.

## 6. Visual Dry Run

The two 3s occur at ticks 0 and 2. Their separation is 2.

## 7. Implementation Blueprint

Use setdefault to retain the earliest index. Compare the running best with the distance from that index on every visit.

## 8. Edge Cases & Common Pitfalls

For `[1, 2]` the answer is `0`.

## 9. Related Problems in This Repo

- Solo Badges (`run pb 8`)
- Next Surge (`run pb 17`)

## 10. Recall Check (For Future Review)

Why is the first tick permanent?

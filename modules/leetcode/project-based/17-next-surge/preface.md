# Preface: 17. Next Surge

> **Topic:** `stack` · **Difficulty:** Medium · **Core Pattern:** Monotone stack

---

## 1. Prerequisites & Core Concepts

Keep unresolved indices in nonincreasing value order.

## 2. Problem Reframing

Which earlier readings can the current sample resolve?

## 3. Problem Signals & Pattern Recognition

Many positions may be resolved by one large reading.

## 4. The Trap: Why the Obvious Approach Fails

Popping equal readings would report a tie as a surge.

## 5. Core Intuition & Invariant

Keep unresolved indices in nonincreasing value order. Each popped index sees its first higher value now.

## 6. Visual Dry Run

The two 2s both wait for 3, at distances 2 and 1.

## 7. Implementation Blueprint

Initialize zero distances. Pop smaller pending readings, filling their distances with the index difference, then push the current position.

## 8. Edge Cases & Common Pitfalls

For `[3, 1]` the answer is `[0, 0]`.

## 9. Related Problems in This Repo

- Echo Fold (`run pb 16`)
- Late Echo (`run pb 9`)

## 10. Recall Check (For Future Review)

Why store positions instead of just values?

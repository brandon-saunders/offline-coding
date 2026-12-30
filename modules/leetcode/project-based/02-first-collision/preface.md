# Preface: 2. First Collision

> **Topic:** `intervals` · **Difficulty:** Easy · **Core Pattern:** Sorted intervals

---

## 1. Prerequisites & Core Concepts

Two half-open intervals with equal end and start times share no minute. Sorting pairs compares the start first.

## 2. Problem Reframing

At what kind of boundary can the active count first rise to two?

## 3. Problem Signals & Pattern Recognition

Only the first conflict matters. After finding one in chronological order, later intervals cannot improve the answer.

## 4. The Trap: Why the Obvious Approach Fails

Checking every pair and minimizing the later start costs O(n²). Returning on the first conflict in input order can miss an earlier collision.

## 5. Core Intuition & Invariant

Before the first collision, all processed slots are disjoint. Their ends increase, so the latest end is the only one that could reach the next start.

## 6. Visual Dry Run

`[4,7), [1,5)` → sort → `[1,5), [4,7)` → store end 5 → start 4 is earlier than 5 → return 4.

## 7. Implementation Blueprint

Sort by start. Keep the last end, initially zero. Return the first start strictly below that end. Otherwise replace the end and continue. If the scan finishes, return `-1`.

## 8. Edge Cases & Common Pitfalls

Use a strict comparison. Two copies of the same positive-length interval collide at their start, including minute zero.

## 9. Related Problems in This Repo

- Show Slots (`run pb 43`)
- Lit Minutes (`run pb 44`)

## 10. Recall Check (For Future Review)

Why can the scan forget earlier ends? Why would processing in input order change the answer?

# Preface: 49. Cache Misses

> **Topic:** `design` · **Difficulty:** Medium · **Core Pattern:** Recency order

---

## 1. Prerequisites & Core Concepts

Store one ordered entry per resident.

## 2. Problem Reframing

What changes on a hit even if the cache stays full?

## 3. Problem Signals & Pattern Recognition

Efficient eviction needs both membership checks and an ordering by last use.

## 4. The Trap: Why the Obvious Approach Fails

Evicting in insertion order ignores hits. Capacity zero immediately removes every insertion.

## 5. Core Intuition & Invariant

Store one ordered entry per resident. Move hits to the newest end and remove the oldest entry after any overflow.

## 6. Visual Dry Run

The first two requests miss. The third finds 1 still resident.

## 7. Implementation Blueprint

Use an ordered dictionary. Move hits to the back, insert misses there and pop the oldest key when above capacity.

## 8. Edge Cases & Common Pitfalls

For `[1], 0` the answer is `1`.

## 9. Related Problems in This Repo

- Queue Peak (`run pb 50`)
- Solo Badges (`run pb 8`)

## 10. Recall Check (For Future Review)

How do you handle capacity zero?

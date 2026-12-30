# Preface: 29. Splice Bill

> **Topic:** `heap-and-priority-queue` · **Difficulty:** Medium · **Core Pattern:** Optimal merging

---

## 1. Prerequisites & Core Concepts

In the merge tree each length contributes once per ancestor.

## 2. Problem Reframing

Which reels should participate in the most merges?

## 3. Problem Signals & Pattern Recognition

Every operation removes two lengths and returns one updated candidate.

## 4. The Trap: Why the Obvious Approach Fails

Combining the largest first repeatedly charges for the most expensive lengths. A lone reel is already complete.

## 5. Core Intuition & Invariant

In the merge tree each length contributes once per ancestor. Two smallest lengths can occupy deepest sibling positions by exchanging them with heavier leaves. Merge those siblings and repeat.

## 6. Visual Dry Run

Join 1 and 2 for 3. Joining the two 3s costs 6 more.

## 7. Implementation Blueprint

Heapify the lengths. Pop two minima, add their sum to the bill and push that sum back. Stop when a pair is unavailable.

## 8. Edge Cases & Common Pitfalls

For `[4]` the answer is `0`.

## 9. Related Problems in This Repo

- Cooling Rack (`run pb 30`)
- Cable Budget (`run pb 35`)

## 10. Recall Check (For Future Review)

Why can two siblings be replaced by their parent?

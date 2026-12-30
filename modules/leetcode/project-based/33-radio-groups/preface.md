# Preface: 33. Radio Groups

> **Topic:** `graphs` · **Difficulty:** Medium · **Core Pattern:** Component traversal

---

## 1. Prerequisites & Core Concepts

Start a traversal at every still unseen radio.

## 2. Problem Reframing

How much of a network does one traversal discover?

## 3. Problem Signals & Pattern Recognition

The question asks about mutual reachability, independent of path length.

## 4. The Trap: Why the Obvious Approach Fails

Iterating only over edge endpoints omits isolated radios. Mark nodes before pushing them.

## 5. Core Intuition & Invariant

Start a traversal at every still unseen radio. It marks precisely the reachable group before another start is chosen.

## 6. Visual Dry Run

Radios 0 and 1 form one group. Radio 2 is alone.

## 7. Implementation Blueprint

Build two-way adjacency lists. Start a stack at each unseen vertex, increment the group count and visit its neighbors until exhausted.

## 8. Edge Cases & Common Pitfalls

For `1, []` the answer is `1`.

## 9. Related Problems in This Repo

- Backup Links (`run pb 4`)
- Isolated Pairs (`run pb 5`)

## 10. Recall Check (For Future Review)

When should a radio be marked visited?

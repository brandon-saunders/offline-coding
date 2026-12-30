# Preface: 35. Cable Budget

> **Topic:** `advanced-graphs` · **Difficulty:** Hard · **Core Pattern:** Kruskal spanning tree

---

## 1. Prerequisites & Core Concepts

Process edges by cost.

## 2. Problem Reframing

When is a cheap cable redundant?

## 3. Problem Signals & Pattern Recognition

All buildings must connect but no particular pair is required to be adjacent.

## 4. The Trap: Why the Obvious Approach Fails

A cheap cycle adds no connectivity. Count successful unions and check that there are n − 1.

## 5. Core Intuition & Invariant

Process edges by cost. The cheapest edge crossing between two current components can replace a crossing edge in any optimal tree without increasing cost. Merge components using their roots.

## 6. Visual Dry Run

The only link connects both buildings for 4.

## 7. Implementation Blueprint

Sort triples by cost. Find the root of each endpoint and join different roots by size. Accumulate accepted costs and verify the edge count.

## 8. Edge Cases & Common Pitfalls

For `2, []` the answer is `-1`.

## 9. Related Problems in This Repo

- Backup Links (`run pb 4`)
- Toll Route (`run pb 36`)

## 10. Recall Check (For Future Review)

How many successful unions prove connectivity?

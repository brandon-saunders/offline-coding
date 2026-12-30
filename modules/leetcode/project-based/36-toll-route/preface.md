# Preface: 36. Toll Route

> **Topic:** `advanced-graphs` · **Difficulty:** Hard · **Core Pattern:** Dijkstra search

---

## 1. Prerequisites & Core Concepts

Expand the cheapest pending route.

## 2. Problem Reframing

What makes the cheapest pending cost final?

## 3. Problem Signals & Pattern Recognition

Edge weights vary but never fall below zero.

## 4. The Trap: Why the Obvious Approach Fails

A direct route can cost more than several hops. First discovery can be improved.

## 5. Core Intuition & Invariant

Expand the cheapest pending route. Nonnegative tolls ensure no later detour can beat a settled cost. Push improved costs and skip outdated entries.

## 6. Visual Dry Run

Travel from 0 to 1 costs 5.

## 7. Implementation Blueprint

Build outbound adjacency lists. Queue cost and vertex pairs in a min-heap. Relax a neighbor whenever its proposed total improves.

## 8. Edge Cases & Common Pitfalls

For `1, []` the answer is `0`.

## 9. Related Problems in This Repo

- Relay Time (`run pb 34`)
- Cable Budget (`run pb 35`)

## 10. Recall Check (For Future Review)

When is a heap entry obsolete?

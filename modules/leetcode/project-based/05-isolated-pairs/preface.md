# Preface: 5. Isolated Pairs

> **Topic:** `graphs` · **Difficulty:** Medium · **Core Pattern:** Component sizes

---

## 1. Prerequisites & Core Concepts

Depth-first search visits an entire connected component. Two disjoint groups of sizes a and b supply a × b pairs with one endpoint in each.

## 2. Problem Reframing

Can you replace every group of mutually reachable sensors with a single number?

## 3. Problem Signals & Pattern Recognition

Reachability partitions an undirected graph. All nodes in one component have exactly the same unreachable neighbors.

## 4. The Trap: Why the Obvious Approach Fails

Running a traversal from each starting sensor costs O(n(n + m)) for m links and counts each unreachable pair twice.

## 5. Core Intuition & Invariant

After removing a group from the remaining count, all remaining sensors belong to later components. Every cross-component pair is counted when the first of its two components is processed.

## 6. Visual Dry Run

Sizes `2, 2` → remove the first 2 from 4 → add 2 × 2 → remove the final 2 → add 2 × 0. Total 4.

## 7. Implementation Blueprint

Build an adjacency list. Walk from each unseen vertex using an explicit stack, marking vertices as they enter. Subtract the component size from the remaining population and add their product to the answer.

## 8. Edge Cases & Common Pitfalls

Initialize all n vertices, including ones that never appear in a link. Iterative traversal avoids recursion limits on long chains.

## 9. Related Problems in This Repo

- Radio Groups (`run pb 33`)
- Relay Time (`run pb 34`)

## 10. Recall Check (For Future Review)

Why subtract the current component before multiplying? What is the answer when all sensors stand alone?

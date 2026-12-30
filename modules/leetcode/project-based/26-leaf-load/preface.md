# Preface: 26. Leaf Load

> **Topic:** `trees` · **Difficulty:** Easy · **Core Pattern:** Parent set

---

## 1. Prerequisites & Core Concepts

Every internal node occurs in the parent array at least once.

## 2. Problem Reframing

Which nodes must occur as a parent?

## 3. Problem Signals & Pattern Recognition

Terminal units can be identified without constructing children lists.

## 4. The Trap: Why the Obvious Approach Fails

Subtracting one per link counts a parent repeatedly when it has several children.

## 5. Core Intuition & Invariant

Every internal node occurs in the parent array at least once. Subtract the number of distinct parents from the total nodes.

## 6. Visual Dry Run

The base has no children in a one-node tree.

## 7. Implementation Blueprint

Convert the parent entries to a set. Subtract its size from one plus the length of the input.

## 8. Edge Cases & Common Pitfalls

For `[0, 0, 1]` the answer is `2`.

## 9. Related Problems in This Repo

- Tower Height (`run pb 24`)
- Busy Floor (`run pb 25`)

## 10. Recall Check (For Future Review)

How do you count a root with no children?

# Preface: 24. Tower Height

> **Topic:** `trees` · **Difficulty:** Easy · **Core Pattern:** Parent recurrence

---

## 1. Prerequisites & Core Concepts

Each parent comes before its children, so its depth is known when the child arrives.

## 2. Problem Reframing

Which heights are already known when attaching a new node?

## 3. Problem Signals & Pattern Recognition

The index order already places each parent before its children.

## 4. The Trap: Why the Obvious Approach Fails

Counting edges gives zero for a single section. Walking every path separately is quadratic on a chain.

## 5. Core Intuition & Invariant

Each parent comes before its children, so its depth is known when the child arrives. Add one to the maximum depth to count nodes.

## 6. Visual Dry Run

The empty parent list still describes one base.

## 7. Implementation Blueprint

Start with depth zero for the base. Append one plus the parent depth for every entry. Add one to the largest depth.

## 8. Edge Cases & Common Pitfalls

For `[0, 1]` the answer is `3`.

## 9. Related Problems in This Repo

- Busy Floor (`run pb 25`)
- Leaf Load (`run pb 26`)

## 10. Recall Check (For Future Review)

Why is a single node height one?

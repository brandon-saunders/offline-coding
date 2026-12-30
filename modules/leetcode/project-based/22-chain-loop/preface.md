# Preface: 22. Chain Loop

> **Topic:** `linked-list` · **Difficulty:** Medium · **Core Pattern:** Cycle length

---

## 1. Prerequisites & Core Concepts

Record each arrival step.

## 2. Problem Reframing

What does the first repeated cell tell you?

## 3. Problem Signals & Pattern Recognition

Each cell has at most one outgoing link.

## 4. The Trap: Why the Obvious Approach Fails

Counting all visited cells also counts the path before the cycle.

## 5. Core Intuition & Invariant

Record each arrival step. Returning to a cell subtracts the length of the initial path from the total walk length.

## 6. Visual Dry Run

The walk is 0, 1, 2, 1. The loop is 1 to 2 and back.

## 7. Implementation Blueprint

Store the current visit count on first arrival. Stop at a sentinel or a known index and subtract its stored step from the count for a repeat.

## 8. Edge Cases & Common Pitfalls

For `[1, -1]` the answer is `0`.

## 9. Related Problems in This Repo

- Handoff Count (`run pb 23`)
- Radio Groups (`run pb 33`)

## 10. Recall Check (For Future Review)

How do you exclude the entry path?

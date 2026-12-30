# Preface: 32. Safe Codes

> **Topic:** `backtracking` · **Difficulty:** Medium · **Core Pattern:** Constrained recursion

---

## 1. Prerequisites & Core Concepts

Build a prefix one bit at a time.

## 2. Problem Reframing

Which bit limits the next choice?

## 3. Problem Signals & Pattern Recognition

The last bit contains all the information needed for the next choice.

## 4. The Trap: Why the Obvious Approach Fails

Forbidding a one at the start drops valid codes. A completed prefix contributes one choice.

## 5. Core Intuition & Invariant

Build a prefix one bit at a time. Zero is always legal. Permit a one only after zero or at the beginning.

## 6. Visual Dry Run

The five codes are 000, 001, 010, 100 and 101.

## 7. Implementation Blueprint

Track remaining length and permission to use a one. Recurse on zero and optionally one, summing completed branches.

## 8. Edge Cases & Common Pitfalls

For `0` the answer is `1`.

## 9. Related Problems in This Repo

- Kit Count (`run pb 31`)
- Panel Plans (`run pb 37`)

## 10. Recall Check (For Future Review)

How many completions does a finished prefix have?

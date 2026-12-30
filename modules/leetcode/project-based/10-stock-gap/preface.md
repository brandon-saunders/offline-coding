# Preface: 10. Stock Gap

> **Topic:** `arrays-and-hashing` · **Difficulty:** Easy · **Core Pattern:** Multiset difference

---

## 1. Prerequisites & Core Concepts

Subtract the inventory counts from the request counts.

## 2. Problem Reframing

How many requests can each product satisfy?

## 3. Problem Signals & Pattern Recognition

Order is irrelevant but multiplicity matters.

## 4. The Trap: Why the Obvious Approach Fails

A set collapses multiple units of a product into one. Surplus of another product cannot cover a shortage.

## 5. Core Intuition & Invariant

Subtract the inventory counts from the request counts. Only positive differences contribute to the shortage.

## 6. Visual Dry Run

There is one unit of product 1 for two requests. One request remains.

## 7. Implementation Blueprint

Count requests and stock separately. Subtract the second Counter from the first and sum the remaining positive counts.

## 8. Edge Cases & Common Pitfalls

For `[], [3, 4]` the answer is `2`.

## 9. Related Problems in This Repo

- Solo Badges (`run pb 8`)
- Shared Stops (`run pb 15`)

## 10. Recall Check (For Future Review)

How should excess stock affect the answer?

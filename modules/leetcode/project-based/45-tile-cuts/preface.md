# Preface: 45. Tile Cuts

> **Topic:** `math-and-geometry` · **Difficulty:** Easy · **Core Pattern:** Common divisor

---

## 1. Prerequisites & Core Concepts

The side divides both dimensions.

## 2. Problem Reframing

What must the side divide evenly?

## 3. Problem Signals & Pattern Recognition

Every row and column must have an integral number of tiles.

## 4. The Trap: Why the Obvious Approach Fails

The greatest common divisor is a length. The answer counts tiles.

## 5. Core Intuition & Invariant

The side divides both dimensions. The greatest common divisor therefore gives the largest valid side. Multiply the number of columns by the number of rows.

## 6. Visual Dry Run

A side of 2 gives three columns and two rows.

## 7. Implementation Blueprint

Compute the greatest common divisor. Divide each dimension by it using integer division. Multiply the quotients.

## 8. Edge Cases & Common Pitfalls

For `5, 5` the answer is `1`.

## 9. Related Problems in This Repo

- Taxi Reach (`run pb 46`)
- Stamp Cost (`run pb 39`)

## 10. Recall Check (For Future Review)

How does tile count change as side length grows?

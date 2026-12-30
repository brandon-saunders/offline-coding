# Preface: 14. Dock Pairs

> **Topic:** `two-pointers` · **Difficulty:** Medium · **Core Pattern:** Greedy pairing

---

## 1. Prerequisites & Core Concepts

Pair the lightest with the heaviest whenever they fit.

## 2. Problem Reframing

Which crate has the fewest possible partners?

## 3. Problem Signals & Pattern Recognition

Sorting arranges the partner choices from least to most restrictive.

## 4. The Trap: Why the Obvious Approach Fails

When even the lightest cannot accompany the heaviest, discard only the heaviest.

## 5. Core Intuition & Invariant

Pair the lightest with the heaviest whenever they fit. If both already had partners in an optimal pairing, pair the displaced partners together. The former partner of the heaviest can carry the other displaced partner because that crate is no heavier. If only one had a partner, simply swap.

## 6. Visual Dry Run

Pair 1 with 4. The remaining 3 cannot ride alone.

## 7. Implementation Blueprint

Sort the weights. Always move the heavy pointer inward. Advance the light pointer and count a trip only if both weights fit.

## 8. Edge Cases & Common Pitfalls

For `[3, 3], 5` the answer is `0`.

## 9. Related Problems in This Repo

- Shared Stops (`run pb 15`)
- Show Slots (`run pb 43`)

## 10. Recall Check (For Future Review)

When can the heaviest crate safely be skipped?

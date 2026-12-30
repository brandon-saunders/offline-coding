# Preface: 42. Sync Length

> **Topic:** `2d-dp` · **Difficulty:** Hard · **Core Pattern:** Prefix alignment

---

## 1. Prerequisites & Core Concepts

For equal final letters append one shared letter to the two shorter prefixes.

## 2. Problem Reframing

How many output positions do equal final letters require?

## 3. Problem Signals & Pattern Recognition

Two independently advancing cursors define a pair of prefix lengths.

## 4. The Trap: Why the Obvious Approach Fails

A common subsequence may skip letters. Looking only at matching suffixes misses earlier shared events.

## 5. Core Intuition & Invariant

For equal final letters append one shared letter to the two shorter prefixes. Otherwise the final letter comes from one log, so try shortening either prefix and keep the cheaper choice.

## 6. Visual Dry Run

The log abc preserves ab and bc by sharing b.

## 7. Implementation Blueprint

Initialize the empty-prefix row to increasing lengths. For a matching pair take the diagonal plus one, otherwise take the smaller neighboring length plus one.

## 8. Edge Cases & Common Pitfalls

For `'a', 'a'` the answer is `1`.

## 9. Related Problems in This Repo

- Tile Fare (`run pb 40`)
- Prefix Crowd (`run pb 27`)

## 10. Recall Check (For Future Review)

What if either log is empty?

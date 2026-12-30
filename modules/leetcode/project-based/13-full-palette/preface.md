# Preface: 13. Full Palette

> **Topic:** `sliding-window` · **Difficulty:** Medium · **Core Pattern:** Coverage counts

---

## 1. Prerequisites & Core Concepts

Expand until every color has positive count, then shrink while coverage holds.

## 2. Problem Reframing

When is a color lost as the window shrinks?

## 3. Problem Signals & Pattern Recognition

Every required color is known after one pass over the strip.

## 4. The Trap: Why the Obvious Approach Fails

Removing one copy of a repeated color need not break coverage. Delete a counter only at zero.

## 5. Core Intuition & Invariant

Expand until every color has positive count, then shrink while coverage holds. Each minimal covering segment is considered at its right end.

## 6. Visual Dry Run

The first three letters contain a, b and c. Fewer than three cannot show all colors.

## 7. Implementation Blueprint

Compute the number of required letters. Expand a frequency map until full, record the length, then drop letters from the left while possible.

## 8. Edge Cases & Common Pitfalls

For `'aaaa'` the answer is `1`.

## 9. Related Problems in This Repo

- Quiet Span (`run pb 11`)
- Prefix Crowd (`run pb 27`)

## 10. Recall Check (For Future Review)

Why check every right endpoint?

# Preface: 23. Handoff Count

> **Topic:** `linked-list` · **Difficulty:** Easy · **Core Pattern:** Visited nodes

---

## 1. Prerequisites & Core Concepts

Mark each depot on arrival.

## 2. Problem Reframing

When does delivery stop finding new depots?

## 3. Problem Signals & Pattern Recognition

All future moves depend entirely on the current depot.

## 4. The Trap: Why the Obvious Approach Fails

An isolated loop elsewhere contributes nothing. A negative index in Python would silently jump to the last entry.

## 5. Core Intuition & Invariant

Mark each depot on arrival. A repeat leads along the same route forever, so the set is complete.

## 6. Visual Dry Run

The parcel visits 0 and 1 before coming back to 0.

## 7. Implementation Blueprint

Start with an empty set and mark each reached depot before following its link. Stop at the sentinel or the first marked depot.

## 8. Edge Cases & Common Pitfalls

For `[-1]` the answer is `1`.

## 9. Related Problems in This Repo

- Chain Loop (`run pb 22`)
- Tower Height (`run pb 24`)

## 10. Recall Check (For Future Review)

What happens if a depot points to itself?

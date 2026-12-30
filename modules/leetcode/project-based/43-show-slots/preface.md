# Preface: 43. Show Slots

> **Topic:** `greedy` · **Difficulty:** Medium · **Core Pattern:** Earliest finish

---

## 1. Prerequisites & Core Concepts

Sort by finish time.

## 2. Problem Reframing

Which booking leaves the most future time available?

## 3. Problem Signals & Pattern Recognition

Every booking has equal value regardless of duration.

## 4. The Trap: Why the Obvious Approach Fails

Starting earliest can block many short bookings. Endpoints may touch.

## 5. Core Intuition & Invariant

Sort by finish time. Replacing the first booking in an optimal schedule with the earliest finisher leaves all later bookings feasible. Repeat for the remaining time.

## 6. Visual Dry Run

The first show ends just as the second starts, so both fit.

## 7. Implementation Blueprint

Sort by end time. Accept the next booking whose start is at least the last accepted end, then update the count and end.

## 8. Edge Cases & Common Pitfalls

For `[[0, 3], [1, 2]]` the answer is `1`.

## 9. Related Problems in This Repo

- First Collision (`run pb 2`)
- Lit Minutes (`run pb 44`)

## 10. Recall Check (For Future Review)

Can two shows use a shared endpoint?

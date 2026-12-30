# Preface: 44. Lit Minutes

> **Topic:** `intervals` · **Difficulty:** Medium · **Core Pattern:** Covered frontier

---

## 1. Prerequisites & Core Concepts

Sort starts and keep the farthest end reached.

## 2. Problem Reframing

Where does new coverage begin when timers overlap?

## 3. Problem Signals & Pattern Recognition

Overlaps should contribute only once no matter how many timers cover a minute.

## 4. The Trap: Why the Obvious Approach Fails

A nested timer must never move the frontier backward. Ignore gaps between timers.

## 5. Core Intuition & Invariant

Sort starts and keep the farthest end reached. Each interval contributes only the part after both its start and that frontier.

## 6. Visual Dry Run

The first timer adds three minutes. The second adds two new minutes after minute 4.

## 7. Implementation Blueprint

Sort the pairs. Add the positive difference between the stop and the larger of the start and current frontier. Advance the frontier to the farther stop.

## 8. Edge Cases & Common Pitfalls

For `[]` the answer is `0`.

## 9. Related Problems in This Repo

- First Collision (`run pb 2`)
- Peak Minutes (`run pb 3`)

## 10. Recall Check (For Future Review)

Can a shorter nested interval change the frontier?

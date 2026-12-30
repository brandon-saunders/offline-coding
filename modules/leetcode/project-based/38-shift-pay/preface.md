# Preface: 38. Shift Pay

> **Topic:** `1d-dp` · **Difficulty:** Medium · **Core Pattern:** Cooldown state

---

## 1. Prerequisites & Core Concepts

For each day compare skipping it with taking its pay plus the optimum ending three days earlier.

## 2. Problem Reframing

Which earlier schedule can precede a paid shift?

## 3. Problem Signals & Pattern Recognition

A decision affects only two future dates.

## 4. The Trap: Why the Obvious Approach Fails

Comparing only adjacent shifts permits an illegal one-day break.

## 5. Core Intuition & Invariant

For each day compare skipping it with taking its pay plus the optimum ending three days earlier. Retain the last three prefix optima.

## 6. Visual Dry Run

Days 0 and 3 pay 4 and 5, leaving days 1 and 2 free.

## 7. Implementation Blueprint

Carry three previous optima. Compute the new best before shifting all three values together.

## 8. Edge Cases & Common Pitfalls

For `[1, 2]` the answer is `2`.

## 9. Related Problems in This Repo

- Panel Plans (`run pb 37`)
- Stamp Cost (`run pb 39`)

## 10. Recall Check (For Future Review)

How many previous totals need to survive?

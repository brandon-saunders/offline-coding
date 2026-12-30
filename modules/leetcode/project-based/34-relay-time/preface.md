# Preface: 34. Relay Time

> **Topic:** `graphs` · **Difficulty:** Medium · **Core Pattern:** Breadth-first search

---

## 1. Prerequisites & Core Concepts

Use a queue to process nodes in increasing hop count.

## 2. Problem Reframing

Which nodes can receive a message in exactly one more hop?

## 3. Problem Signals & Pattern Recognition

Every link takes the same amount of time.

## 4. The Trap: Why the Obvious Approach Fails

Reverse travel is unavailable unless a reverse edge exists. Start and goal can coincide.

## 5. Core Intuition & Invariant

Use a queue to process nodes in increasing hop count. First discovery gives the shortest route because all edges cost one tick.

## 6. Visual Dry Run

The link from 0 reaches the destination after one tick.

## 7. Implementation Blueprint

Set all distances to -1 except the source at zero. Process a FIFO queue and assign the next distance only to unseen outgoing neighbors.

## 8. Edge Cases & Common Pitfalls

For `2, []` the answer is `-1`.

## 9. Related Problems in This Repo

- Last Signal (`run pb 6`)
- Toll Route (`run pb 36`)

## 10. Recall Check (For Future Review)

Why is first discovery final?

# Preface: 6. Last Signal

> **Topic:** `graphs` · **Difficulty:** Medium · **Core Pattern:** Multi-source breadth-first search

---

## 1. Prerequisites & Core Concepts

A queue preserves insertion order. In a grid with unit travel times, breadth-first layers correspond to elapsed minutes.

## 2. Problem Reframing

For each receiver, which source can reach it first? When has the last such arrival occurred?

## 3. Problem Signals & Pattern Recognition

All sources begin at the same time and every allowed move costs one minute. They can share a single queue.

## 4. The Trap: Why the Obvious Approach Fails

Scanning the entire floor every minute costs quadratic time on a long corridor. Updating cells during the same scan can accidentally send the signal several steps in one minute.

## 5. Core Intuition & Invariant

The queue processes arrivals in nondecreasing minute order. All earlier layers have already expanded, so the first visit to a receiver is its earliest possible arrival.

## 6. Visual Dry Run

`S..S` → minute 0 starts at columns 0 and 3 → minute 1 reaches columns 1 and 2 → no waiting cells remain.

## 7. Implementation Blueprint

Queue every source at minute zero. Collect the receivers in a set. Remove a neighboring receiver as soon as it is queued and record its arrival time. When the queue empties, any receiver still waiting is unreachable.

## 8. Edge Cases & Common Pitfalls

A grid containing only walls finishes immediately. Restricting expansion to waiting coordinates also excludes walls and out-of-bounds cells.

## 9. Related Problems in This Repo

- Relay Time (`run pb 34`)
- Toll Route (`run pb 36`)

## 10. Recall Check (For Future Review)

Why queue all transmitters before expanding any of them? When do you remove a receiver from the waiting set?

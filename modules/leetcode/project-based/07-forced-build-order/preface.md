# Preface: 7. Forced Build Order

> **Topic:** `advanced-graphs` · **Difficulty:** Hard · **Core Pattern:** Unique topological ordering

---

## 1. Prerequisites & Core Concepts

A directed edge records a precedence requirement. A vertex’s indegree counts outstanding prerequisites. A topological order respects every directed edge.

## 2. Problem Reframing

After a fixed prefix of tasks has run, which tasks could legally come next?

## 3. Problem Signals & Pattern Recognition

Every log describes relative order. Adjacent pairs suffice because precedence is transitive. Checking for a unique ordering requires examining every choice point.

## 4. The Trap: Why the Obvious Approach Fails

Trying all task permutations takes factorial time. A conventional topological sort produces one order on an acyclic graph but may silently choose between multiple valid candidates.

## 5. Core Intuition & Invariant

The ready set contains exactly the tasks with no remaining prerequisites. In an acyclic graph, either of two ready tasks can start a valid continuation. If a cycle exists, no order works. Thus more than one ready task always rules out a unique solution.

## 6. Visual Dry Run

`ac, cb` → edges `a → c → b` → ready sets `{a}`, `{c}`, `{b}` → output `acb`. For `ab, ac`, removing a exposes `{b,c}`, so the answer is empty.

## 7. Implementation Blueprint

Register every observed task. Add each distinct adjacent edge once and count incoming edges. Repeatedly remove the sole ready task, decrementing its children’s counts. Reject multiple choices and check that the output contains every vertex to catch cycles.

## 8. Edge Cases & Common Pitfalls

A single-letter log introduces a vertex without an edge. Repeated edges must contribute only once when stored in a set.

## 9. Related Problems in This Repo

- Relay Time (`run pb 34`)
- Cable Budget (`run pb 35`)

## 10. Recall Check (For Future Review)

What makes a valid order unique? How can a cycle remain after the first few forced choices?

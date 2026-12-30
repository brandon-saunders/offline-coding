# Preface: 27. Prefix Crowd

> **Topic:** `tries` · **Difficulty:** Medium · **Core Pattern:** Shared trie path

---

## 1. Prerequisites & Core Concepts

During insertion each existing edge means an earlier word already took the same path.

## 2. Problem Reframing

What does following an existing path guarantee?

## 3. Problem Signals & Pattern Recognition

Common prefixes share a path from the first letter onward.

## 4. The Trap: Why the Obvious Approach Fails

Ignoring duplicate entries loses full-length matches.

## 5. Core Intuition & Invariant

During insertion each existing edge means an earlier word already took the same path. Record the deepest such edge.

## 6. Visual Dry Run

Both words follow c and a before splitting at the third letter.

## 7. Implementation Blueprint

Use nested dictionaries. While inserting a word, update the longest match at existing edges and create missing edges as needed.

## 8. Edge Cases & Common Pitfalls

For `['a', 'b']` the answer is `0`.

## 9. Related Problems in This Repo

- Code Cost (`run pb 28`)
- Full Palette (`run pb 13`)

## 10. Recall Check (For Future Review)

What if both words are identical?

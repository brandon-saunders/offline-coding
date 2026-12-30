# Preface: 28. Code Cost

> **Topic:** `tries` · **Difficulty:** Medium · **Core Pattern:** Trie node count

---

## 1. Prerequisites & Core Concepts

A path from the root spells a unique prefix.

## 2. Problem Reframing

When does a new letter require a new record?

## 3. Problem Signals & Pattern Recognition

Each extra letter may continue a previous code or create a new branch.

## 4. The Trap: Why the Obvious Approach Fails

Materializing every prefix copies a quadratic number of characters for one long word. The empty root is free.

## 5. Core Intuition & Invariant

A path from the root spells a unique prefix. Count a record only when creating a new child.

## 6. Visual Dry Run

The records are g, go, gon and gone.

## 7. Implementation Blueprint

Walk the dictionary tree from its root for each word. Increment a total for each missing edge created.

## 8. Edge Cases & Common Pitfalls

For `['a', 'a']` the answer is `1`.

## 9. Related Problems in This Repo

- Prefix Crowd (`run pb 27`)
- Read Tape (`run pb 1`)

## 10. Recall Check (For Future Review)

Why is the root excluded?

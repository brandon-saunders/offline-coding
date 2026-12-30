# Preface: 4. Backup Links

> **Topic:** `graphs` · **Difficulty:** Medium · **Core Pattern:** Disjoint sets

---

## 1. Prerequisites & Core Concepts

A connected component contains every station reachable from one of its members. A disjoint-set forest identifies each component by one representative.

## 2. Problem Reframing

Does the next link join two groups or remain inside one group?

## 3. Problem Signals & Pattern Recognition

Edges only arrive. A pair that becomes connected stays connected, so groups can merge without ever splitting.

## 4. The Trap: Why the Obvious Approach Fails

A fresh reachability search for each link can visit the entire growing network each time. For m links this costs up to O(m(n + m)).

## 5. Core Intuition & Invariant

Initially each station has its own representative. An internal link leaves the groups unchanged. A link crossing two groups combines precisely those groups. By induction, equal representatives mean a path already exists.

## 6. Visual Dry Run

`{0} {1} {2}` → join 0 and 1 → `{0,1} {2}` → join 1 and 2 → `{0,1,2}`. The third link stays inside that group, so save index 2.

## 7. Implementation Blueprint

Find both roots before modifying the forest. Record the index when the roots match. Otherwise attach the smaller component to the larger. Shorten root paths during each search.

## 8. Edge Cases & Common Pitfalls

Compare representatives, since immediate parents can differ inside one group. A loop is a backup even if it is the first link.

## 9. Related Problems in This Repo

- Cable Budget (`run pb 35`)
- Radio Groups (`run pb 33`)

## 10. Recall Check (For Future Review)

Why is it safe to skip storing an internal link? Would the method still work if links could disappear?

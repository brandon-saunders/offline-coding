# Preface: 41. Dark Square

> **Topic:** `2d-dp` · **Difficulty:** Medium · **Core Pattern:** Square recurrence

---

## 1. Prerequisites & Core Concepts

Store the largest dark square ending at each cell.

## 2. Problem Reframing

Which three squares must meet behind a dark corner?

## 3. Problem Signals & Pattern Recognition

Each potential square has a unique lower-right corner.

## 4. The Trap: Why the Obvious Approach Fails

Ignoring the diagonal can admit a lit upper-left corner. Return side length, not area.

## 5. Core Intuition & Invariant

Store the largest dark square ending at each cell. A dark cell extends the minimum of the left, upper and upper-left squares because their union covers every other cell of the new square.

## 6. Visual Dry Run

All four panels are dark, so the full square has side 2.

## 7. Implementation Blueprint

Initialize a zero border. Start each row with a zero sentinel. Save a zero for a lit panel or one plus the minimum of the three neighbors for a dark panel.

## 8. Edge Cases & Common Pitfalls

For `[[1]]` the answer is `0`.

## 9. Related Problems in This Repo

- Tile Fare (`run pb 40`)
- Sync Length (`run pb 42`)

## 10. Recall Check (For Future Review)

Which neighbor catches a hole on the diagonal?

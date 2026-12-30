# 41. Dark Square

Medium

Zero marks an unlit panel and one marks a lit panel. Find the side length of the largest axis-aligned square containing only unlit panels. Return zero if none exist.

### Example 1

**Input:** `grid = [[0, 0], [0, 0]]`

**Output:** `2`

**Explanation:** All four panels are dark, so the full square has side 2.

### Example 2

**Input:** `grid = [[1]]`

**Output:** `0`

## Constraints

- A rectangular grid with 1 to 100 rows and 1 to 100 columns.
- Entries are either 0 or 1.

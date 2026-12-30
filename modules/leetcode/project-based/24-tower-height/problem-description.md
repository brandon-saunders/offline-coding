# 24. Tower Height

Easy

A tower branches from a single base. Each section rests on its parent. Return the largest number of sections on a path from the base, counting both ends.

### Example 1

**Input:** `a = []`

**Output:** `1`

**Explanation:** The empty parent list still describes one base.

### Example 2

**Input:** `a = [0, 1]`

**Output:** `3`

## Constraints

- Up to 10,000 entries. Node 0 is the root. Node i + 1 has parent a[i] with `0 <= a[i] <= i`.

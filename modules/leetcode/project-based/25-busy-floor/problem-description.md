# 25. Busy Floor

Medium

Each department sits one floor above its parent. The root occupies floor 0. Return the lowest floor number with the most departments.

### Example 1

**Input:** `a = [0, 0]`

**Output:** `1`

**Explanation:** Two siblings occupy floor 1, twice the occupancy of floor 0.

### Example 2

**Input:** `a = [0, 1]`

**Output:** `0`

## Constraints

- Up to 10,000 entries. Node 0 is the root. Node i + 1 has parent a[i] with `0 <= a[i] <= i`.

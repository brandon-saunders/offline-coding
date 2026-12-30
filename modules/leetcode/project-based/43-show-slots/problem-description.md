# 43. Show Slots

Medium

Schedule as many shows as possible in one room. Each fixed booking occupies its start minute through the minute before its end. Return the largest count.

### Example 1

**Input:** `slots = [[0, 2], [2, 4]]`

**Output:** `2`

**Explanation:** The first show ends just as the second starts, so both fit.

### Example 2

**Input:** `slots = [[0, 3], [1, 2]]`

**Output:** `1`

## Constraints

- Up to 10,000 unsorted pairs. Each pair [start,end] covers `[start,end)` with integer `0 <= start < end <= 1000000`.

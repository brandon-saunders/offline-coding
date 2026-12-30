# 44. Lit Minutes

Medium

A lamp is on whenever any timer is active. Each timer begins at start and turns off at end. Return the total illuminated minutes.

### Example 1

**Input:** `slots = [[1, 4], [2, 6]]`

**Output:** `5`

**Explanation:** The first timer adds three minutes. The second adds two new minutes after minute 4.

### Example 2

**Input:** `slots = []`

**Output:** `0`

## Constraints

- Up to 10,000 unsorted pairs. Each pair [start,end] covers `[start,end)` with integer `0 <= start < end <= 1000000`.

# 21. Signal Spacing

Hard

Select k separate sensor entries on a straight track. Maximize the minimum distance between selected positions. Return that distance. Positions may repeat.

### Example 1

**Input:** `a = [0, 3, 9], k = 2`

**Output:** `9`

**Explanation:** The endpoints 0 and 9 give a gap of 9.

### Example 2

**Input:** `a = [1, 1, 4], k = 3`

**Output:** `0`

## Constraints

- Up to 10,000 entries per sequence. Values are integers from 0 through 1,000,000.
- `2 <= k <= len(a)`.

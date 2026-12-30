# 2. First Collision

Easy

A single telescope has a list of reserved time slots. Each reservation includes its starting minute and excludes its ending minute. Return the earliest minute when two or more reservations are active. Return `-1` if there is no conflict.

### Example 1

**Input:** `slots = [[4, 7], [1, 5]]`

**Output:** `4`

**Explanation:** The reservations share minute 4.

### Example 2

**Input:** `slots = [[1, 2], [2, 3]]`

**Output:** `-1`

**Explanation:** The first reservation ends just as the second begins.

## Constraints

- `0 <= len(slots) <= 100000`
- Each pair contains integer minutes `0 <= start < end <= 10^9`.
- Slots may be unsorted or repeated. Each covers `[start, end)`.

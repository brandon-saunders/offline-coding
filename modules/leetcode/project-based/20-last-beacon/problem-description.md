# 20. Last Beacon

Easy

Beacons are sorted by distance from shore. Return the last zero-based index within range k, including the boundary. Return -1 if none qualify.

### Example 1

**Input:** `a = [2, 2, 5], k = 2`

**Output:** `1`

**Explanation:** Both 2s are reachable and 5 is too far. The second 2 has index 1.

### Example 2

**Input:** `a = [4], k = 1`

**Output:** `-1`

## Constraints

- Up to 10,000 entries per sequence. Values are integers from 0 through 1,000,000.
- Sorted in nondecreasing order. `0 <= k <= 1000000`.

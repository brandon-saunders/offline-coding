# 14. Dock Pairs

Medium

A lift takes exactly two crates per trip. Maximize the number of trips whose combined weight is at most k, using each crate at most once. Return that count.

### Example 1

**Input:** `a = [1, 4, 3], k = 5`

**Output:** `1`

**Explanation:** Pair 1 with 4. The remaining 3 cannot ride alone.

### Example 2

**Input:** `a = [3, 3], k = 5`

**Output:** `0`

## Constraints

- Up to 10,000 entries per sequence. Values are integers from 0 through 1,000,000.
- `0 <= k <= 1000000`.

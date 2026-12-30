# 11. Quiet Span

Medium

A noisy sample is any nonzero reading. Return the longest consecutive run that includes at most k noisy samples.

### Example 1

**Input:** `a = [0, 2, 0], k = 1`

**Output:** `3`

**Explanation:** Only the middle sample is noisy, so all three fit.

### Example 2

**Input:** `a = [1, 0], k = 0`

**Output:** `1`

## Constraints

- Up to 10,000 entries per sequence. Values are integers from 0 through 1,000,000.
- `0 <= k <= 1000000`.

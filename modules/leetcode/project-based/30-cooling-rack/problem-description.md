# 30. Cooling Rack

Medium

On each of k rounds halve a largest heat reading and round down. Return the final sum. Equal maxima are interchangeable. An empty rack stays empty.

### Example 1

**Input:** `a = [8, 3], k = 2`

**Output:** `5`

**Explanation:** 8 drops to 4 and then 2. The untouched 3 brings the total to 5.

### Example 2

**Input:** `a = [5], k = 0`

**Output:** `5`

## Constraints

- Up to 10,000 entries per sequence. Values are integers from 0 through 1,000,000.
- `0 <= k <= 10000`.

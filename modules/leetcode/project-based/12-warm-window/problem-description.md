# 12. Warm Window

Easy

Choose exactly k consecutive temperature readings with the largest total. Return the earliest zero-based starting index among ties.

### Example 1

**Input:** `a = [3, 1, 3], k = 2`

**Output:** `0`

**Explanation:** Both windows total 4. Index 0 wins the tie.

### Example 2

**Input:** `a = [1, 4], k = 1`

**Output:** `1`

## Constraints

- Up to 10,000 entries per sequence. Values are integers from 0 through 1,000,000.
- `1 <= k <= len(a)`.

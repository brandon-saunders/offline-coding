# 19. Crate Limit

Medium

Move crates in listed order on at most k trips. A trip takes a contiguous load whose total weight fits the vehicle. Find the smallest capacity that suffices. Empty input costs zero.

### Example 1

**Input:** `a = [3, 1, 2], k = 2`

**Output:** `3`

**Explanation:** A capacity of 3 allows loads [3] and [1,2]. The first crate rules out anything smaller.

### Example 2

**Input:** `a = [4, 3], k = 1`

**Output:** `7`

## Constraints

- Up to 10,000 entries per sequence. Values are integers from 0 through 1,000,000.
- `1 <= k <= 1000000`.

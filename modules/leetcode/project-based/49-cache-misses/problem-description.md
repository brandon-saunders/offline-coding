# 49. Cache Misses

Medium

An empty cache holds at most k distinct IDs. Read a in order. Each absent request counts as a miss. Refresh recency on every access and evict the least recently used ID whenever over capacity. Return total misses.

### Example 1

**Input:** `a = [1, 2, 1], k = 2`

**Output:** `2`

**Explanation:** The first two requests miss. The third finds 1 still resident.

### Example 2

**Input:** `a = [1], k = 0`

**Output:** `1`

## Constraints

- Up to 10,000 entries per sequence. Values are integers from 0 through 1,000,000.
- `0 <= k <= 1000000`.

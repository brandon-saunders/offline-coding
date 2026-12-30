# 34. Relay Time

Medium

Each directed pair [u,v] passes a message from u to v in one tick. Find the fewest ticks from 0 to n − 1, or -1 if unreachable.

### Example 1

**Input:** `n = 2, edges = [[0, 1]]`

**Output:** `1`

**Explanation:** The link from 0 reaches the destination after one tick.

### Example 2

**Input:** `n = 2, edges = []`

**Output:** `-1`

## Constraints

- `1 <= n <= 1000`. At most 10,000 links. Endpoints are integers from 0 to n − 1. Repeated links and self-links are allowed.

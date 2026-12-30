# 36. Toll Route

Hard

Each directed lane [u,v,cost] charges a toll from u to v. Find the minimum cost from 0 to n − 1, returning -1 if unreachable.

### Example 1

**Input:** `n = 2, edges = [[0, 1, 5]]`

**Output:** `5`

**Explanation:** Travel from 0 to 1 costs 5.

### Example 2

**Input:** `n = 1, edges = []`

**Output:** `0`

## Constraints

- `1 <= n <= 1000`. At most 10,000 links. Endpoints are integers from 0 to n − 1. Repeated links and self-links are allowed.
- Link costs are integers from 0 through 1,000,000.

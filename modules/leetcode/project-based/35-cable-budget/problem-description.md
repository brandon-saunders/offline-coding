# 35. Cable Budget

Hard

Connect all n buildings with the cheapest subset of two-way cables [u,v,cost]. Return the total cost or -1 if connection is impossible.

### Example 1

**Input:** `n = 2, edges = [[0, 1, 4]]`

**Output:** `4`

**Explanation:** The only link connects both buildings for 4.

### Example 2

**Input:** `n = 2, edges = []`

**Output:** `-1`

## Constraints

- `1 <= n <= 1000`. At most 10,000 links. Endpoints are integers from 0 to n − 1. Repeated links and self-links are allowed.
- Link costs are integers from 0 through 1,000,000.

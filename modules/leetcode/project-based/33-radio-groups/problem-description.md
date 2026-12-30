# 33. Radio Groups

Medium

There are n radios. Each pair [u,v] gives a two-way connection. Count groups connected directly or by relays. Count each isolated radio as a group.

### Example 1

**Input:** `n = 3, edges = [[0, 1]]`

**Output:** `2`

**Explanation:** Radios 0 and 1 form one group. Radio 2 is alone.

### Example 2

**Input:** `n = 1, edges = []`

**Output:** `1`

## Constraints

- `1 <= n <= 1000`. At most 10,000 links. Endpoints are integers from 0 to n − 1. Repeated links and self-links are allowed.

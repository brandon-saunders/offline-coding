# 5. Isolated Pairs

Medium

A sensor network has `n` nodes and a list of working two-way links. Count unordered pairs of **different** sensors that cannot exchange information, even through intermediate sensors. Count each pair once.

### Example 1

**Input:** `n = 4, links = [[0, 1], [2, 3]]`

**Output:** `4`

**Explanation:** Each of the two sensors in the first group cannot reach either sensor in the second.

### Example 2

**Input:** `n = 3, links = []`

**Output:** `3`

**Explanation:** The pairs are (0,1), (0,2) and (1,2).

## Constraints

- `1 <= n <= 100000` and `0 <= len(links) <= 100000`
- Each link is an undirected pair `[u, v]` with `0 <= u, v < n`.
- Self-links and repeated links are allowed.

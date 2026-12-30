# 4. Backup Links

Medium

An engineer adds radio links between stations numbered from `0` through `n - 1`. Initially every station stands alone. A link is a backup if its endpoints could already communicate through earlier links. Each station can always reach itself.

Return the zero-based positions of the backup links in increasing order of arrival.

### Example 1

**Input:** `n = 3, links = [[0, 1], [1, 2], [2, 0]]`

**Output:** `[2]`

**Explanation:** By step 2 the path through station 1 already connects 2 and 0.

### Example 2

**Input:** `n = 1, links = [[0, 0]]`

**Output:** `[0]`

**Explanation:** A station can reach itself without any links.

## Constraints

- `1 <= n <= 100000` and `0 <= len(links) <= 100000`
- Each link is an undirected pair `[u, v]` with `0 <= u, v < n`.
- Self-links and repeated links are allowed.

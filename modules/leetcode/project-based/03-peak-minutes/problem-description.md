# 3. Peak Minutes

Medium

A charging station logs each connection as a start minute and an end minute. A device disconnects at the beginning of its end minute. Find the highest number of simultaneous connections and return the **total number of minutes** spent at that level, adding disjoint stretches together. An empty log gives `0`.

### Example 1

**Input:** `slots = [[0, 5], [1, 2], [3, 5]]`

**Output:** `3`

**Explanation:** Two devices charge during [1,2) and [3,5), for 1 + 2 minutes.

### Example 2

**Input:** `slots = []`

**Output:** `0`

**Explanation:** There were no connections.

### Example 3

**Input:** `slots = [[1, 4], [4, 6]]`

**Output:** `5`

**Explanation:** The count stays at one for five consecutive minutes.

## Constraints

- `0 <= len(slots) <= 100000`
- Each pair contains integer minutes `0 <= start < end <= 10^9`.
- Slots may be unsorted or repeated. Each covers `[start, end)`.

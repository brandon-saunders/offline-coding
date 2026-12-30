# 18. Relay Depth

Easy

Each u opens a relay and each d closes the most recently opened relay. Return the largest simultaneous open count.

### Example 1

**Input:** `s = 'uudd'`

**Output:** `2`

**Explanation:** Depths are 1, 2, 1, 0. The peak is 2.

### Example 2

**Input:** `s = 'udud'`

**Output:** `1`

## Constraints

- Up to 10,000 lowercase English letters.
- Only u and d occur. Every prefix has at least as many openings as closings and the totals match.

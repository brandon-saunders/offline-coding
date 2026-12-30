# 22. Chain Loop

Medium

Each cell stores the next cell index. Follow links from cell 0 until -1 or a repeated cell. Return the length of the cycle reached, or zero if the walk ends.

### Example 1

**Input:** `a = [1, 2, 1]`

**Output:** `2`

**Explanation:** The walk is 0, 1, 2, 1. The loop is 1 to 2 and back.

### Example 2

**Input:** `a = [1, -1]`

**Output:** `0`

## Constraints

- Up to 10,000 links. Each entry is -1 or a valid zero-based index. An empty chain gives zero.

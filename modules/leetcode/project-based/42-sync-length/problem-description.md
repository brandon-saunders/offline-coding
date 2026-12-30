# 42. Sync Length

Hard

Find the shortest possible log length that preserves both input logs as subsequences. Each log may skip characters but must keep its original order.

### Example 1

**Input:** `a = 'ab', b = 'bc'`

**Output:** `3`

**Explanation:** The log abc preserves ab and bc by sharing b.

### Example 2

**Input:** `a = 'a', b = 'a'`

**Output:** `1`

## Constraints

- Each log contains 0 to 200 lowercase English letters.

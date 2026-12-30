# 7. Forced Build Order

Hard

Each build log lists some of the tasks completed in a single build. A task has a one-letter name. Missing tasks may have occurred anywhere between the recorded ones. Each log must appear as a subsequence of the full build order.

Return a string containing each observed task exactly once if there is exactly one compatible order. Return the empty string if several orders work or the logs contradict each other.

### Example 1

**Input:** `logs = ['ac', 'cb']`

**Output:** `'acb'`

**Explanation:** The first log places a before c and the second places c before b.

### Example 2

**Input:** `logs = ['ab', 'ac']`

**Output:** `''`

**Explanation:** Both abc and acb work.

### Example 3

**Input:** `logs = ['ab', 'ba']`

**Output:** `''`

**Explanation:** Each task would have to precede the other.

## Constraints

- There are at most 100000 logs and at most 100000 characters in total.
- Each log contains distinct lowercase English letters. Empty logs are allowed.
- With no observed tasks the answer is the empty string.

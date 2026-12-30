# Solution: Last Signal

## Hints

<details>
<summary>Hint 1</summary>

For each receiver, which source can reach it first? When has the last such arrival occurred?

</details>

<details>
<summary>Hint 2</summary>

The queue processes arrivals in nondecreasing minute order. All earlier layers have already expanded, so the first visit to a receiver is its earliest possible arrival.

</details>

## Baseline

Scanning the entire floor every minute costs quadratic time on a long corridor. Updating cells during the same scan can accidentally send the signal several steps in one minute.

## Key Insight & Algorithm

Queue every source at minute zero. Collect the receivers in a set. Remove a neighboring receiver as soon as it is queued and record its arrival time. When the queue empties, any receiver still waiting is unreachable.

The queue processes arrivals in nondecreasing minute order. All earlier layers have already expanded, so the first visit to a receiver is its earliest possible arrival.

## Worked Trace

`S..S` → minute 0 starts at columns 0 and 3 → minute 1 reaches columns 1 and 2 → no waiting cells remain.

## Complexity

For N cells, the initial scan and at most four neighbor checks per cell take O(N) expected time. The queue and set use O(N) space.

## Code

```python
class Solution:
    def lastSignal(self, grid: list[str]) -> int:
        from collections import deque

        queue = deque()
        waiting = set()
        for r, row in enumerate(grid):
            for c, cell in enumerate(row):
                if cell == "S":
                    queue.append((r, c, 0))
                elif cell == ".":
                    waiting.add((r, c))

        last = 0
        while queue:
            r, c, minute = queue.popleft()
            for x, y in ((r-1, c), (r+1, c), (r, c-1), (r, c+1)):
                if (x, y) in waiting:
                    waiting.remove((x, y))
                    last = minute + 1
                    queue.append((x, y, last))
        return -1 if waiting else last
```

## Related Problems

- Relay Time (`run pb 34`)
- Toll Route (`run pb 36`)

# Solution: Queue Peak

## Hints

<details>
<summary>Hint 1</summary>

Which events change the number waiting?

</details>

<details>
<summary>Hint 2</summary>

Track a nonnegative balance and the highest balance reached.

</details>

## Baseline

A service during an empty period cannot be saved to serve a future arrival.

## Key Insight & Algorithm

Track a nonnegative balance and the highest balance reached. Visitor identities never affect a count.

## Worked Trace

The initial service is unused. Two arrivals raise the count to 2 before the last service.

## Complexity

O(n) time and O(1) space.

## Code

```python
class Solution:
    def queuePeak(self, s: str) -> int:
        waiting = best = 0
        for event in s:
            waiting = waiting + 1 if event == "a" else max(0, waiting - 1)
            best = max(best, waiting)
        return best
```

## Related Problems

- Cache Misses (`run pb 49`)
- Relay Depth (`run pb 18`)

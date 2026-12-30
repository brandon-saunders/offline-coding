# Solution: Lit Minutes

## Hints

<details>
<summary>Hint 1</summary>

Where does new coverage begin when timers overlap?

</details>

<details>
<summary>Hint 2</summary>

Sort starts and keep the farthest end reached.

</details>

## Baseline

A nested timer must never move the frontier backward. Ignore gaps between timers.

## Key Insight & Algorithm

Sort starts and keep the farthest end reached. Each interval contributes only the part after both its start and that frontier.

## Worked Trace

The first timer adds three minutes. The second adds two new minutes after minute 4.

## Complexity

O(n log n) time and O(n) sorting space.

## Code

```python
class Solution:
    def litMinutes(self, slots: list[list[int]]) -> int:
        total = end = 0
        for start, stop in sorted(slots):
            total += max(0, stop - max(start, end))
            end = max(end, stop)
        return total
```

## Related Problems

- First Collision (`run pb 2`)
- Peak Minutes (`run pb 3`)

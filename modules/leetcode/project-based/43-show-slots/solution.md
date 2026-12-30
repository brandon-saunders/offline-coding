# Solution: Show Slots

## Hints

<details>
<summary>Hint 1</summary>

Which booking leaves the most future time available?

</details>

<details>
<summary>Hint 2</summary>

Sort by finish time.

</details>

## Baseline

Starting earliest can block many short bookings. Endpoints may touch.

## Key Insight & Algorithm

Sort by finish time. Replacing the first booking in an optimal schedule with the earliest finisher leaves all later bookings feasible. Repeat for the remaining time.

## Worked Trace

The first show ends just as the second starts, so both fit.

## Complexity

O(n log n) time and O(n) sorting space.

## Code

```python
class Solution:
    def showSlots(self, slots: list[list[int]]) -> int:
        end = count = 0
        for start, stop in sorted(slots, key=lambda pair: pair[1]):
            if start >= end:
                end = stop
                count += 1
        return count
```

## Related Problems

- First Collision (`run pb 2`)
- Lit Minutes (`run pb 44`)

# Solution: Signal Spacing

## Hints

<details>
<summary>Hint 1</summary>

Does a smaller gap ever make placement harder?

</details>

<details>
<summary>Hint 2</summary>

For a trial gap always take the earliest feasible next position.

</details>

## Baseline

A repeated position is still a separate entry. The answer may be zero and the upper midpoint must advance.

## Key Insight & Algorithm

For a trial gap always take the earliest feasible next position. By induction each choice leaves at least as much room as any alternative. Search for the greatest feasible gap.

## Worked Trace

The endpoints 0 and 9 give a gap of 9.

## Complexity

O(n log n + n log(R + 2)) time for range R and O(n) space.

## Code

```python
class Solution:
    def signalSpacing(self, a: list[int], k: int) -> int:
        a = sorted(a)
        low, high = 0, a[-1] - a[0]
        while low < high:
            gap = (low + high + 1) // 2
            last, used = a[0], 1
            for x in a[1:]:
                if x - last >= gap:
                    last = x
                    used += 1
            if used >= k:
                low = gap
            else:
                high = gap - 1
        return low
```

## Related Problems

- Crate Limit (`run pb 19`)
- Last Beacon (`run pb 20`)

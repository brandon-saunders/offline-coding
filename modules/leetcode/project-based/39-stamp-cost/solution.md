# Solution: Stamp Cost

## Hints

<details>
<summary>Hint 1</summary>

Which amount remains after taking the last stamp?

</details>

<details>
<summary>Hint 2</summary>

For every amount, try each possible last stamp.

</details>

## Baseline

Greedily using a largest stamp can leave an unreachable remainder. Zero costs no stamps.

## Key Insight & Algorithm

For every amount, try each possible last stamp. Positive values guarantee a smaller already solved remainder.

## Worked Trace

Two 3s pay 6. No single stamp covers it.

## Complexity

O(n + k²) time and O(k + 1) space after filtering and deduplicating denominations.

## Code

```python
class Solution:
    def stampCost(self, a: list[int], k: int) -> int:
        values = {v for v in a if v <= k}
        best = [0] + [k + 1] * k
        for x in range(1, k + 1):
            for v in values:
                if v <= x:
                    best[x] = min(best[x], best[x - v] + 1)
        return best[k] if best[k] <= k else -1
```

## Related Problems

- Kit Count (`run pb 31`)
- Shift Pay (`run pb 38`)

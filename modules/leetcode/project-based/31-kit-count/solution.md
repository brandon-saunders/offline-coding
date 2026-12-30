# Solution: Kit Count

## Hints

<details>
<summary>Hint 1</summary>

How many choices does each index offer?

</details>

<details>
<summary>Hint 2</summary>

Branch on taking or skipping each index.

</details>

## Baseline

Stopping at a remaining budget of zero ignores later zero-weight parts.

## Key Insight & Algorithm

Branch on taking or skipping each index. Every selection follows one unique path to a leaf. Prune a negative remaining budget.

## Worked Trace

Use either both unit parts or the part weighing 2.

## Complexity

O(2^n) time and O(n) recursion depth.

## Code

```python
class Solution:
    def kitCount(self, a: list[int], k: int) -> int:
        def ways(i, left):
            if left < 0:
                return 0
            if i == len(a):
                return int(left == 0)
            return ways(i + 1, left) + ways(i + 1, left - a[i])

        return ways(0, k)
```

## Related Problems

- Safe Codes (`run pb 32`)
- Stamp Cost (`run pb 39`)

# Solution: Warm Window

## Hints

<details>
<summary>Hint 1</summary>

What leaves and enters when the start moves by one?

</details>

<details>
<summary>Hint 2</summary>

Subtract the outgoing reading and add the incoming one.

</details>

## Baseline

Recomputing each sum takes O(nk) time. A greater-or-equal comparison favors later starts.

## Key Insight & Algorithm

Subtract the outgoing reading and add the incoming one. Update the winning index only on a strictly larger sum.

## Worked Trace

Both windows total 4. Index 0 wins the tie.

## Complexity

O(n) time and O(1) extra space.

## Code

```python
class Solution:
    def warmWindow(self, a: list[int], k: int) -> int:
        total = sum(a[i] for i in range(k))
        best, start = total, 0
        for i in range(k, len(a)):
            total += a[i] - a[i - k]
            if total > best:
                best, start = total, i - k + 1
        return start
```

## Related Problems

- Quiet Span (`run pb 11`)
- Full Palette (`run pb 13`)

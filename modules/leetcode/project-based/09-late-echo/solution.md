# Solution: Late Echo

## Hints

<details>
<summary>Hint 1</summary>

Which earlier occurrence gives the largest gap?

</details>

<details>
<summary>Hint 2</summary>

Record only the first tick for each value.

</details>

## Baseline

Overwriting a tick after every match loses the longest gap when a value appears three times.

## Key Insight & Algorithm

Record only the first tick for each value. For any later tick that first tick gives the largest possible gap.

## Worked Trace

The two 3s occur at ticks 0 and 2. Their separation is 2.

## Complexity

O(n) expected time and O(n) space.

## Code

```python
class Solution:
    def lateEcho(self, a: list[int]) -> int:
        first = {}
        best = 0
        for i, value in enumerate(a):
            first.setdefault(value, i)
            best = max(best, i - first[value])
        return best
```

## Related Problems

- Solo Badges (`run pb 8`)
- Next Surge (`run pb 17`)

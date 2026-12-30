# Solution: Shared Stops

## Hints

<details>
<summary>Hint 1</summary>

Can the smaller stop appear later on the other route?

</details>

<details>
<summary>Hint 2</summary>

Advance the smaller cursor because its value cannot appear later on the other route.

</details>

## Baseline

Advancing both cursors on a mismatch can skip a future match.

## Key Insight & Algorithm

Advance the smaller cursor because its value cannot appear later on the other route. Count a match only once per distinct value.

## Worked Trace

Stop 1 occurs twice on the first route but contributes one shared stop.

## Complexity

O(n + m) time and O(1) space.

## Code

```python
class Solution:
    def sharedStops(self, a: list[int], b: list[int]) -> int:
        i = j = count = 0
        last = None
        while i < len(a) and j < len(b):
            if a[i] == b[j]:
                if a[i] != last:
                    count += 1
                    last = a[i]
                i += 1
                j += 1
            elif a[i] < b[j]:
                i += 1
            else:
                j += 1
        return count
```

## Related Problems

- Dock Pairs (`run pb 14`)
- Stock Gap (`run pb 10`)

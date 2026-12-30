# Solution: Handoff Count

## Hints

<details>
<summary>Hint 1</summary>

When does delivery stop finding new depots?

</details>

<details>
<summary>Hint 2</summary>

Mark each depot on arrival.

</details>

## Baseline

An isolated loop elsewhere contributes nothing. A negative index in Python would silently jump to the last entry.

## Key Insight & Algorithm

Mark each depot on arrival. A repeat leads along the same route forever, so the set is complete.

## Worked Trace

The parcel visits 0 and 1 before coming back to 0.

## Complexity

O(n) time and space.

## Code

```python
class Solution:
    def handoffCount(self, a: list[int]) -> int:
        seen = set()
        i = 0 if a else -1
        while i != -1 and i not in seen:
            seen.add(i)
            i = a[i]
        return len(seen)
```

## Related Problems

- Chain Loop (`run pb 22`)
- Tower Height (`run pb 24`)

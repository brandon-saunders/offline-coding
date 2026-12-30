# Solution: Busy Floor

## Hints

<details>
<summary>Hint 1</summary>

How can node counts be grouped by depth?

</details>

<details>
<summary>Hint 2</summary>

Append child depths in input order, then count how often each depth occurs.

</details>

## Baseline

The last node need not be deepest. A chain has equal occupancy on every floor.

## Key Insight & Algorithm

Append child depths in input order, then count how often each depth occurs. Compare tied counts by smaller depth.

## Worked Trace

Two siblings occupy floor 1, twice the occupancy of floor 0.

## Complexity

O(n) time and space.

## Code

```python
class Solution:
    def busyFloor(self, a: list[int]) -> int:
        depths = [0]
        for p in a:
            depths.append(depths[p] + 1)
        counts = [0] * len(depths)
        for d in depths:
            counts[d] += 1
        return counts.index(max(counts))
```

## Related Problems

- Tower Height (`run pb 24`)
- Leaf Load (`run pb 26`)

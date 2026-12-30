# Solution: Taxi Reach

## Hints

<details>
<summary>Hint 1</summary>

How can you remove absolute values using signed sums?

</details>

<details>
<summary>Hint 2</summary>

For any pair either the sum or difference of their coordinate changes attains the Manhattan distance in absolute value.

</details>

## Baseline

The minimum x and minimum y may occur at different stops. Bounding-box corners may be absent.

## Key Insight & Algorithm

For any pair either the sum or difference of their coordinate changes attains the Manhattan distance in absolute value. Compare the ranges of x+y and x−y.

## Worked Trace

The horizontal change is 2 and the vertical change is 1.

## Complexity

O(n) time and O(1) extra space.

## Code

```python
class Solution:
    def taxiReach(self, points: list[list[int]]) -> int:
        if not points:
            return 0
        best = 0
        for sign in (1, -1):
            high = max(x + sign * y for x, y in points)
            low = min(x + sign * y for x, y in points)
            best = max(best, high - low)
        return best
```

## Related Problems

- Tile Cuts (`run pb 45`)
- Signal Spacing (`run pb 21`)

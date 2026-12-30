# Solution: Last Beacon

## Hints

<details>
<summary>Hint 1</summary>

Which values belong to the left of the search boundary?

</details>

<details>
<summary>Hint 2</summary>

Find the first position strictly beyond range.

</details>

## Baseline

Searching for an exact match fails when k falls between readings.

## Key Insight & Algorithm

Find the first position strictly beyond range. Its predecessor is the last reachable index.

## Worked Trace

Both 2s are reachable and 5 is too far. The second 2 has index 1.

## Complexity

O(log(n + 1)) time and O(1) space.

## Code

```python
class Solution:
    def lastBeacon(self, a: list[int], k: int) -> int:
        from bisect import bisect_right

        return bisect_right(a, k) - 1
```

## Related Problems

- Crate Limit (`run pb 19`)
- Signal Spacing (`run pb 21`)

# Solution: Crate Limit

## Hints

<details>
<summary>Hint 1</summary>

If a capacity works, what about a larger one?

</details>

<details>
<summary>Hint 2</summary>

Fill each trip as far as possible.

</details>

## Baseline

An average load is only a lower bound. Crates cannot be split.

## Key Insight & Algorithm

Fill each trip as far as possible. No other first trip can cover more crates. Repeat on the remainder and binary search the first capacity needing at most k trips.

## Worked Trace

A capacity of 3 allows loads [3] and [1,2]. The first crate rules out anything smaller.

## Complexity

O(n log(S + 2)) time for total weight S and O(1) space.

## Code

```python
class Solution:
    def crateLimit(self, a: list[int], k: int) -> int:
        low, high = max(a, default=0), sum(a)
        while low < high:
            mid = (low + high) // 2
            trips, load = 1, 0
            for x in a:
                if load + x > mid:
                    trips += 1
                    load = 0
                load += x
            if trips <= k:
                high = mid
            else:
                low = mid + 1
        return low
```

## Related Problems

- Last Beacon (`run pb 20`)
- Signal Spacing (`run pb 21`)

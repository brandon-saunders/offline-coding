# Solution: Splice Bill

## Hints

<details>
<summary>Hint 1</summary>

Which reels should participate in the most merges?

</details>

<details>
<summary>Hint 2</summary>

In the merge tree each length contributes once per ancestor.

</details>

## Baseline

Combining the largest first repeatedly charges for the most expensive lengths. A lone reel is already complete.

## Key Insight & Algorithm

In the merge tree each length contributes once per ancestor. Two smallest lengths can occupy deepest sibling positions by exchanging them with heavier leaves. Merge those siblings and repeat.

## Worked Trace

Join 1 and 2 for 3. Joining the two 3s costs 6 more.

## Complexity

O(n log n) time and O(n) space.

## Code

```python
class Solution:
    def spliceBill(self, a: list[int]) -> int:
        import heapq

        pool = a.copy()
        heapq.heapify(pool)
        cost = 0
        while len(pool) > 1:
            size = heapq.heappop(pool) + heapq.heappop(pool)
            cost += size
            heapq.heappush(pool, size)
        return cost
```

## Related Problems

- Cooling Rack (`run pb 30`)
- Cable Budget (`run pb 35`)

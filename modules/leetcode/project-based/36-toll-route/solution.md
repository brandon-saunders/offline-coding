# Solution: Toll Route

## Hints

<details>
<summary>Hint 1</summary>

What makes the cheapest pending cost final?

</details>

<details>
<summary>Hint 2</summary>

Expand the cheapest pending route.

</details>

## Baseline

A direct route can cost more than several hops. First discovery can be improved.

## Key Insight & Algorithm

Expand the cheapest pending route. Nonnegative tolls ensure no later detour can beat a settled cost. Push improved costs and skip outdated entries.

## Worked Trace

Travel from 0 to 1 costs 5.

## Complexity

O(n + m log(m + 1)) time and O(n + m) space for m lanes.

## Code

```python
class Solution:
    def tollRoute(self, n: int, edges: list[list[int]]) -> int:
        import heapq

        links = [[] for _ in range(n)]
        for u, v, fee in edges:
            links[u].append((v, fee))
        best = [float("inf")] * n
        best[0] = 0
        queue = [(0, 0)]
        while queue:
            cost, u = heapq.heappop(queue)
            if cost != best[u]:
                continue
            if u == n - 1:
                return cost
            for v, fee in links[u]:
                if cost + fee < best[v]:
                    best[v] = cost + fee
                    heapq.heappush(queue, (cost + fee, v))
        return -1
```

## Related Problems

- Relay Time (`run pb 34`)
- Cable Budget (`run pb 35`)

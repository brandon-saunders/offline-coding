# Solution: Cable Budget

## Hints

<details>
<summary>Hint 1</summary>

When is a cheap cable redundant?

</details>

<details>
<summary>Hint 2</summary>

Process edges by cost.

</details>

## Baseline

A cheap cycle adds no connectivity. Count successful unions and check that there are n − 1.

## Key Insight & Algorithm

Process edges by cost. The cheapest edge crossing between two current components can replace a crossing edge in any optimal tree without increasing cost. Merge components using their roots.

## Worked Trace

The only link connects both buildings for 4.

## Complexity

O(n + m log(m + 1)) time and O(n + m) space for m links with union by size.

## Code

```python
class Solution:
    def cableBudget(self, n: int, edges: list[list[int]]) -> int:
        parent = list(range(n))
        size = [1] * n

        def find(i):
            while i != parent[i]:
                parent[i] = parent[parent[i]]
                i = parent[i]
            return i

        total = used = 0
        for u, v, cost in sorted(edges, key=lambda e: e[2]):
            x, y = find(u), find(v)
            if x == y:
                continue
            if size[x] < size[y]:
                x, y = y, x
            parent[y] = x
            size[x] += size[y]
            used += 1
            total += cost
        return total if used == n - 1 else -1
```

## Related Problems

- Backup Links (`run pb 4`)
- Toll Route (`run pb 36`)

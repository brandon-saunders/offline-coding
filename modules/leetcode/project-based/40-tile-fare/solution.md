# Solution: Tile Fare

## Hints

<details>
<summary>Hint 1</summary>

Where could you have been before reaching a tile?

</details>

<details>
<summary>Hint 2</summary>

Sweep row by row.

</details>

## Baseline

Treat missing neighbors as unreachable so a route cannot start midway along an edge.

## Key Insight & Algorithm

Sweep row by row. The current entry still holds the cost from above, while the previous entry holds the cost from the left. Take the cheaper and add the fare.

## Worked Trace

Going down then right costs 1 + 1 + 2. Right then down costs 6.

## Complexity

O(rows × columns) time and O(columns) space.

## Code

```python
class Solution:
    def tileFare(self, grid: list[list[int]]) -> int:
        cost = [float("inf")] * len(grid[0])
        cost[0] = 0
        for row in grid:
            for j, fee in enumerate(row):
                if j:
                    cost[j] = min(cost[j], cost[j - 1])
                cost[j] += fee
        return cost[-1]
```

## Related Problems

- Dark Square (`run pb 41`)
- Sync Length (`run pb 42`)

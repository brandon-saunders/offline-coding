# Solution: Dark Square

## Hints

<details>
<summary>Hint 1</summary>

Which three squares must meet behind a dark corner?

</details>

<details>
<summary>Hint 2</summary>

Store the largest dark square ending at each cell.

</details>

## Baseline

Ignoring the diagonal can admit a lit upper-left corner. Return side length, not area.

## Key Insight & Algorithm

Store the largest dark square ending at each cell. A dark cell extends the minimum of the left, upper and upper-left squares because their union covers every other cell of the new square.

## Worked Trace

All four panels are dark, so the full square has side 2.

## Complexity

O(rows × columns) time and O(columns) space.

## Code

```python
class Solution:
    def darkSquare(self, grid: list[list[int]]) -> int:
        prev = [0] * (len(grid[0]) + 1)
        best = 0
        for row in grid:
            cur = [0]
            for j, light in enumerate(row, 1):
                side = 0 if light else 1 + min(cur[-1], prev[j], prev[j - 1])
                cur.append(side)
                best = max(best, side)
            prev = cur
        return best
```

## Related Problems

- Tile Fare (`run pb 40`)
- Sync Length (`run pb 42`)

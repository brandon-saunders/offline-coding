# Solution: Panel Plans

## Hints

<details>
<summary>Hint 1</summary>

What lengths are possible for the last panel?

</details>

<details>
<summary>Hint 2</summary>

Classify layouts by the final panel.

</details>

## Baseline

A zero-length remainder contributes one valid finish. A negative remainder contributes none.

## Key Insight & Algorithm

Classify layouts by the final panel. Removing it gives an arbitrary layout of the remaining length, and the two classes are disjoint.

## Worked Trace

Choose one long panel or three short panels.

## Complexity

O(n) additions and O(n) stored counts.

## Code

```python
class Solution:
    def panelPlans(self, n: int) -> int:
        ways = [1]
        for i in range(1, n + 1):
            ways.append(ways[-1] + (ways[i - 3] if i >= 3 else 0))
        return ways[n]
```

## Related Problems

- Shift Pay (`run pb 38`)
- Safe Codes (`run pb 32`)

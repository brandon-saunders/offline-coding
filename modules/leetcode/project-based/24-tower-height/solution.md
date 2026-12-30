# Solution: Tower Height

## Hints

<details>
<summary>Hint 1</summary>

Which heights are already known when attaching a new node?

</details>

<details>
<summary>Hint 2</summary>

Each parent comes before its children, so its depth is known when the child arrives.

</details>

## Baseline

Counting edges gives zero for a single section. Walking every path separately is quadratic on a chain.

## Key Insight & Algorithm

Each parent comes before its children, so its depth is known when the child arrives. Add one to the maximum depth to count nodes.

## Worked Trace

The empty parent list still describes one base.

## Complexity

O(n) time and space.

## Code

```python
class Solution:
    def towerHeight(self, a: list[int]) -> int:
        depths = [0]
        for p in a:
            depths.append(depths[p] + 1)
        return max(depths) + 1
```

## Related Problems

- Busy Floor (`run pb 25`)
- Leaf Load (`run pb 26`)

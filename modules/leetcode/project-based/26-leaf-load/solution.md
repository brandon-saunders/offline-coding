# Solution: Leaf Load

## Hints

<details>
<summary>Hint 1</summary>

Which nodes must occur as a parent?

</details>

<details>
<summary>Hint 2</summary>

Every internal node occurs in the parent array at least once.

</details>

## Baseline

Subtracting one per link counts a parent repeatedly when it has several children.

## Key Insight & Algorithm

Every internal node occurs in the parent array at least once. Subtract the number of distinct parents from the total nodes.

## Worked Trace

The base has no children in a one-node tree.

## Complexity

O(n) expected time and O(n) space.

## Code

```python
class Solution:
    def leafLoad(self, a: list[int]) -> int:
        return len(a) + 1 - len(set(a))
```

## Related Problems

- Tower Height (`run pb 24`)
- Busy Floor (`run pb 25`)

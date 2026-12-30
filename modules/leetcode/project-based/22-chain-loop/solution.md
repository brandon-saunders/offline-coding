# Solution: Chain Loop

## Hints

<details>
<summary>Hint 1</summary>

What does the first repeated cell tell you?

</details>

<details>
<summary>Hint 2</summary>

Record each arrival step.

</details>

## Baseline

Counting all visited cells also counts the path before the cycle.

## Key Insight & Algorithm

Record each arrival step. Returning to a cell subtracts the length of the initial path from the total walk length.

## Worked Trace

The walk is 0, 1, 2, 1. The loop is 1 to 2 and back.

## Complexity

O(n) time and O(n) space.

## Code

```python
class Solution:
    def chainLoop(self, a: list[int]) -> int:
        seen = {}
        i = 0 if a else -1
        while i != -1 and i not in seen:
            seen[i] = len(seen)
            i = a[i]
        return 0 if i == -1 else len(seen) - seen[i]
```

## Related Problems

- Handoff Count (`run pb 23`)
- Radio Groups (`run pb 33`)

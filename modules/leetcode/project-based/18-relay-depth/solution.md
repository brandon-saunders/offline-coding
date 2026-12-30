# Solution: Relay Depth

## Hints

<details>
<summary>Hint 1</summary>

What information about open relays is actually needed?

</details>

<details>
<summary>Hint 2</summary>

Only the stack size affects the answer.

</details>

## Baseline

The final balance is always zero. Record the maximum during the scan.

## Key Insight & Algorithm

Only the stack size affects the answer. An opening adds one and a closing subtracts one.

## Worked Trace

Depths are 1, 2, 1, 0. The peak is 2.

## Complexity

O(n) time and O(1) space.

## Code

```python
class Solution:
    def relayDepth(self, s: str) -> int:
        depth = best = 0
        for ch in s:
            depth += 1 if ch == "u" else -1
            best = max(best, depth)
        return best
```

## Related Problems

- Echo Fold (`run pb 16`)
- Queue Peak (`run pb 50`)

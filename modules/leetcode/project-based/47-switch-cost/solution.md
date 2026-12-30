# Solution: Switch Cost

## Hints

<details>
<summary>Hint 1</summary>

Which mask marks exactly the switches that differ?

</details>

<details>
<summary>Hint 2</summary>

XOR produces a one precisely at each differing position.

</details>

## Baseline

Integer subtraction allows borrowing across bits. Each switch operates independently.

## Key Insight & Algorithm

XOR produces a one precisely at each differing position. Every such bit must flip once, and flipping each once suffices.

## Worked Trace

011 and 101 differ at the two leftmost positions.

## Complexity

O(1) time and space for the bounded 20-bit masks.

## Code

```python
class Solution:
    def switchCost(self, a: int, b: int) -> int:
        return (a ^ b).bit_count()
```

## Related Problems

- Odd Lights (`run pb 48`)
- Safe Codes (`run pb 32`)

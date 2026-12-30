# Solution: Safe Codes

## Hints

<details>
<summary>Hint 1</summary>

Which bit limits the next choice?

</details>

<details>
<summary>Hint 2</summary>

Build a prefix one bit at a time.

</details>

## Baseline

Forbidding a one at the start drops valid codes. A completed prefix contributes one choice.

## Key Insight & Algorithm

Build a prefix one bit at a time. Zero is always legal. Permit a one only after zero or at the beginning.

## Worked Trace

The five codes are 000, 001, 010, 100 and 101.

## Complexity

O(2^n) time as an upper bound and O(n) stack space.

## Code

```python
class Solution:
    def safeCodes(self, n: int) -> int:
        def extend(left, allowed):
            if not left:
                return 1
            count = extend(left - 1, True)
            if allowed:
                count += extend(left - 1, False)
            return count

        return extend(n, True)
```

## Related Problems

- Kit Count (`run pb 31`)
- Panel Plans (`run pb 37`)

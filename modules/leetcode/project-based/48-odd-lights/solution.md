# Solution: Odd Lights

## Hints

<details>
<summary>Hint 1</summary>

What is the net effect of two identical toggles?

</details>

<details>
<summary>Hint 2</summary>

Accumulate masks with XOR.

</details>

## Baseline

OR loses cancellations. Repeating a mask twice cancels every effect.

## Key Insight & Algorithm

Accumulate masks with XOR. Each bit of the accumulator tracks the parity of all toggles so far. Count the final one bits.

## Worked Trace

Mask 3 turns on two lights. Mask 1 turns the lower one off.

## Complexity

O(n) time and O(1) space for bounded masks.

## Code

```python
class Solution:
    def oddLights(self, a: list[int]) -> int:
        state = 0
        for mask in a:
            state ^= mask
        return state.bit_count()
```

## Related Problems

- Switch Cost (`run pb 47`)
- Solo Badges (`run pb 8`)

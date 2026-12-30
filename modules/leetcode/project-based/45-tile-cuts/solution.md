# Solution: Tile Cuts

## Hints

<details>
<summary>Hint 1</summary>

What must the side divide evenly?

</details>

<details>
<summary>Hint 2</summary>

The side divides both dimensions.

</details>

## Baseline

The greatest common divisor is a length. The answer counts tiles.

## Key Insight & Algorithm

The side divides both dimensions. The greatest common divisor therefore gives the largest valid side. Multiply the number of columns by the number of rows.

## Worked Trace

A side of 2 gives three columns and two rows.

## Complexity

O(log(min(w,h) + 1)) arithmetic operations and O(1) space.

## Code

```python
class Solution:
    def tileCuts(self, w: int, h: int) -> int:
        from math import gcd

        side = gcd(w, h)
        return (w // side) * (h // side)
```

## Related Problems

- Taxi Reach (`run pb 46`)
- Stamp Cost (`run pb 39`)

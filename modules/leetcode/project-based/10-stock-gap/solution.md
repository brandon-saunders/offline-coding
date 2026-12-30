# Solution: Stock Gap

## Hints

<details>
<summary>Hint 1</summary>

How many requests can each product satisfy?

</details>

<details>
<summary>Hint 2</summary>

Subtract the inventory counts from the request counts.

</details>

## Baseline

A set collapses multiple units of a product into one. Surplus of another product cannot cover a shortage.

## Key Insight & Algorithm

Subtract the inventory counts from the request counts. Only positive differences contribute to the shortage.

## Worked Trace

There is one unit of product 1 for two requests. One request remains.

## Complexity

O(n + m) expected time and space for the two sequences.

## Code

```python
class Solution:
    def stockGap(self, a: list[int], b: list[int]) -> int:
        from collections import Counter

        return sum((Counter(b) - Counter(a)).values())
```

## Related Problems

- Solo Badges (`run pb 8`)
- Shared Stops (`run pb 15`)

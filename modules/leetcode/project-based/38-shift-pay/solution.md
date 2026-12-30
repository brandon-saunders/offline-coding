# Solution: Shift Pay

## Hints

<details>
<summary>Hint 1</summary>

Which earlier schedule can precede a paid shift?

</details>

<details>
<summary>Hint 2</summary>

For each day compare skipping it with taking its pay plus the optimum ending three days earlier.

</details>

## Baseline

Comparing only adjacent shifts permits an illegal one-day break.

## Key Insight & Algorithm

For each day compare skipping it with taking its pay plus the optimum ending three days earlier. Retain the last three prefix optima.

## Worked Trace

Days 0 and 3 pay 4 and 5, leaving days 1 and 2 free.

## Complexity

O(n) time and O(1) space.

## Code

```python
class Solution:
    def shiftPay(self, a: list[int]) -> int:
        old, mid, best = 0, 0, 0
        for pay in a:
            old, mid, best = mid, best, max(best, old + pay)
        return best
```

## Related Problems

- Panel Plans (`run pb 37`)
- Stamp Cost (`run pb 39`)

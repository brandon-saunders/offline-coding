# Solution: Solo Badges

## Hints

<details>
<summary>Hint 1</summary>

Which count distinguishes a single scan from a repeat?

</details>

<details>
<summary>Hint 2</summary>

Keep a count per badge.

</details>

## Baseline

Counting each badge by rescanning the log takes quadratic time. A third scan still disqualifies a badge.

## Key Insight & Algorithm

Keep a count per badge. A badge is eligible only when its final count is one.

## Worked Trace

Badge 2 appears twice. Only badge 3 qualifies.

## Complexity

O(n) expected time and O(n) space.

## Code

```python
class Solution:
    def soloBadges(self, a: list[int]) -> int:
        from collections import Counter

        return sum(count == 1 for count in Counter(a).values())
```

## Related Problems

- Late Echo (`run pb 9`)
- Stock Gap (`run pb 10`)

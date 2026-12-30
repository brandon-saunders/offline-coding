# Solution: Sync Length

## Hints

<details>
<summary>Hint 1</summary>

How many output positions do equal final letters require?

</details>

<details>
<summary>Hint 2</summary>

For equal final letters append one shared letter to the two shorter prefixes.

</details>

## Baseline

A common subsequence may skip letters. Looking only at matching suffixes misses earlier shared events.

## Key Insight & Algorithm

For equal final letters append one shared letter to the two shorter prefixes. Otherwise the final letter comes from one log, so try shortening either prefix and keep the cheaper choice.

## Worked Trace

The log abc preserves ab and bc by sharing b.

## Complexity

O((n + 1)(m + 1)) time and O(m + 1) space for lengths n and m.

## Code

```python
class Solution:
    def syncLength(self, a: str, b: str) -> int:
        prev = list(range(len(b) + 1))
        for i, x in enumerate(a, 1):
            cur = [i]
            for j, y in enumerate(b, 1):
                cost = prev[j - 1] if x == y else min(prev[j], cur[-1])
                cur.append(1 + cost)
            prev = cur
        return prev[-1]
```

## Related Problems

- Tile Fare (`run pb 40`)
- Prefix Crowd (`run pb 27`)

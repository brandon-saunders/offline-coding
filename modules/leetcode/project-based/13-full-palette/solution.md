# Solution: Full Palette

## Hints

<details>
<summary>Hint 1</summary>

When is a color lost as the window shrinks?

</details>

<details>
<summary>Hint 2</summary>

Expand until every color has positive count, then shrink while coverage holds.

</details>

## Baseline

Removing one copy of a repeated color need not break coverage. Delete a counter only at zero.

## Key Insight & Algorithm

Expand until every color has positive count, then shrink while coverage holds. Each minimal covering segment is considered at its right end.

## Worked Trace

The first three letters contain a, b and c. Fewer than three cannot show all colors.

## Complexity

O(n) time and O(1) space for the fixed alphabet.

## Code

```python
class Solution:
    def fullPalette(self, s: str) -> int:
        need = len(set(s))
        counts = {}
        left, best = 0, len(s)
        for right, c in enumerate(s):
            counts[c] = counts.get(c, 0) + 1
            while len(counts) == need:
                best = min(best, right - left + 1)
                first = s[left]
                counts[first] -= 1
                if not counts[first]:
                    del counts[first]
                left += 1
        return best
```

## Related Problems

- Quiet Span (`run pb 11`)
- Prefix Crowd (`run pb 27`)

# Solution: Dock Pairs

## Hints

<details>
<summary>Hint 1</summary>

Which crate has the fewest possible partners?

</details>

<details>
<summary>Hint 2</summary>

Pair the lightest with the heaviest whenever they fit.

</details>

## Baseline

When even the lightest cannot accompany the heaviest, discard only the heaviest.

## Key Insight & Algorithm

Pair the lightest with the heaviest whenever they fit. If both already had partners in an optimal pairing, pair the displaced partners together. The former partner of the heaviest can carry the other displaced partner because that crate is no heavier. If only one had a partner, simply swap.

## Worked Trace

Pair 1 with 4. The remaining 3 cannot ride alone.

## Complexity

O(n log n) time and O(n) space for sorting.

## Code

```python
class Solution:
    def dockPairs(self, a: list[int], k: int) -> int:
        a = sorted(a)
        left, right, pairs = 0, len(a) - 1, 0
        while left < right:
            if a[left] + a[right] <= k:
                pairs += 1
                left += 1
            right -= 1
        return pairs
```

## Related Problems

- Shared Stops (`run pb 15`)
- Show Slots (`run pb 43`)

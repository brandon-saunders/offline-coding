# Solution: Quiet Span

## Hints

<details>
<summary>Hint 1</summary>

What changes when the left edge passes a zero?

</details>

<details>
<summary>Hint 2</summary>

Track the number of noisy samples.

</details>

## Baseline

One noisy sample can force removal of several leading zeros. A single shrink may leave the window invalid.

## Key Insight & Algorithm

Track the number of noisy samples. Advance the left edge only while over budget, leaving the longest legal suffix at each right edge.

## Worked Trace

Only the middle sample is noisy, so all three fit.

## Complexity

O(n) time because each boundary advances at most n times. O(1) space.

## Code

```python
class Solution:
    def quietSpan(self, a: list[int], k: int) -> int:
        left = noisy = best = 0
        for right, value in enumerate(a):
            noisy += value != 0
            while noisy > k:
                noisy -= a[left] != 0
                left += 1
            best = max(best, right - left + 1)
        return best
```

## Related Problems

- Warm Window (`run pb 12`)
- Full Palette (`run pb 13`)

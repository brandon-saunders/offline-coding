# Solution: First Collision

## Hints

<details>
<summary>Hint 1</summary>

At what kind of boundary can the active count first rise to two?

</details>

<details>
<summary>Hint 2</summary>

Before the first collision, all processed slots are disjoint. Their ends increase, so the latest end is the only one that could reach the next start.

</details>

## Baseline

Checking every pair and minimizing the later start costs O(n²). Returning on the first conflict in input order can miss an earlier collision.

## Key Insight & Algorithm

Sort by start. Keep the last end, initially zero. Return the first start strictly below that end. Otherwise replace the end and continue. If the scan finishes, return `-1`.

Before the first collision, all processed slots are disjoint. Their ends increase, so the latest end is the only one that could reach the next start.

## Worked Trace

`[4,7), [1,5)` → sort → `[1,5), [4,7)` → store end 5 → start 4 is earlier than 5 → return 4.

## Complexity

Sorting n slots costs O(n log n) time and O(n) space for the sorted copy. The scan takes O(n) time.

## Code

```python
class Solution:
    def firstCollision(self, slots: list[list[int]]) -> int:
        end = 0
        for start, stop in sorted(slots):
            if start < end:
                return start
            end = stop
        return -1
```

## Related Problems

- Show Slots (`run pb 43`)
- Lit Minutes (`run pb 44`)

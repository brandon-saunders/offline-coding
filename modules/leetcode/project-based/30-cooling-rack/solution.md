# Solution: Cooling Rack

## Hints

<details>
<summary>Hint 1</summary>

Which rack entry changes after a round?

</details>

<details>
<summary>Hint 2</summary>

Negate the readings to expose a maximum at the heap root.

</details>

## Baseline

Floor division of a negative odd number rounds in the wrong direction. Restore the sign before halving.

## Key Insight & Algorithm

Negate the readings to expose a maximum at the heap root. Replace the root with the negated cooled value each round.

## Worked Trace

8 drops to 4 and then 2. The untouched 3 brings the total to 5.

## Complexity

O(n + k log(n + 1)) time and O(n) space.

## Code

```python
class Solution:
    def coolingRack(self, a: list[int], k: int) -> int:
        import heapq

        if not a:
            return 0
        rack = [-x for x in a]
        heapq.heapify(rack)
        for _ in range(k):
            heapq.heapreplace(rack, -((-rack[0]) // 2))
        return -sum(rack)
```

## Related Problems

- Splice Bill (`run pb 29`)
- Toll Route (`run pb 36`)

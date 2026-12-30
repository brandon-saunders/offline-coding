# Solution: Cache Misses

## Hints

<details>
<summary>Hint 1</summary>

What changes on a hit even if the cache stays full?

</details>

<details>
<summary>Hint 2</summary>

Store one ordered entry per resident.

</details>

## Baseline

Evicting in insertion order ignores hits. Capacity zero immediately removes every insertion.

## Key Insight & Algorithm

Store one ordered entry per resident. Move hits to the newest end and remove the oldest entry after any overflow.

## Worked Trace

The first two requests miss. The third finds 1 still resident.

## Complexity

O(n) expected time and O(min(n,k) + 1) space.

## Code

```python
class Solution:
    def cacheMisses(self, a: list[int], k: int) -> int:
        from collections import OrderedDict

        cache = OrderedDict()
        misses = 0
        for x in a:
            if x in cache:
                cache.move_to_end(x)
            else:
                misses += 1
                cache[x] = None
                if len(cache) > k:
                    cache.popitem(last=False)
        return misses
```

## Related Problems

- Queue Peak (`run pb 50`)
- Solo Badges (`run pb 8`)

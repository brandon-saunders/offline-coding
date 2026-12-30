# Solution: Radio Groups

## Hints

<details>
<summary>Hint 1</summary>

How much of a network does one traversal discover?

</details>

<details>
<summary>Hint 2</summary>

Start a traversal at every still unseen radio.

</details>

## Baseline

Iterating only over edge endpoints omits isolated radios. Mark nodes before pushing them.

## Key Insight & Algorithm

Start a traversal at every still unseen radio. It marks precisely the reachable group before another start is chosen.

## Worked Trace

Radios 0 and 1 form one group. Radio 2 is alone.

## Complexity

O(n + m) time and space for m links.

## Code

```python
class Solution:
    def radioGroups(self, n: int, edges: list[list[int]]) -> int:
        links = [[] for _ in range(n)]
        for u, v in edges:
            links[u].append(v)
            links[v].append(u)
        seen = set()
        groups = 0
        for i in range(n):
            if i in seen:
                continue
            groups += 1
            seen.add(i)
            pending = [i]
            while pending:
                for v in links[pending.pop()]:
                    if v not in seen:
                        seen.add(v)
                        pending.append(v)
        return groups
```

## Related Problems

- Backup Links (`run pb 4`)
- Isolated Pairs (`run pb 5`)

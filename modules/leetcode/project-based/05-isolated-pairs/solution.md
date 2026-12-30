# Solution: Isolated Pairs

## Hints

<details>
<summary>Hint 1</summary>

Can you replace every group of mutually reachable sensors with a single number?

</details>

<details>
<summary>Hint 2</summary>

After removing a group from the remaining count, all remaining sensors belong to later components. Every cross-component pair is counted when the first of its two components is processed.

</details>

## Baseline

Running a traversal from each starting sensor costs O(n(n + m)) for m links and counts each unreachable pair twice.

## Key Insight & Algorithm

Build an adjacency list. Walk from each unseen vertex using an explicit stack, marking vertices as they enter. Subtract the component size from the remaining population and add their product to the answer.

After removing a group from the remaining count, all remaining sensors belong to later components. Every cross-component pair is counted when the first of its two components is processed.

## Worked Trace

Sizes `2, 2` → remove the first 2 from 4 → add 2 × 2 → remove the final 2 → add 2 × 0. Total 4.

## Complexity

Each vertex enters the stack once and each link is inspected twice. Time and space are O(n + m) for n vertices and m links.

## Code

```python
class Solution:
    def isolatedPairs(self, n: int, links: list[list[int]]) -> int:
        adj = [[] for _ in range(n)]
        for u, v in links:
            adj[u].append(v)
            adj[v].append(u)

        seen = set()
        remaining = n
        answer = 0
        for start in range(n):
            if start in seen:
                continue
            stack = [start]
            seen.add(start)
            size = 0
            while stack:
                size += 1
                for v in adj[stack.pop()]:
                    if v not in seen:
                        seen.add(v)
                        stack.append(v)
            remaining -= size
            answer += size * remaining
        return answer
```

## Related Problems

- Radio Groups (`run pb 33`)
- Relay Time (`run pb 34`)

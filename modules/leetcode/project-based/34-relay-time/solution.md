# Solution: Relay Time

## Hints

<details>
<summary>Hint 1</summary>

Which nodes can receive a message in exactly one more hop?

</details>

<details>
<summary>Hint 2</summary>

Use a queue to process nodes in increasing hop count.

</details>

## Baseline

Reverse travel is unavailable unless a reverse edge exists. Start and goal can coincide.

## Key Insight & Algorithm

Use a queue to process nodes in increasing hop count. First discovery gives the shortest route because all edges cost one tick.

## Worked Trace

The link from 0 reaches the destination after one tick.

## Complexity

O(n + m) time and space for m links.

## Code

```python
class Solution:
    def relayTime(self, n: int, edges: list[list[int]]) -> int:
        from collections import deque

        links = [[] for _ in range(n)]
        for u, v in edges:
            links[u].append(v)
        distance = [-1] * n
        distance[0] = 0
        queue = deque([0])
        while queue:
            u = queue.popleft()
            for v in links[u]:
                if distance[v] == -1:
                    distance[v] = distance[u] + 1
                    queue.append(v)
        return distance[-1]
```

## Related Problems

- Last Signal (`run pb 6`)
- Toll Route (`run pb 36`)

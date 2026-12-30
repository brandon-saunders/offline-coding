# Solution: Forced Build Order

## Hints

<details>
<summary>Hint 1</summary>

After a fixed prefix of tasks has run, which tasks could legally come next?

</details>

<details>
<summary>Hint 2</summary>

The ready set contains exactly the tasks with no remaining prerequisites. In an acyclic graph, either of two ready tasks can start a valid continuation. If a cycle exists, no order works. Thus more than one ready task always rules out a unique solution.

</details>

## Baseline

Trying all task permutations takes factorial time. A conventional topological sort produces one order on an acyclic graph but may silently choose between multiple valid candidates.

## Key Insight & Algorithm

Register every observed task. Add each distinct adjacent edge once and count incoming edges. Repeatedly remove the sole ready task, decrementing its children’s counts. Reject multiple choices and check that the output contains every vertex to catch cycles.

The ready set contains exactly the tasks with no remaining prerequisites. In an acyclic graph, either of two ready tasks can start a valid continuation. If a cycle exists, no order works. Thus more than one ready task always rules out a unique solution.

## Worked Trace

`ac, cb` → edges `a → c → b` → ready sets `{a}`, `{c}`, `{b}` → output `acb`. For `ab, ac`, removing a exposes `{b,c}`, so the answer is empty.

## Complexity

For L logs with C characters, V tasks and E distinct edges, expected time is O(L + C + V + E). Space is O(V + E).

## Code

```python
class Solution:
    def forcedBuildOrder(self, logs: list[str]) -> str:
        after = {task: set() for log in logs for task in log}
        degree = dict.fromkeys(after, 0)
        for log in logs:
            for a, b in zip(log, log[1:]):
                if b not in after[a]:
                    after[a].add(b)
                    degree[b] += 1

        ready = [task for task in after if degree[task] == 0]
        order = []
        while ready:
            if len(ready) > 1:
                return ""
            task = ready.pop()
            order.append(task)
            for child in after[task]:
                degree[child] -= 1
                if degree[child] == 0:
                    ready.append(child)
        return "".join(order) if len(order) == len(after) else ""
```

## Related Problems

- Relay Time (`run pb 34`)
- Cable Budget (`run pb 35`)

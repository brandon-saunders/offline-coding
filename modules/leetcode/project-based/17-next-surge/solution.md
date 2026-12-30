# Solution: Next Surge

## Hints

<details>
<summary>Hint 1</summary>

Which earlier readings can the current sample resolve?

</details>

<details>
<summary>Hint 2</summary>

Keep unresolved indices in nonincreasing value order.

</details>

## Baseline

Popping equal readings would report a tie as a surge.

## Key Insight & Algorithm

Keep unresolved indices in nonincreasing value order. Each popped index sees its first higher value now.

## Worked Trace

The two 2s both wait for 3, at distances 2 and 1.

## Complexity

O(n) time and space. Each index enters and leaves at most once.

## Code

```python
class Solution:
    def nextSurge(self, a: list[int]) -> list[int]:
        answer = [0] * len(a)
        pending = []
        for i, x in enumerate(a):
            while pending and a[pending[-1]] < x:
                j = pending.pop()
                answer[j] = i - j
            pending.append(i)
        return answer
```

## Related Problems

- Echo Fold (`run pb 16`)
- Late Echo (`run pb 9`)

# Solution: Echo Fold

## Hints

<details>
<summary>Hint 1</summary>

Where can the next cancellation occur in a reduced prefix?

</details>

<details>
<summary>Hint 2</summary>

Keep the reduced prefix on a stack.

</details>

## Baseline

A single pass that skips matched pairs misses new neighbors exposed by deletion.

## Key Insight & Algorithm

Keep the reduced prefix on a stack. The only new pair possible touches its top and the incoming letter.

## Worked Trace

Removing bb leaves aa, which disappears too.

## Complexity

O(n) time and space.

## Code

```python
class Solution:
    def echoFold(self, s: str) -> str:
        kept = []
        for c in s:
            if kept and kept[-1] == c:
                kept.pop()
            else:
                kept.append(c)
        return "".join(kept)
```

## Related Problems

- Next Surge (`run pb 17`)
- Relay Depth (`run pb 18`)

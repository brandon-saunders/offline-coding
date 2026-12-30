# Solution: Prefix Crowd

## Hints

<details>
<summary>Hint 1</summary>

What does following an existing path guarantee?

</details>

<details>
<summary>Hint 2</summary>

During insertion each existing edge means an earlier word already took the same path.

</details>

## Baseline

Ignoring duplicate entries loses full-length matches.

## Key Insight & Algorithm

During insertion each existing edge means an earlier word already took the same path. Record the deepest such edge.

## Worked Trace

Both words follow c and a before splitting at the third letter.

## Complexity

O(L + n) expected time and O(L + 1) space for L total letters in n words.

## Code

```python
class Solution:
    def prefixCrowd(self, words: list[str]) -> int:
        root = {}
        best = 0
        for word in words:
            node = root
            for depth, c in enumerate(word, 1):
                if c in node:
                    best = max(best, depth)
                node = node.setdefault(c, {})
        return best
```

## Related Problems

- Code Cost (`run pb 28`)
- Full Palette (`run pb 13`)

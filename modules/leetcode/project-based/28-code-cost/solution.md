# Solution: Code Cost

## Hints

<details>
<summary>Hint 1</summary>

When does a new letter require a new record?

</details>

<details>
<summary>Hint 2</summary>

A path from the root spells a unique prefix.

</details>

## Baseline

Materializing every prefix copies a quadratic number of characters for one long word. The empty root is free.

## Key Insight & Algorithm

A path from the root spells a unique prefix. Count a record only when creating a new child.

## Worked Trace

The records are g, go, gon and gone.

## Complexity

O(L + n) expected time and O(L + 1) space for L letters in n words.

## Code

```python
class Solution:
    def codeCost(self, words: list[str]) -> int:
        root = {}
        count = 0
        for word in words:
            node = root
            for c in word:
                if c not in node:
                    node[c] = {}
                    count += 1
                node = node[c]
        return count
```

## Related Problems

- Prefix Crowd (`run pb 27`)
- Read Tape (`run pb 1`)

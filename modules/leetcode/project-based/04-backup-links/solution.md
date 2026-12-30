# Solution: Backup Links

## Hints

<details>
<summary>Hint 1</summary>

Does the next link join two groups or remain inside one group?

</details>

<details>
<summary>Hint 2</summary>

Initially each station has its own representative. An internal link leaves the groups unchanged. A link crossing two groups combines precisely those groups. By induction, equal representatives mean a path already exists.

</details>

## Baseline

A fresh reachability search for each link can visit the entire growing network each time. For m links this costs up to O(m(n + m)).

## Key Insight & Algorithm

Find both roots before modifying the forest. Record the index when the roots match. Otherwise attach the smaller component to the larger. Shorten root paths during each search.

Initially each station has its own representative. An internal link leaves the groups unchanged. A link crossing two groups combines precisely those groups. By induction, equal representatives mean a path already exists.

## Worked Trace

`{0} {1} {2}` → join 0 and 1 → `{0,1} {2}` → join 1 and 2 → `{0,1,2}`. The third link stays inside that group, so save index 2.

## Complexity

Initialization takes O(n) time. With path compression and union by size, m links take O(m α(n)) amortized time, where α is the inverse Ackermann function. Space is O(n) plus the result.

## Code

```python
class Solution:
    def backupLinks(self, n: int, links: list[list[int]]) -> list[int]:
        parent = list(range(n))
        size = [1] * n

        def root(x):
            while x != parent[x]:
                parent[x] = parent[parent[x]]
                x = parent[x]
            return x

        answer = []
        for i, (u, v) in enumerate(links):
            a, b = root(u), root(v)
            if a == b:
                answer.append(i)
                continue
            if size[a] < size[b]:
                a, b = b, a
            parent[b] = a
            size[a] += size[b]
        return answer
```

## Related Problems

- Cable Budget (`run pb 35`)
- Radio Groups (`run pb 33`)

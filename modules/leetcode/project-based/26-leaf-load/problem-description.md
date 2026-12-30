# 26. Leaf Load

Easy

Only terminal units in a distribution tree need an end cap. Count units with no children.

### Example 1

**Input:** `a = []`

**Output:** `1`

**Explanation:** The base has no children in a one-node tree.

### Example 2

**Input:** `a = [0, 0, 1]`

**Output:** `2`

## Constraints

- Up to 10,000 entries. Node 0 is the root. Node i + 1 has parent a[i] with `0 <= a[i] <= i`.

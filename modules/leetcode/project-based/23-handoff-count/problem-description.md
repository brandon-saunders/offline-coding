# 23. Handoff Count

Easy

A parcel starts at depot 0. Each entry gives the next depot or -1 to end delivery. Return how many distinct depots handle the parcel before termination or repetition.

### Example 1

**Input:** `a = [1, 0]`

**Output:** `2`

**Explanation:** The parcel visits 0 and 1 before coming back to 0.

### Example 2

**Input:** `a = [-1]`

**Output:** `1`

## Constraints

- Up to 10,000 links. Each entry is -1 or a valid zero-based index. An empty chain gives zero.

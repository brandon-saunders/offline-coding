# 40. Tile Fare

Medium

Pay each tile you enter, including the starting tile. Return the least fare from top left to bottom right using only right and down moves.

### Example 1

**Input:** `grid = [[1, 3], [1, 2]]`

**Output:** `4`

**Explanation:** Going down then right costs 1 + 1 + 2. Right then down costs 6.

### Example 2

**Input:** `grid = [[7]]`

**Output:** `7`

## Constraints

- A rectangular grid with 1 to 100 rows and 1 to 100 columns.
- Each fare is an integer from 0 through 1,000,000.

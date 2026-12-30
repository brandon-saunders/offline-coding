# 6. Last Signal

Medium

A signal spreads through a floor plan. All transmitters (`S`) are active at minute zero. Each minute every active cell sends the signal to the cells directly above, below, left and right. Walls (`#`) block it. A receiver (`.`) begins forwarding in the minute after it receives the signal.

Return the first minute when every receiver has a signal. Return `0` if there are no receivers or `-1` if any receiver is unreachable.

### Example 1

**Input:** `grid = ['S..S']`

**Output:** `1`

**Explanation:** Each receiver touches a transmitter.

### Example 2

**Input:** `grid = ['S#.']`

**Output:** `-1`

**Explanation:** A wall cuts off the receiver.

### Example 3

**Input:** `grid = ['S#.', '...']`

**Output:** `4`

**Explanation:** The signal must take four steps around the wall.

## Constraints

- The grid is a nonempty rectangle with 1 to 100000 cells.
- Every cell is `S`, `.` or `#`. There may be no transmitters.

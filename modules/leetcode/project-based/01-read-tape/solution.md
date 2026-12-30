# Solution: Read Tape

## Hints

<details>
<summary>Hint 1</summary>

Can the header tell you exactly when a character stops being part of the current message?

</details>

<details>
<summary>Hint 2</summary>

At the start of every record, the cursor points to the first unread length digit. Consuming the header and exactly its declared number of characters restores that property.

</details>

## Baseline

Splitting at every marker breaks a message like `a#b`. Repeatedly slicing off the consumed prefix works but copies the remaining tape each time, potentially taking quadratic time.

## Key Insight & Algorithm

Accumulate digits one at a time until the marker. Advance past it, append the declared slice, and jump to its end. Stop when the cursor reaches the tape length.

At the start of every record, the cursor points to the first unread length digit. Consuming the header and exactly its declared number of characters restores that property.

## Worked Trace

`3#a#b0#` → read `3#` → slice `[2:5]` gives `a#b` → read `0#` → slice `[7:7]` gives the empty string.

## Complexity

Time is O(n) for n characters. The cursor and length use O(1) auxiliary space. The returned messages use O(n) space.

## Code

```python
class Solution:
    def readTape(self, tape: str) -> list[str]:
        messages = []
        pos = 0
        while pos < len(tape):
            size = 0
            while tape[pos] != "#":
                size = size * 10 + int(tape[pos])
                pos += 1
            pos += 1
            messages.append(tape[pos:pos + size])
            pos += size
        return messages
```

## Related Problems

- Echo Fold (`run pb 16`)
- Relay Depth (`run pb 18`)

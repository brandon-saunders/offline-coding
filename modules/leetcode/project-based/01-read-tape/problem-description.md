# 1. Read Tape

Medium

A label printer stores a stream of messages on a tape. Each record starts with the decimal character count of a message, followed by `#`, then the message itself. There is no separator between records. A message may include digits, spaces or even `#`.

Return the messages in their original order, including any empty messages.

### Example 1

**Input:** `tape = '3#a#b0#'`

**Output:** `['a#b', '']`

**Explanation:** The first message uses all three characters after the first marker. The next count is zero.

### Example 2

**Input:** `tape = ''`

**Output:** `[]`

**Explanation:** There are no records.

### Example 3

**Input:** `tape = '2#411#x'`

**Output:** `['41', 'x']`

**Explanation:** Only the first two digits after the marker belong to the first message.

## Constraints

- `0 <= len(tape) <= 100000`
- Each length uses one or more ASCII digits. Leading zeros are allowed.
- Lengths count Python string characters. The entire tape consists of valid records.

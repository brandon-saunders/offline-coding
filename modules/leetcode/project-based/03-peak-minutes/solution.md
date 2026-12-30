# Solution: Peak Minutes

## Hints

<details>
<summary>Hint 1</summary>

How long does the count stay fixed between successive arrivals and departures?

</details>

<details>
<summary>Hint 2</summary>

Before applying the change at time t, the active count describes exactly the span from the previous boundary to t. The stored duration covers every earlier span tied for the greatest count seen so far.

</details>

## Baseline

Counting active slots at every minute costs O(nT) for a time range T. Even a dense difference array may need a billion entries.

## Key Insight & Algorithm

Combine starts and ends at each minute as signed changes. In increasing time order, score the preceding span. Reset its accumulated duration on a higher peak and add its width on a positive tie. Then apply the change.

Before applying the change at time t, the active count describes exactly the span from the previous boundary to t. The stored duration covers every earlier span tied for the greatest count seen so far.

## Worked Trace

`[0,1): 1` → `[1,2): 2` → `[2,3): 1` → `[3,5): 2`. The two highest spans have widths 1 and 2.

## Complexity

At most 2n distinct event times require O(n) space. Sorting them dominates the O(n log n) time.

## Code

```python
class Solution:
    def peakMinutes(self, slots: list[list[int]]) -> int:
        events = {}
        for start, end in slots:
            events[start] = events.get(start, 0) + 1
            events[end] = events.get(end, 0) - 1

        active = peak = minutes = previous = 0
        for time in sorted(events):
            width = time - previous
            if active > peak:
                peak, minutes = active, width
            elif active == peak and active:
                minutes += width
            active += events[time]
            previous = time
        return minutes
```

## Related Problems

- Lit Minutes (`run pb 44`)
- Show Slots (`run pb 43`)

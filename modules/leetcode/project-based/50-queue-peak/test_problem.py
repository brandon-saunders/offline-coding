from copy import deepcopy
import random

import pytest
from pytest import param

from problem import Solution
from testinfo import check


def check_case(s, expected):
    check(
        lambda: Solution().queuePeak(deepcopy(s)),
        expected,
        inputs={"s": s},
    )


@pytest.mark.parametrize(
    "s, expected",
    [
        param("saas", 2, id="example-1"),
        param("ss", 0, id="example-2"),
        param("", 0, id="boundary-1"),
        param("aasaa", 3, id="boundary-2"),
    ],
)
def test_cases(s, expected):
    """Examples and boundaries for Queue Peak."""
    check_case(s, expected)


def oracle(s):
    from collections import deque

    queue = deque()
    high = 0
    for i, c in enumerate(s):
        if c == "a":
            queue.append(i)
        elif queue:
            queue.popleft()
        high = max(high, len(queue))
    return high


def test_random():
    """Compare small random inputs to an independent calculation."""
    rng = random.Random(50)
    for _ in range(80):
        s = "".join(rng.choices("as", k=rng.randrange(11)))
        check_case(s, oracle(s))


def test_large():
    """Check a known result at the input limit."""
    check_case("a" * 10000, 10000)

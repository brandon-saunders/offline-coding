from copy import deepcopy
import random

import pytest
from pytest import param

from problem import Solution
from testinfo import check


def check_case(a, expected):
    check(
        lambda: Solution().chainLoop(deepcopy(a)),
        expected,
        inputs={"a": a},
    )


@pytest.mark.parametrize(
    "a, expected",
    [
        param([1, 2, 1], 2, id="example-1"),
        param([1, -1], 0, id="example-2"),
        param([], 0, id="boundary-1"),
        param([0], 1, id="boundary-2"),
    ],
)
def test_cases(a, expected):
    """Examples and boundaries for Chain Loop."""
    check_case(a, expected)


def oracle(a):
    i = 0 if a else -1
    for _ in a:
        if i == -1:
            return 0
        i = a[i]
    if i == -1:
        return 0
    start = i
    for length in range(1, len(a) + 1):
        i = a[i]
        if i == start:
            return length


def test_random():
    """Compare small random inputs to an independent calculation."""
    rng = random.Random(22)
    for _ in range(80):
        a = [rng.randrange(-1, n) for n in [rng.randrange(10)] for _ in range(n)]
        check_case(a, oracle(a))


def test_large():
    """Check a known result at the input limit."""
    check_case(list(range(1, 10000)) + [0], 10000)

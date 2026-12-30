from copy import deepcopy
import random

import pytest
from pytest import param

from problem import Solution
from testinfo import check


def check_case(a, expected):
    check(
        lambda: Solution().busyFloor(deepcopy(a)),
        expected,
        inputs={"a": a},
    )


@pytest.mark.parametrize(
    "a, expected",
    [
        param([0, 0], 1, id="example-1"),
        param([0, 1], 0, id="example-2"),
        param([], 0, id="boundary-1"),
        param([0, 0, 1, 1], 1, id="boundary-2"),
    ],
)
def test_cases(a, expected):
    """Examples and boundaries for Busy Floor."""
    check_case(a, expected)


def oracle(a):
    levels = []
    for node in range(len(a) + 1):
        d = 0
        while node:
            node = a[node - 1]
            d += 1
        levels.append(d)
    return max(range(len(a) + 1), key=levels.count)


def test_random():
    """Compare small random inputs to an independent calculation."""
    rng = random.Random(25)
    for _ in range(80):
        a = [rng.randrange(i + 1) for i in range(rng.randrange(12))]
        check_case(a, oracle(a))


def test_large():
    """Check a known result at the input limit."""
    check_case([0] * 10000, 1)

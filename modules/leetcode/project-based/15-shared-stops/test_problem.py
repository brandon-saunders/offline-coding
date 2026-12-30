from copy import deepcopy
import random

import pytest
from pytest import param

from problem import Solution
from testinfo import check


def check_case(a, b, expected):
    check(
        lambda: Solution().sharedStops(deepcopy(a), deepcopy(b)),
        expected,
        inputs={"a": a, "b": b},
    )


@pytest.mark.parametrize(
    "a, b, expected",
    [
        param([1, 1, 2], [1, 3], 1, id="example-1"),
        param([], [1], 0, id="example-2"),
        param([0, 0], [0, 0], 1, id="boundary-1"),
        param([1, 3], [2, 3], 1, id="boundary-2"),
    ],
)
def test_cases(a, b, expected):
    """Examples and boundaries for Shared Stops."""
    check_case(a, b, expected)


def oracle(a, b):
    return len(set(a) & set(b))


def test_random():
    """Compare small random inputs to an independent calculation."""
    rng = random.Random(15)
    for _ in range(80):
        a = rng.choices(range(6), k=rng.randrange(10))
        b = rng.choices(range(6), k=rng.randrange(10))
        a.sort()
        b.sort()
        check_case(a, b, oracle(a, b))


def test_large():
    """Check a known result at the input limit."""
    check_case(list(range(10000)), list(range(10000)), 10000)

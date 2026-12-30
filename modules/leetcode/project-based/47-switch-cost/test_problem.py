from copy import deepcopy
import random

import pytest
from pytest import param

from problem import Solution
from testinfo import check


def check_case(a, b, expected):
    check(
        lambda: Solution().switchCost(deepcopy(a), deepcopy(b)),
        expected,
        inputs={"a": a, "b": b},
    )


@pytest.mark.parametrize(
    "a, b, expected",
    [
        param(3, 5, 2, id="example-1"),
        param(0, 0, 0, id="example-2"),
        param(4, 3, 3, id="boundary-1"),
        param(1, 1, 0, id="boundary-2"),
    ],
)
def test_cases(a, b, expected):
    """Examples and boundaries for Switch Cost."""
    check_case(a, b, expected)


def oracle(a, b):
    return sum(x != y for x, y in zip(f"{a:020b}", f"{b:020b}"))


def test_random():
    """Compare small random inputs to an independent calculation."""
    rng = random.Random(47)
    for _ in range(80):
        a, b = rng.randrange(1000001), rng.randrange(1000001)
        check_case(a, b, oracle(a, b))


def test_large():
    """Check a known result at the input limit."""
    check_case(1000000, 0, 7)

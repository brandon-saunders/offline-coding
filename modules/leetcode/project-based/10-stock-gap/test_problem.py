from copy import deepcopy
import random

import pytest
from pytest import param

from problem import Solution
from testinfo import check


def check_case(a, b, expected):
    check(
        lambda: Solution().stockGap(deepcopy(a), deepcopy(b)),
        expected,
        inputs={"a": a, "b": b},
    )


@pytest.mark.parametrize(
    "a, b, expected",
    [
        param([1], [1, 1], 1, id="example-1"),
        param([], [3, 4], 2, id="example-2"),
        param([1], [], 0, id="boundary-1"),
        param([2, 2], [2, 2], 0, id="boundary-2"),
    ],
)
def test_cases(a, b, expected):
    """Examples and boundaries for Stock Gap."""
    check_case(a, b, expected)


def oracle(a, b):
    stock = a.copy()
    missing = 0
    for item in b:
        if item in stock:
            stock.remove(item)
        else:
            missing += 1
    return missing


def test_random():
    """Compare small random inputs to an independent calculation."""
    rng = random.Random(10)
    for _ in range(80):
        a = rng.choices(range(6), k=rng.randrange(10))
        b = rng.choices(range(6), k=rng.randrange(10))
        check_case(a, b, oracle(a, b))


def test_large():
    """Check a known result at the input limit."""
    check_case([1] * 10000, [2] * 10000, 10000)

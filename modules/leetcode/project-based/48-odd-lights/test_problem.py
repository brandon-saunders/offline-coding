from copy import deepcopy
import random

import pytest
from pytest import param

from problem import Solution
from testinfo import check


def check_case(a, expected):
    check(
        lambda: Solution().oddLights(deepcopy(a)),
        expected,
        inputs={"a": a},
    )


@pytest.mark.parametrize(
    "a, expected",
    [
        param([3, 1], 1, id="example-1"),
        param([7, 7], 0, id="example-2"),
        param([], 0, id="boundary-1"),
        param([1, 2, 4], 3, id="boundary-2"),
    ],
)
def test_cases(a, expected):
    """Examples and boundaries for Odd Lights."""
    check_case(a, expected)


def oracle(a):
    return sum(sum((x >> i) & 1 for x in a) % 2 for i in range(20))


def test_random():
    """Compare small random inputs to an independent calculation."""
    rng = random.Random(48)
    for _ in range(80):
        a = rng.choices(range(6), k=rng.randrange(10))
        check_case(a, oracle(a))


def test_large():
    """Check a known result at the input limit."""
    check_case([1000000] * 10000, 0)

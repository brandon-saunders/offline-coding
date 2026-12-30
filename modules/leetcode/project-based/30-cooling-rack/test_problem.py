from copy import deepcopy
import random

import pytest
from pytest import param

from problem import Solution
from testinfo import check


def check_case(a, k, expected):
    check(
        lambda: Solution().coolingRack(deepcopy(a), deepcopy(k)),
        expected,
        inputs={"a": a, "k": k},
    )


@pytest.mark.parametrize(
    "a, k, expected",
    [
        param([8, 3], 2, 5, id="example-1"),
        param([5], 0, 5, id="example-2"),
        param([], 3, 0, id="boundary-1"),
        param([5, 5], 1, 7, id="boundary-2"),
    ],
)
def test_cases(a, k, expected):
    """Examples and boundaries for Cooling Rack."""
    check_case(a, k, expected)


def oracle(a, k):
    b = sorted(a)
    for _ in range(k):
        if b:
            b[-1] //= 2
            b.sort()
    return sum(b)


def test_random():
    """Compare small random inputs to an independent calculation."""
    rng = random.Random(30)
    for _ in range(80):
        a = rng.choices(range(6), k=rng.randrange(10))
        k = rng.randrange(8)
        check_case(a, k, oracle(a, k))


def test_large():
    """Check a known result at the input limit."""
    check_case([3] * 10000, 10000, 10000)

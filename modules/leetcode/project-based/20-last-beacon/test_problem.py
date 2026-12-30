from copy import deepcopy
import random

import pytest
from pytest import param

from problem import Solution
from testinfo import check


def check_case(a, k, expected):
    check(
        lambda: Solution().lastBeacon(deepcopy(a), deepcopy(k)),
        expected,
        inputs={"a": a, "k": k},
    )


@pytest.mark.parametrize(
    "a, k, expected",
    [
        param([2, 2, 5], 2, 1, id="example-1"),
        param([4], 1, -1, id="example-2"),
        param([], 5, -1, id="boundary-1"),
        param([2, 4], 3, 0, id="boundary-2"),
    ],
)
def test_cases(a, k, expected):
    """Examples and boundaries for Last Beacon."""
    check_case(a, k, expected)


def oracle(a, k):
    return max((i for i, x in enumerate(a) if x <= k), default=-1)


def test_random():
    """Compare small random inputs to an independent calculation."""
    rng = random.Random(20)
    for _ in range(80):
        a = rng.choices(range(6), k=rng.randrange(10))
        k = rng.randrange(8)
        a.sort()
        check_case(a, k, oracle(a, k))


def test_large():
    """Check a known result at the input limit."""
    check_case(list(range(10000)), 1000000, 9999)

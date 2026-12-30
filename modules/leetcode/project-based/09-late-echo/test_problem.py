from copy import deepcopy
import random

import pytest
from pytest import param

from problem import Solution
from testinfo import check


def check_case(a, expected):
    check(
        lambda: Solution().lateEcho(deepcopy(a)),
        expected,
        inputs={"a": a},
    )


@pytest.mark.parametrize(
    "a, expected",
    [
        param([3, 1, 3], 2, id="example-1"),
        param([1, 2], 0, id="example-2"),
        param([], 0, id="boundary-1"),
        param([1, 1, 1], 2, id="boundary-2"),
    ],
)
def test_cases(a, expected):
    """Examples and boundaries for Late Echo."""
    check_case(a, expected)


def oracle(a):
    return max((i - j for i, x in enumerate(a) for j in range(i) if x == a[j]), default=0)


def test_random():
    """Compare small random inputs to an independent calculation."""
    rng = random.Random(9)
    for _ in range(80):
        a = rng.choices(range(6), k=rng.randrange(10))
        check_case(a, oracle(a))


def test_large():
    """Check a known result at the input limit."""
    check_case([0] * 10000, 9999)

from copy import deepcopy
import random

import pytest
from pytest import param

from problem import Solution
from testinfo import check


def check_case(n, expected):
    check(
        lambda: Solution().panelPlans(deepcopy(n)),
        expected,
        inputs={"n": n},
    )


@pytest.mark.parametrize(
    "n, expected",
    [
        param(3, 2, id="example-1"),
        param(0, 1, id="example-2"),
        param(4, 3, id="boundary-1"),
        param(2, 1, id="boundary-2"),
    ],
)
def test_cases(n, expected):
    """Examples and boundaries for Panel Plans."""
    check_case(n, expected)


def oracle(n):
    from math import comb

    return sum(comb(n - 2 * j, j) for j in range(n // 3 + 1))


def test_random():
    """Compare small random inputs to an independent calculation."""
    rng = random.Random(37)
    for _ in range(80):
        n = rng.randrange(101)
        check_case(n, oracle(n))


def test_large():
    """Check a known result at the input limit."""
    check_case(100, 24382819596721629)

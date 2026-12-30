from copy import deepcopy
import random

import pytest
from pytest import param

from problem import Solution
from testinfo import check


def check_case(n, expected):
    check(
        lambda: Solution().safeCodes(deepcopy(n)),
        expected,
        inputs={"n": n},
    )


@pytest.mark.parametrize(
    "n, expected",
    [
        param(3, 5, id="example-1"),
        param(0, 1, id="example-2"),
        param(1, 2, id="boundary-1"),
        param(2, 3, id="boundary-2"),
    ],
)
def test_cases(n, expected):
    """Examples and boundaries for Safe Codes."""
    check_case(n, expected)


def oracle(n):
    return sum("11" not in bin(x) for x in range(1 << n))


def test_random():
    """Compare small random inputs to an independent calculation."""
    rng = random.Random(32)
    for _ in range(80):
        n = rng.randrange(10)
        check_case(n, oracle(n))


def test_large():
    """Check a known result at the input limit."""
    check_case(14, 987)

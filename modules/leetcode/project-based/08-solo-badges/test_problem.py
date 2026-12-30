from copy import deepcopy
import random

import pytest
from pytest import param

from problem import Solution
from testinfo import check


def check_case(a, expected):
    check(
        lambda: Solution().soloBadges(deepcopy(a)),
        expected,
        inputs={"a": a},
    )


@pytest.mark.parametrize(
    "a, expected",
    [
        param([2, 2, 3], 1, id="example-1"),
        param([4, 5], 2, id="example-2"),
        param([], 0, id="boundary-1"),
        param([0, 0, 0], 0, id="boundary-2"),
    ],
)
def test_cases(a, expected):
    """Examples and boundaries for Solo Badges."""
    check_case(a, expected)


def oracle(a):
    return sum(a.count(x) == 1 for x in a)


def test_random():
    """Compare small random inputs to an independent calculation."""
    rng = random.Random(8)
    for _ in range(80):
        a = rng.choices(range(6), k=rng.randrange(10))
        check_case(a, oracle(a))


def test_large():
    """Check a known result at the input limit."""
    check_case(list(range(10000)), 10000)

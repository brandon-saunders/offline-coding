from copy import deepcopy
import random

import pytest
from pytest import param

from problem import Solution
from testinfo import check


def check_case(a, expected):
    check(
        lambda: Solution().nextSurge(deepcopy(a)),
        expected,
        inputs={"a": a},
    )


@pytest.mark.parametrize(
    "a, expected",
    [
        param([2, 2, 3], [2, 1, 0], id="example-1"),
        param([3, 1], [0, 0], id="example-2"),
        param([], [], id="boundary-1"),
        param([1, 3, 2, 4], [1, 2, 1, 0], id="boundary-2"),
    ],
)
def test_cases(a, expected):
    """Examples and boundaries for Next Surge."""
    check_case(a, expected)


def oracle(a):
    return [next((j - i for j in range(i + 1, len(a)) if a[j] > x), 0) for i, x in enumerate(a)]


def test_random():
    """Compare small random inputs to an independent calculation."""
    rng = random.Random(17)
    for _ in range(80):
        a = rng.choices(range(6), k=rng.randrange(10))
        check_case(a, oracle(a))


def test_large():
    """Check a known result at the input limit."""
    check_case([2] * 10000, [0] * 10000)

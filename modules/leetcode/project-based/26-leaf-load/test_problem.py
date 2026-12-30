from copy import deepcopy
import random

import pytest
from pytest import param

from problem import Solution
from testinfo import check


def check_case(a, expected):
    check(
        lambda: Solution().leafLoad(deepcopy(a)),
        expected,
        inputs={"a": a},
    )


@pytest.mark.parametrize(
    "a, expected",
    [
        param([], 1, id="example-1"),
        param([0, 0, 1], 2, id="example-2"),
        param([0, 0, 0], 3, id="boundary-1"),
        param([0, 1, 2], 1, id="boundary-2"),
    ],
)
def test_cases(a, expected):
    """Examples and boundaries for Leaf Load."""
    check_case(a, expected)


def oracle(a):
    return sum(i not in a for i in range(len(a) + 1))


def test_random():
    """Compare small random inputs to an independent calculation."""
    rng = random.Random(26)
    for _ in range(80):
        a = [rng.randrange(i + 1) for i in range(rng.randrange(12))]
        check_case(a, oracle(a))


def test_large():
    """Check a known result at the input limit."""
    check_case([0] * 10000, 10000)

from copy import deepcopy
import random

import pytest
from pytest import param

from problem import Solution
from testinfo import check


def check_case(a, k, expected):
    check(
        lambda: Solution().kitCount(deepcopy(a), deepcopy(k)),
        expected,
        inputs={"a": a, "k": k},
    )


@pytest.mark.parametrize(
    "a, k, expected",
    [
        param([1, 1, 2], 2, 2, id="example-1"),
        param([], 0, 1, id="example-2"),
        param([0, 0], 0, 4, id="boundary-1"),
        param([4], 3, 0, id="boundary-2"),
    ],
)
def test_cases(a, k, expected):
    """Examples and boundaries for Kit Count."""
    check_case(a, k, expected)


def oracle(a, k):
    from itertools import combinations

    return sum(sum(group) == k for i in range(len(a) + 1) for group in combinations(a, i))


def test_random():
    """Compare small random inputs to an independent calculation."""
    rng = random.Random(31)
    for _ in range(80):
        a = rng.choices(range(6), k=rng.randrange(10))
        k = rng.randrange(8)
        check_case(a, k, oracle(a, k))


def test_large():
    """Check a known result at the input limit."""
    check_case([0] * 16, 0, 65536)

from copy import deepcopy
import random

import pytest
from pytest import param

from problem import Solution
from testinfo import check


def check_case(a, k, expected):
    check(
        lambda: Solution().dockPairs(deepcopy(a), deepcopy(k)),
        expected,
        inputs={"a": a, "k": k},
    )


@pytest.mark.parametrize(
    "a, k, expected",
    [
        param([1, 4, 3], 5, 1, id="example-1"),
        param([3, 3], 5, 0, id="example-2"),
        param([], 1, 0, id="boundary-1"),
        param([3, 1, 2, 2], 4, 2, id="boundary-2"),
    ],
)
def test_cases(a, k, expected):
    """Examples and boundaries for Dock Pairs."""
    check_case(a, k, expected)


def oracle(a, k):
    if len(a) < 2:
        return 0
    best = oracle(a[1:], k)
    for i in range(1, len(a)):
        if a[0] + a[i] <= k:
            best = max(best, 1 + oracle(a[1:i] + a[i + 1 :], k))
    return best


def test_random():
    """Compare small random inputs to an independent calculation."""
    rng = random.Random(14)
    for _ in range(80):
        a = rng.choices(range(6), k=rng.randrange(8))
        k = rng.randrange(8)
        check_case(a, k, oracle(a, k))


def test_large():
    """Check a known result at the input limit."""
    check_case([1] * 10000, 2, 5000)

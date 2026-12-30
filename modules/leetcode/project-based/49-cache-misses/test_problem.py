from copy import deepcopy
import random

import pytest
from pytest import param

from problem import Solution
from testinfo import check


def check_case(a, k, expected):
    check(
        lambda: Solution().cacheMisses(deepcopy(a), deepcopy(k)),
        expected,
        inputs={"a": a, "k": k},
    )


@pytest.mark.parametrize(
    "a, k, expected",
    [
        param([1, 2, 1], 2, 2, id="example-1"),
        param([1], 0, 1, id="example-2"),
        param([], 0, 0, id="boundary-1"),
        param([1, 2, 1, 3, 1], 2, 3, id="boundary-2"),
    ],
)
def test_cases(a, k, expected):
    """Examples and boundaries for Cache Misses."""
    check_case(a, k, expected)


def oracle(a, k):
    misses = 0
    for i, x in enumerate(a):
        recent = list(dict.fromkeys(reversed(a[:i])))
        misses += x not in recent[:k]
    return misses


def test_random():
    """Compare small random inputs to an independent calculation."""
    rng = random.Random(49)
    for _ in range(80):
        a = rng.choices(range(6), k=rng.randrange(10))
        k = rng.randrange(8)
        check_case(a, k, oracle(a, k))


def test_large():
    """Check a known result at the input limit."""
    check_case(list(range(10000)), 10000, 10000)

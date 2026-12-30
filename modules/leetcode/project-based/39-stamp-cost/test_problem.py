from copy import deepcopy
import random

import pytest
from pytest import param

from problem import Solution
from testinfo import check


def check_case(a, k, expected):
    check(
        lambda: Solution().stampCost(deepcopy(a), deepcopy(k)),
        expected,
        inputs={"a": a, "k": k},
    )


@pytest.mark.parametrize(
    "a, k, expected",
    [
        param([2, 3], 6, 2, id="example-1"),
        param([2], 3, -1, id="example-2"),
        param([], 0, 0, id="boundary-1"),
        param([1, 3, 4], 6, 2, id="boundary-2"),
    ],
)
def test_cases(a, k, expected):
    """Examples and boundaries for Stamp Cost."""
    check_case(a, k, expected)


def oracle(a, k):
    layer = {0}
    for count in range(k + 1):
        if k in layer:
            return count
        layer = {x + v for x in layer for v in a if x + v <= k}
    return -1


def test_random():
    """Compare small random inputs to an independent calculation."""
    rng = random.Random(39)
    for _ in range(80):
        a = rng.choices(range(1, 7), k=rng.randrange(10))
        k = rng.randrange(8)
        check_case(a, k, oracle(a, k))


def test_large():
    """Check a known result at the input limit."""
    check_case([1] * 10000, 500, 500)

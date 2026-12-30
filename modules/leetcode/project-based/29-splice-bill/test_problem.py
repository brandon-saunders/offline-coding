from copy import deepcopy
import random

import pytest
from pytest import param

from problem import Solution
from testinfo import check


def check_case(a, expected):
    check(
        lambda: Solution().spliceBill(deepcopy(a)),
        expected,
        inputs={"a": a},
    )


@pytest.mark.parametrize(
    "a, expected",
    [
        param([1, 2, 3], 9, id="example-1"),
        param([4], 0, id="example-2"),
        param([], 0, id="boundary-1"),
        param([8, 1, 1, 1], 16, id="boundary-2"),
    ],
)
def test_cases(a, expected):
    """Examples and boundaries for Splice Bill."""
    check_case(a, expected)


def oracle(a):
    if len(a) < 2:
        return 0
    return min(
        x + y + oracle(a[:j] + a[j + 1 : i] + a[i + 1 :] + [x + y])
        for i, x in enumerate(a)
        for j, y in enumerate(a[:i])
    )


def test_random():
    """Compare small random inputs to an independent calculation."""
    rng = random.Random(29)
    for _ in range(80):
        a = rng.choices(range(6), k=rng.randrange(7))
        check_case(a, oracle(a))


def test_large():
    """Check a known result at the input limit."""
    check_case([0] * 9999 + [7], 7)

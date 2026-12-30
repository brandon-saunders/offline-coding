from copy import deepcopy
import random

import pytest
from pytest import param

from problem import Solution
from testinfo import check


def check_case(a, expected):
    check(
        lambda: Solution().shiftPay(deepcopy(a)),
        expected,
        inputs={"a": a},
    )


@pytest.mark.parametrize(
    "a, expected",
    [
        param([4, 3, 2, 5], 9, id="example-1"),
        param([1, 2], 2, id="example-2"),
        param([], 0, id="boundary-1"),
        param([1, 9, 1, 2], 9, id="boundary-2"),
    ],
)
def test_cases(a, expected):
    """Examples and boundaries for Shift Pay."""
    check_case(a, expected)


def oracle(a):
    from itertools import combinations

    return max(
        sum(a[i] for i in group)
        for k in range(len(a) + 1)
        for group in combinations(range(len(a)), k)
        if all(y - x >= 3 for x, y in zip(group, group[1:]))
    )


def test_random():
    """Compare small random inputs to an independent calculation."""
    rng = random.Random(38)
    for _ in range(80):
        a = rng.choices(range(6), k=rng.randrange(10))
        check_case(a, oracle(a))


def test_large():
    """Check a known result at the input limit."""
    check_case([1] * 10000, 3334)

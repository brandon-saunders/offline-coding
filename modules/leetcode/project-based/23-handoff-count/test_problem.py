from copy import deepcopy
import random

import pytest
from pytest import param

from problem import Solution
from testinfo import check


def check_case(a, expected):
    check(
        lambda: Solution().handoffCount(deepcopy(a)),
        expected,
        inputs={"a": a},
    )


@pytest.mark.parametrize(
    "a, expected",
    [
        param([1, 0], 2, id="example-1"),
        param([-1], 1, id="example-2"),
        param([], 0, id="boundary-1"),
        param([-1, 1], 1, id="boundary-2"),
    ],
)
def test_cases(a, expected):
    """Examples and boundaries for Handoff Count."""
    check_case(a, expected)


def oracle(a):
    walk = []
    i = 0
    for _ in a:
        if i == -1:
            break
        walk.append(i)
        i = a[i]
    return len(set(walk))


def test_random():
    """Compare small random inputs to an independent calculation."""
    rng = random.Random(23)
    for _ in range(80):
        a = [rng.randrange(-1, n) for n in [rng.randrange(10)] for _ in range(n)]
        check_case(a, oracle(a))


def test_large():
    """Check a known result at the input limit."""
    check_case(list(range(1, 10000)) + [-1], 10000)

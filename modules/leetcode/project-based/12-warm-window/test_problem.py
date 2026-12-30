from copy import deepcopy
import random

import pytest
from pytest import param

from problem import Solution
from testinfo import check


def check_case(a, k, expected):
    check(
        lambda: Solution().warmWindow(deepcopy(a), deepcopy(k)),
        expected,
        inputs={"a": a, "k": k},
    )


@pytest.mark.parametrize(
    "a, k, expected",
    [
        param([3, 1, 3], 2, 0, id="example-1"),
        param([1, 4], 1, 1, id="example-2"),
        param([0], 1, 0, id="boundary-1"),
        param([5, 2], 2, 0, id="boundary-2"),
    ],
)
def test_cases(a, k, expected):
    """Examples and boundaries for Warm Window."""
    check_case(a, k, expected)


def oracle(a, k):
    return max(range(len(a) - k + 1), key=lambda i: sum(a[i : i + k]))


def test_random():
    """Compare small random inputs to an independent calculation."""
    rng = random.Random(12)
    for _ in range(80):
        a = rng.choices(range(6), k=rng.randrange(10)) or [0]
        k = rng.randint(1, len(a))
        check_case(a, k, oracle(a, k))


def test_large():
    """Check a known result at the input limit."""
    check_case(list(range(10000)), 5000, 5000)

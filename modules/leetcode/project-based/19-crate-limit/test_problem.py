from copy import deepcopy
import random

import pytest
from pytest import param

from problem import Solution
from testinfo import check


def check_case(a, k, expected):
    check(
        lambda: Solution().crateLimit(deepcopy(a), deepcopy(k)),
        expected,
        inputs={"a": a, "k": k},
    )


@pytest.mark.parametrize(
    "a, k, expected",
    [
        param([3, 1, 2], 2, 3, id="example-1"),
        param([4, 3], 1, 7, id="example-2"),
        param([], 2, 0, id="boundary-1"),
        param([0, 0], 4, 0, id="boundary-2"),
    ],
)
def test_cases(a, k, expected):
    """Examples and boundaries for Crate Limit."""
    check_case(a, k, expected)


def oracle(a, k):
    if not a or k == 1:
        return sum(a)
    return min(max(sum(a[:i]), oracle(a[i:], k - 1)) for i in range(1, len(a) + 1))


def test_random():
    """Compare small random inputs to an independent calculation."""
    rng = random.Random(19)
    for _ in range(80):
        a = rng.choices(range(6), k=rng.randrange(10))
        k = rng.randint(1, 5)
        check_case(a, k, oracle(a, k))


def test_large():
    """Check a known result at the input limit."""
    check_case([10**6] * 10000, 2, 5000000000)

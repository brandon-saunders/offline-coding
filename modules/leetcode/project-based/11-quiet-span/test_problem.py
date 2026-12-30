from copy import deepcopy
import random

import pytest
from pytest import param

from problem import Solution
from testinfo import check


def check_case(a, k, expected):
    check(
        lambda: Solution().quietSpan(deepcopy(a), deepcopy(k)),
        expected,
        inputs={"a": a, "k": k},
    )


@pytest.mark.parametrize(
    "a, k, expected",
    [
        param([0, 2, 0], 1, 3, id="example-1"),
        param([1, 0], 0, 1, id="example-2"),
        param([], 4, 0, id="boundary-1"),
        param([0, 0, 4, 1], 1, 3, id="boundary-2"),
    ],
)
def test_cases(a, k, expected):
    """Examples and boundaries for Quiet Span."""
    check_case(a, k, expected)


def oracle(a, k):
    return max(
        j - i
        for i in range(len(a) + 1)
        for j in range(i, len(a) + 1)
        if sum(x != 0 for x in a[i:j]) <= k
    )


def test_random():
    """Compare small random inputs to an independent calculation."""
    rng = random.Random(11)
    for _ in range(80):
        a = rng.choices(range(6), k=rng.randrange(10))
        k = rng.randrange(8)
        check_case(a, k, oracle(a, k))


def test_large():
    """Check a known result at the input limit."""
    check_case([1, 0] * 5000, 1, 3)

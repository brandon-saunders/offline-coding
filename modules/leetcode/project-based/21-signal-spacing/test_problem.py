from copy import deepcopy
import random

import pytest
from pytest import param

from problem import Solution
from testinfo import check


def check_case(a, k, expected):
    check(
        lambda: Solution().signalSpacing(deepcopy(a), deepcopy(k)),
        expected,
        inputs={"a": a, "k": k},
    )


@pytest.mark.parametrize(
    "a, k, expected",
    [
        param([0, 3, 9], 2, 9, id="example-1"),
        param([1, 1, 4], 3, 0, id="example-2"),
        param([3, 8, 0, 20], 3, 8, id="boundary-1"),
        param([1, 2], 2, 1, id="boundary-2"),
    ],
)
def test_cases(a, k, expected):
    """Examples and boundaries for Signal Spacing."""
    check_case(a, k, expected)


def oracle(a, k):
    from itertools import combinations

    return max(
        min(abs(x - y) for x, y in combinations(group, 2)) for group in combinations(a, k)
    )


def test_random():
    """Compare small random inputs to an independent calculation."""
    rng = random.Random(21)
    for _ in range(80):
        a = rng.choices(range(6), k=rng.randrange(10)) + [0, 2]
        k = rng.randint(2, len(a))
        check_case(a, k, oracle(a, k))


def test_large():
    """Check a known result at the input limit."""
    check_case(list(range(10000)), 10000, 1)

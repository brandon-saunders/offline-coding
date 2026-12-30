from copy import deepcopy
import random

import pytest
from pytest import param

from problem import Solution
from testinfo import check


def check_case(a, b, expected):
    check(
        lambda: Solution().syncLength(deepcopy(a), deepcopy(b)),
        expected,
        inputs={"a": a, "b": b},
    )


@pytest.mark.parametrize(
    "a, b, expected",
    [
        param("ab", "bc", 3, id="example-1"),
        param("a", "a", 1, id="example-2"),
        param("", "abc", 3, id="boundary-1"),
        param("ab", "ba", 3, id="boundary-2"),
    ],
)
def test_cases(a, b, expected):
    """Examples and boundaries for Sync Length."""
    check_case(a, b, expected)


def oracle(a, b):
    from itertools import combinations

    for k in range(len(a), -1, -1):
        for sub in combinations(a, k):
            it = iter(b)
            if all(c in it for c in sub):
                return len(a) + len(b) - k


def test_random():
    """Compare small random inputs to an independent calculation."""
    rng = random.Random(42)
    for _ in range(80):
        a = "".join(rng.choices("abc", k=rng.randrange(8)))
        b = "".join(rng.choices("abc", k=rng.randrange(8)))
        check_case(a, b, oracle(a, b))


def test_large():
    """Check a known result at the input limit."""
    check_case("a" * 200, "b" * 200, 400)

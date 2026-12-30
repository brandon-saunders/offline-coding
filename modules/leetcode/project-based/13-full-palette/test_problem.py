from copy import deepcopy
import random

import pytest
from pytest import param

from problem import Solution
from testinfo import check


def check_case(s, expected):
    check(
        lambda: Solution().fullPalette(deepcopy(s)),
        expected,
        inputs={"s": s},
    )


@pytest.mark.parametrize(
    "s, expected",
    [
        param("abca", 3, id="example-1"),
        param("aaaa", 1, id="example-2"),
        param("", 0, id="boundary-1"),
        param("aaabc", 3, id="boundary-2"),
    ],
)
def test_cases(s, expected):
    """Examples and boundaries for Full Palette."""
    check_case(s, expected)


def oracle(s):
    return min(
        j - i for i in range(len(s) + 1) for j in range(i, len(s) + 1) if set(s[i:j]) == set(s)
    )


def test_random():
    """Compare small random inputs to an independent calculation."""
    rng = random.Random(13)
    for _ in range(80):
        s = "".join(rng.choices("abc", k=rng.randrange(11)))
        check_case(s, oracle(s))


def test_large():
    """Check a known result at the input limit."""
    check_case("ab" * 5000, 2)

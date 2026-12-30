from copy import deepcopy
import random

import pytest
from pytest import param

from problem import Solution
from testinfo import check


def check_case(s, expected):
    check(
        lambda: Solution().relayDepth(deepcopy(s)),
        expected,
        inputs={"s": s},
    )


@pytest.mark.parametrize(
    "s, expected",
    [
        param("uudd", 2, id="example-1"),
        param("udud", 1, id="example-2"),
        param("", 0, id="boundary-1"),
        param("uududd", 2, id="boundary-2"),
    ],
)
def test_cases(s, expected):
    """Examples and boundaries for Relay Depth."""
    check_case(s, expected)


def oracle(s):
    return max(s[:i].count("u") - s[:i].count("d") for i in range(len(s) + 1))


def test_random():
    """Compare small random inputs to an independent calculation."""
    rng = random.Random(18)
    for _ in range(80):
        s = ""
        for _ in range(rng.randrange(9)):
            i = rng.randrange(len(s) + 1)
            s = s[:i] + "ud" + s[i:]
        check_case(s, oracle(s))


def test_large():
    """Check a known result at the input limit."""
    check_case("u" * 5000 + "d" * 5000, 5000)

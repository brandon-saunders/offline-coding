from copy import deepcopy
import random

import pytest
from pytest import param

from problem import Solution
from testinfo import check


def check_case(s, expected):
    check(
        lambda: Solution().echoFold(deepcopy(s)),
        expected,
        inputs={"s": s},
    )


@pytest.mark.parametrize(
    "s, expected",
    [
        param("abba", "", id="example-1"),
        param("abbc", "ac", id="example-2"),
        param("", "", id="boundary-1"),
        param("aaa", "a", id="boundary-2"),
    ],
)
def test_cases(s, expected):
    """Examples and boundaries for Echo Fold."""
    check_case(s, expected)


def oracle(s):
    while True:
        for i in range(1, len(s)):
            if s[i] == s[i - 1]:
                s = s[: i - 1] + s[i + 1 :]
                break
        else:
            return s


def test_random():
    """Compare small random inputs to an independent calculation."""
    rng = random.Random(16)
    for _ in range(80):
        s = "".join(rng.choices("abc", k=rng.randrange(11)))
        check_case(s, oracle(s))


def test_large():
    """Check a known result at the input limit."""
    check_case("a" * 10000, "")

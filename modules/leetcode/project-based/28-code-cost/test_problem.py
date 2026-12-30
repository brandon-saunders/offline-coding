from copy import deepcopy
import random

import pytest
from pytest import param

from problem import Solution
from testinfo import check


def check_case(words, expected):
    check(
        lambda: Solution().codeCost(deepcopy(words)),
        expected,
        inputs={"words": words},
    )


@pytest.mark.parametrize(
    "words, expected",
    [
        param(["go", "gone"], 4, id="example-1"),
        param(["a", "a"], 1, id="example-2"),
        param([""], 0, id="boundary-1"),
        param(["an", "as", "is"], 5, id="boundary-2"),
    ],
)
def test_cases(words, expected):
    """Examples and boundaries for Code Cost."""
    check_case(words, expected)


def oracle(words):
    return len({w[:i] for w in words for i in range(1, len(w) + 1)})


def test_random():
    """Compare small random inputs to an independent calculation."""
    rng = random.Random(28)
    for _ in range(80):
        words = [
            "".join(rng.choices("abc", k=rng.randrange(6))) for _ in range(rng.randrange(9))
        ]
        check_case(words, oracle(words))


def test_large():
    """Check a known result at the input limit."""
    check_case(["x" * 100] * 10000, 100)

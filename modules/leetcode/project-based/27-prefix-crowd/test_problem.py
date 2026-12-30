from copy import deepcopy
import random

import pytest
from pytest import param

from problem import Solution
from testinfo import check


def check_case(words, expected):
    check(
        lambda: Solution().prefixCrowd(deepcopy(words)),
        expected,
        inputs={"words": words},
    )


@pytest.mark.parametrize(
    "words, expected",
    [
        param(["cat", "car"], 2, id="example-1"),
        param(["a", "b"], 0, id="example-2"),
        param([], 0, id="boundary-1"),
        param(["abc", "abc", ""], 3, id="boundary-2"),
    ],
)
def test_cases(words, expected):
    """Examples and boundaries for Prefix Crowd."""
    check_case(words, expected)


def oracle(words):
    import os

    return max(
        (len(os.path.commonprefix([x, y])) for i, x in enumerate(words) for y in words[:i]),
        default=0,
    )


def test_random():
    """Compare small random inputs to an independent calculation."""
    rng = random.Random(27)
    for _ in range(80):
        words = [
            "".join(rng.choices("abc", k=rng.randrange(6))) for _ in range(rng.randrange(9))
        ]
        check_case(words, oracle(words))


def test_large():
    """Check a known result at the input limit."""
    check_case(["x" * 100] * 10000, 100)

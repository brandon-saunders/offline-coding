from copy import deepcopy
import random

import pytest
from pytest import param

from problem import Solution
from testinfo import check


def check_case(w, h, expected):
    check(
        lambda: Solution().tileCuts(deepcopy(w), deepcopy(h)),
        expected,
        inputs={"w": w, "h": h},
    )


@pytest.mark.parametrize(
    "w, h, expected",
    [
        param(6, 4, 6, id="example-1"),
        param(5, 5, 1, id="example-2"),
        param(1, 9, 9, id="boundary-1"),
        param(5, 3, 15, id="boundary-2"),
    ],
)
def test_cases(w, h, expected):
    """Examples and boundaries for Tile Cuts."""
    check_case(w, h, expected)


def oracle(w, h):
    s = max(i for i in range(1, min(w, h) + 1) if w % i == h % i == 0)
    return w * h // (s * s)


def test_random():
    """Compare small random inputs to an independent calculation."""
    rng = random.Random(45)
    for _ in range(80):
        w, h = rng.randint(1, 60), rng.randint(1, 60)
        check_case(w, h, oracle(w, h))


def test_large():
    """Check a known result at the input limit."""
    check_case(1000000, 999999, 999999000000)

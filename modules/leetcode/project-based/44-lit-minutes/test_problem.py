from copy import deepcopy
import random

import pytest
from pytest import param

from problem import Solution
from testinfo import check


def check_case(slots, expected):
    check(
        lambda: Solution().litMinutes(deepcopy(slots)),
        expected,
        inputs={"slots": slots},
    )


@pytest.mark.parametrize(
    "slots, expected",
    [
        param([[1, 4], [2, 6]], 5, id="example-1"),
        param([], 0, id="example-2"),
        param([[0, 5], [1, 2], [4, 6]], 6, id="boundary-1"),
        param([[2, 3], [0, 1]], 2, id="boundary-2"),
    ],
)
def test_cases(slots, expected):
    """Examples and boundaries for Lit Minutes."""
    check_case(slots, expected)


def oracle(slots):
    return len({i for start, end in slots for i in range(start, end)})


def test_random():
    """Compare small random inputs to an independent calculation."""
    rng = random.Random(44)
    for _ in range(80):
        slots = [sorted(rng.sample(range(10), 2)) for _ in range(rng.randrange(9))]
        check_case(slots, oracle(slots))


def test_large():
    """Check a known result at the input limit."""
    check_case([[0, 1000000]] * 10000, 1000000)

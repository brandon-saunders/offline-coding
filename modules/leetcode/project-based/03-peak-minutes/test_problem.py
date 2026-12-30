from copy import deepcopy
import random

import pytest
from pytest import param

from problem import Solution
from testinfo import check


def check_case(slots, expected):
    check(
        lambda: Solution().peakMinutes(deepcopy(slots)),
        expected,
        inputs={"slots": slots},
    )


@pytest.mark.parametrize(
    "slots, expected",
    [
        param([[0, 5], [1, 2], [3, 5]], 3, id="example-1"),
        param([], 0, id="example-2"),
        param([[1, 4], [4, 6]], 5, id="example-3"),
        param([[0, 1000000000]], 1000000000, id="wide"),
        param([[1, 5], [1, 5]], 4, id="duplicate"),
        param([[0, 9], [4, 7], [5, 6]], 1, id="new-peak"),
        param([[1, 2], [4, 7]], 4, id="gap"),
    ],
)
def test_cases(slots, expected):
    """Examples and edge cases for Peak Minutes."""
    check_case(slots, expected)


def test_random():
    """Brute-force check against independently constructed small cases."""
    rng = random.Random(3)
    for _ in range(120):
        slots = [sorted(rng.sample(range(13), 2)) for _ in range(rng.randrange(10))]
        counts = [sum(a <= t < b for a, b in slots) for t in range(12)]
        check_case(slots, counts.count(max(counts)) if slots else 0)


def test_large():
    """Performance at the input limit."""
    check_case([[i, i + 2] for i in range(100000)], 99999)

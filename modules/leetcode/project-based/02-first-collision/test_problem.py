from copy import deepcopy
import random

import pytest
from pytest import param

from problem import Solution
from testinfo import check


def check_case(slots, expected):
    check(
        lambda: Solution().firstCollision(deepcopy(slots)),
        expected,
        inputs={"slots": slots},
    )


@pytest.mark.parametrize(
    "slots, expected",
    [
        param([[4, 7], [1, 5]], 4, id="example-1"),
        param([[1, 2], [2, 3]], -1, id="example-2"),
        param([], -1, id="empty"),
        param([[1, 2]], -1, id="single"),
        param([[0, 9], [5, 6], [2, 3]], 2, id="nested"),
        param([[0, 1], [0, 1]], 0, id="same-start"),
        param([[1, 5], [5, 8], [7, 9]], 7, id="later-conflict"),
    ],
)
def test_cases(slots, expected):
    """Examples and edge cases for First Collision."""
    check_case(slots, expected)


def test_random():
    """Brute-force check against independently constructed small cases."""
    rng = random.Random(2)
    for _ in range(120):
        slots = [sorted(rng.sample(range(13), 2)) for _ in range(rng.randrange(10))]
        counts = [sum(a <= t < b for a, b in slots) for t in range(12)]
        check_case(slots, next((t for t, count in enumerate(counts) if count >= 2), -1))


def test_large():
    """Performance at the input limit."""
    check_case([[i, i + 1] for i in reversed(range(100000))], -1)

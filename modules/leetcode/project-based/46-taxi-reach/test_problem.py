from copy import deepcopy
import random

import pytest
from pytest import param

from problem import Solution
from testinfo import check


def check_case(points, expected):
    check(
        lambda: Solution().taxiReach(deepcopy(points)),
        expected,
        inputs={"points": points},
    )


@pytest.mark.parametrize(
    "points, expected",
    [
        param([[0, 1], [2, 0]], 3, id="example-1"),
        param([[1, 1]], 0, id="example-2"),
        param([], 0, id="boundary-1"),
        param([[1, 1], [1, 1]], 0, id="boundary-2"),
    ],
)
def test_cases(points, expected):
    """Examples and boundaries for Taxi Reach."""
    check_case(points, expected)


def oracle(points):
    return max((abs(x - u) + abs(y - v) for x, y in points for u, v in points), default=0)


def test_random():
    """Compare small random inputs to an independent calculation."""
    rng = random.Random(46)
    for _ in range(80):
        points = [[rng.randrange(10), rng.randrange(10)] for _ in range(rng.randrange(10))]
        check_case(points, oracle(points))


def test_large():
    """Check a known result at the input limit."""
    check_case([[i, i] for i in range(10000)], 19998)

from copy import deepcopy
import random

import pytest
from pytest import param

from problem import Solution
from testinfo import check


def check_case(grid, expected):
    check(
        lambda: Solution().darkSquare(deepcopy(grid)),
        expected,
        inputs={"grid": grid},
    )


@pytest.mark.parametrize(
    "grid, expected",
    [
        param([[0, 0], [0, 0]], 2, id="example-1"),
        param([[1]], 0, id="example-2"),
        param([[1, 0], [0, 0]], 1, id="boundary-1"),
        param([[0]], 1, id="boundary-2"),
    ],
)
def test_cases(grid, expected):
    """Examples and boundaries for Dark Square."""
    check_case(grid, expected)


def oracle(grid):
    best = 0
    for i in range(len(grid)):
        for j in range(len(grid[0])):
            for k in range(1, min(len(grid) - i, len(grid[0]) - j) + 1):
                if not any(any(row[j : j + k]) for row in grid[i : i + k]):
                    best = max(best, k)
    return best


def test_random():
    """Compare small random inputs to an independent calculation."""
    rng = random.Random(41)
    for _ in range(80):
        grid = [
            rng.choices(range(2), k=w)
            for w in [rng.randint(1, 5)]
            for _ in range(rng.randint(1, 5))
        ]
        check_case(grid, oracle(grid))


def test_large():
    """Check a known result at the input limit."""
    check_case([[0] * 100 for _ in range(100)], 100)

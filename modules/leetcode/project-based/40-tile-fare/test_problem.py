from copy import deepcopy
import random

import pytest
from pytest import param

from problem import Solution
from testinfo import check


def check_case(grid, expected):
    check(
        lambda: Solution().tileFare(deepcopy(grid)),
        expected,
        inputs={"grid": grid},
    )


@pytest.mark.parametrize(
    "grid, expected",
    [
        param([[1, 3], [1, 2]], 4, id="example-1"),
        param([[7]], 7, id="example-2"),
        param([[1, 0, 1]], 2, id="boundary-1"),
        param([[3], [4]], 7, id="boundary-2"),
    ],
)
def test_cases(grid, expected):
    """Examples and boundaries for Tile Fare."""
    check_case(grid, expected)


def oracle(grid):
    def walk(i, j):
        if i == len(grid) - 1 and j == len(grid[0]) - 1:
            return grid[i][j]
        return grid[i][j] + min(
            walk(x, y)
            for x, y in [(i + 1, j), (i, j + 1)]
            if x < len(grid) and y < len(grid[0])
        )

    return walk(0, 0)


def test_random():
    """Compare small random inputs to an independent calculation."""
    rng = random.Random(40)
    for _ in range(80):
        grid = [
            rng.choices(range(9), k=w)
            for w in [rng.randint(1, 5)]
            for _ in range(rng.randint(1, 5))
        ]
        check_case(grid, oracle(grid))


def test_large():
    """Check a known result at the input limit."""
    check_case([[1] * 100 for _ in range(100)], 199)

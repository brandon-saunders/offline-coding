from copy import deepcopy
import random

import pytest
from pytest import param

from problem import Solution
from testinfo import check


def check_case(grid, expected):
    check(
        lambda: Solution().lastSignal(deepcopy(grid)),
        expected,
        inputs={"grid": grid},
    )


@pytest.mark.parametrize(
    "grid, expected",
    [
        param(['S..S'], 1, id="example-1"),
        param(['S#.'], -1, id="example-2"),
        param(['S#.', '...'], 4, id="example-3"),
        param(['#'], 0, id="wall"),
        param(['SS'], 0, id="all-active"),
        param(['.'], -1, id="no-source"),
        param(['S#', '#.'], -1, id="diagonal"),
        param(['S', '.', '.'], 2, id="column"),
        param(['S..#.'], -1, id="partially-reached"),
    ],
)
def test_cases(grid, expected):
    """Examples and edge cases for Last Signal."""
    check_case(grid, expected)


def test_random():
    """Brute-force check against independently constructed small cases."""
    rng = random.Random(6)
    for _ in range(100):
        h, w = rng.randint(1, 5), rng.randint(1, 6)
        grid = ["".join(rng.choices("S.#", k=w)) for _ in range(h)]
        active = {(r, c) for r in range(h) for c in range(w) if grid[r][c] == "S"}
        waiting = {(r, c) for r in range(h) for c in range(w) if grid[r][c] == "."}
        t = 0
        while waiting:
            new = {(r, c) for r, c in waiting if any(abs(r-x) + abs(c-y) == 1 for x, y in active)}
            if not new:
                t = -1
                break
            waiting -= new
            active |= new
            t += 1
        check_case(grid, t)


def test_large():
    """Performance at the input limit."""
    check_case(["S" + "." * 99999], 99999)

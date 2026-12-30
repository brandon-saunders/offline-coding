from copy import deepcopy
import random

import pytest
from pytest import param

from problem import Solution
from testinfo import check


def check_case(n, edges, expected):
    check(
        lambda: Solution().relayTime(deepcopy(n), deepcopy(edges)),
        expected,
        inputs={"n": n, "edges": edges},
    )


@pytest.mark.parametrize(
    "n, edges, expected",
    [
        param(2, [[0, 1]], 1, id="example-1"),
        param(2, [], -1, id="example-2"),
        param(1, [], 0, id="boundary-1"),
        param(3, [[1, 0], [1, 2]], -1, id="boundary-2"),
    ],
)
def test_cases(n, edges, expected):
    """Examples and boundaries for Relay Time."""
    check_case(n, edges, expected)


def oracle(n, edges):
    seen = {0}
    for ticks in range(n):
        if n - 1 in seen:
            return ticks
        seen |= {v for u, v in edges if u in seen}
    return -1


def test_random():
    """Compare small random inputs to an independent calculation."""
    rng = random.Random(34)
    for _ in range(80):
        n = rng.randint(1, 7)
        edges = [[rng.randrange(n), rng.randrange(n)] for _ in range(rng.randrange(10))]
        check_case(n, edges, oracle(n, edges))


def test_large():
    """Check a known result at the input limit."""
    check_case(1000, [[i, i + 1] for i in range(999)], 999)

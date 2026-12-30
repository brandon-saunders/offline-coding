from copy import deepcopy
import random

import pytest
from pytest import param

from problem import Solution
from testinfo import check


def check_case(n, edges, expected):
    check(
        lambda: Solution().tollRoute(deepcopy(n), deepcopy(edges)),
        expected,
        inputs={"n": n, "edges": edges},
    )


@pytest.mark.parametrize(
    "n, edges, expected",
    [
        param(2, [[0, 1, 5]], 5, id="example-1"),
        param(1, [], 0, id="example-2"),
        param(2, [[1, 0, 2]], -1, id="boundary-1"),
        param(3, [[0, 2, 9], [0, 1, 0], [1, 2, 1]], 1, id="boundary-2"),
    ],
)
def test_cases(n, edges, expected):
    """Examples and boundaries for Toll Route."""
    check_case(n, edges, expected)


def oracle(n, edges):
    cost = {0: 0}
    for _ in range(n - 1):
        old = cost.copy()
        for u, v, c in edges:
            if u in old:
                cost[v] = min(cost.get(v, float("inf")), old[u] + c)
    return cost.get(n - 1, -1)


def test_random():
    """Compare small random inputs to an independent calculation."""
    rng = random.Random(36)
    for _ in range(80):
        n = rng.randint(1, 7)
        edges = [[rng.randrange(n), rng.randrange(n)] for _ in range(rng.randrange(10))]
        for edge in edges:
            edge.append(rng.randrange(10))
        check_case(n, edges, oracle(n, edges))


def test_large():
    """Check a known result at the input limit."""
    check_case(1000, [[i, i + 1, 3] for i in range(999)], 2997)

from copy import deepcopy
import random

import pytest
from pytest import param

from problem import Solution
from testinfo import check


def check_case(n, edges, expected):
    check(
        lambda: Solution().cableBudget(deepcopy(n), deepcopy(edges)),
        expected,
        inputs={"n": n, "edges": edges},
    )


@pytest.mark.parametrize(
    "n, edges, expected",
    [
        param(2, [[0, 1, 4]], 4, id="example-1"),
        param(2, [], -1, id="example-2"),
        param(1, [], 0, id="boundary-1"),
        param(3, [[0, 1, 5], [0, 2, 1], [2, 1, 2]], 3, id="boundary-2"),
    ],
)
def test_cases(n, edges, expected):
    """Examples and boundaries for Cable Budget."""
    check_case(n, edges, expected)


def oracle(n, edges):
    from itertools import combinations

    totals = []
    for group in combinations(edges, n - 1):
        seen = {0}
        for _ in range(n):
            for u, v, _ in group:
                if u in seen or v in seen:
                    seen.update([u, v])
        if len(seen) == n:
            totals.append(sum(e[2] for e in group))
    return min(totals, default=-1)


def test_random():
    """Compare small random inputs to an independent calculation."""
    rng = random.Random(35)
    for _ in range(80):
        n = rng.randint(1, 7)
        edges = [[rng.randrange(n), rng.randrange(n)] for _ in range(rng.randrange(10))]
        for edge in edges:
            edge.append(rng.randrange(10))
        check_case(n, edges, oracle(n, edges))


def test_large():
    """Check a known result at the input limit."""
    check_case(1000, [[i, i + 1, 2] for i in range(999)], 1998)

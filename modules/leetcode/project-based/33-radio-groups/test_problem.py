from copy import deepcopy
import random

import pytest
from pytest import param

from problem import Solution
from testinfo import check


def check_case(n, edges, expected):
    check(
        lambda: Solution().radioGroups(deepcopy(n), deepcopy(edges)),
        expected,
        inputs={"n": n, "edges": edges},
    )


@pytest.mark.parametrize(
    "n, edges, expected",
    [
        param(3, [[0, 1]], 2, id="example-1"),
        param(1, [], 1, id="example-2"),
        param(2, [[0, 0]], 2, id="boundary-1"),
        param(3, [[1, 2], [0, 1], [1, 0]], 1, id="boundary-2"),
    ],
)
def test_cases(n, edges, expected):
    """Examples and boundaries for Radio Groups."""
    check_case(n, edges, expected)


def oracle(n, edges):
    labels = list(range(n))
    for u, v in edges:
        labels = [labels[u] if x == labels[v] else x for x in labels]
    return len(set(labels))


def test_random():
    """Compare small random inputs to an independent calculation."""
    rng = random.Random(33)
    for _ in range(80):
        n = rng.randint(1, 7)
        edges = [[rng.randrange(n), rng.randrange(n)] for _ in range(rng.randrange(10))]
        check_case(n, edges, oracle(n, edges))


def test_large():
    """Check a known result at the input limit."""
    check_case(1000, [[i, i + 1] for i in range(999)], 1)

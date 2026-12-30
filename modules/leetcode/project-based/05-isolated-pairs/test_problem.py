from copy import deepcopy
import random

import pytest
from pytest import param

from problem import Solution
from testinfo import check


def check_case(n, links, expected):
    check(
        lambda: Solution().isolatedPairs(deepcopy(n), deepcopy(links)),
        expected,
        inputs={"n": n, "links": links},
    )


@pytest.mark.parametrize(
    "n, links, expected",
    [
        param(4, [[0, 1], [2, 3]], 4, id="example-1"),
        param(3, [], 3, id="example-2"),
        param(1, [[0, 0]], 0, id="singleton"),
        param(3, [[0, 1], [1, 2]], 0, id="connected"),
        param(5, [[0, 1], [1, 0], [2, 2]], 9, id="repeat-loop"),
        param(6, [[0, 1], [1, 2], [3, 4]], 11, id="three-groups"),
    ],
)
def test_cases(n, links, expected):
    """Examples and edge cases for Isolated Pairs."""
    check_case(n, links, expected)


def test_random():
    """Brute-force check against independently constructed small cases."""
    rng = random.Random(5)
    for _ in range(100):
        n = rng.randint(1, 9)
        links = [[rng.randrange(n), rng.randrange(n)] for _ in range(rng.randrange(20))]
        reach = [[a == b for b in range(n)] for a in range(n)]
        for a, b in links:
            reach[a][b] = reach[b][a] = True
        for k in range(n):
            for a in range(n):
                for b in range(n):
                    reach[a][b] |= reach[a][k] and reach[k][b]
        check_case(n, links, sum(not reach[a][b] for a in range(n) for b in range(a)))


def test_large():
    """Performance at the input limit."""
    check_case(100000, [], 4999950000)
    check_case(100000, [[i, i + 1] for i in range(99999)], 0)

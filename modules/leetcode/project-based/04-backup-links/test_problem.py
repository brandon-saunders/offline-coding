from copy import deepcopy
import random

import pytest
from pytest import param

from problem import Solution
from testinfo import check


def check_case(n, links, expected):
    check(
        lambda: Solution().backupLinks(deepcopy(n), deepcopy(links)),
        expected,
        inputs={"n": n, "links": links},
    )


@pytest.mark.parametrize(
    "n, links, expected",
    [
        param(3, [[0, 1], [1, 2], [2, 0]], [2], id="example-1"),
        param(1, [[0, 0]], [0], id="example-2"),
        param(2, [], [], id="empty"),
        param(2, [[0, 1], [1, 0], [0, 1]], [1, 2], id="repeated"),
        param(5, [[1, 1], [1, 3], [2, 4], [3, 4], [1, 2]], [0, 4], id="join-groups"),
    ],
)
def test_cases(n, links, expected):
    """Examples and edge cases for Backup Links."""
    check_case(n, links, expected)


def test_random():
    """Brute-force check against independently constructed small cases."""
    rng = random.Random(4)
    for _ in range(100):
        n = rng.randint(1, 9)
        links = [[rng.randrange(n), rng.randrange(n)] for _ in range(rng.randrange(20))]
        adj = [set() for _ in range(n)]
        answer = []
        for i, (a, b) in enumerate(links):
            seen = {a}
            stack = [a]
            while stack:
                for v in adj[stack.pop()] - seen:
                    seen.add(v)
                    stack.append(v)
            if b in seen:
                answer.append(i)
            adj[a].add(b)
            adj[b].add(a)
        check_case(n, links, answer)


def test_large():
    """Performance at the input limit."""
    links = [[i, i + 1] for i in range(99999)]
    check_case(100000, links + [[0, 99999]], [99999])

from copy import deepcopy
import random

import pytest
from pytest import param

from problem import Solution
from testinfo import check


def check_case(slots, expected):
    check(
        lambda: Solution().showSlots(deepcopy(slots)),
        expected,
        inputs={"slots": slots},
    )


@pytest.mark.parametrize(
    "slots, expected",
    [
        param([[0, 2], [2, 4]], 2, id="example-1"),
        param([[0, 3], [1, 2]], 1, id="example-2"),
        param([], 0, id="boundary-1"),
        param([[0, 9], [3, 4], [1, 2]], 2, id="boundary-2"),
    ],
)
def test_cases(slots, expected):
    """Examples and boundaries for Show Slots."""
    check_case(slots, expected)


def oracle(slots):
    from itertools import combinations

    for k in range(len(slots), -1, -1):
        for group in combinations(sorted(slots), k):
            if all(a[1] <= b[0] for a, b in zip(group, group[1:])):
                return k


def test_random():
    """Compare small random inputs to an independent calculation."""
    rng = random.Random(43)
    for _ in range(80):
        slots = [sorted(rng.sample(range(10), 2)) for _ in range(rng.randrange(9))]
        check_case(slots, oracle(slots))


def test_large():
    """Check a known result at the input limit."""
    check_case([[i, i + 1] for i in range(10000)], 10000)

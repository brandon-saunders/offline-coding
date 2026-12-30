from copy import deepcopy
from itertools import permutations
import random

import pytest
from pytest import param

from problem import Solution
from testinfo import check


def check_case(logs, expected):
    check(
        lambda: Solution().forcedBuildOrder(deepcopy(logs)),
        expected,
        inputs={"logs": logs},
    )


@pytest.mark.parametrize(
    "logs, expected",
    [
        param(['ac', 'cb'], 'acb', id="example-1"),
        param(['ab', 'ac'], '', id="example-2"),
        param(['ab', 'ba'], '', id="example-3"),
        param([], '', id="empty"),
        param(['', 'a'], 'a', id="one"),
        param(['abc', 'ab', 'bc', 'ac'], 'abc', id="duplicate-edges"),
        param(['ab', 'z'], '', id="isolated"),
        param(['abc', 'cb'], '', id="late-cycle"),
        param(['cab', 'cad', 'bd'], 'cabd', id="combined"),
    ],
)
def test_cases(logs, expected):
    """Examples and edge cases for Forced Build Order."""
    check_case(logs, expected)


def test_random():
    """Brute-force check against independently constructed small cases."""
    rng = random.Random(7)
    for _ in range(80):
        letters = "abcdef"[:rng.randint(1, 6)]
        logs = ["".join(rng.sample(letters, rng.randrange(len(letters)+1))) for _ in range(rng.randrange(9))]
        answers = []
        for order in permutations(sorted(set("".join(logs)))):
            if all(sorted(log, key=order.index) == list(log) for log in logs):
                answers.append("".join(order))
        check_case(logs, answers[0] if len(answers) == 1 else "")


def test_large():
    """Performance at the input limit."""
    check_case(["za"] * 50000, "za")

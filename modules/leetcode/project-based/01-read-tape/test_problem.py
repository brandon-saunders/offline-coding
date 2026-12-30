from copy import deepcopy
import random

import pytest
from pytest import param

from problem import Solution
from testinfo import check


def check_case(tape, expected):
    check(
        lambda: Solution().readTape(deepcopy(tape)),
        expected,
        inputs={"tape": tape},
    )


@pytest.mark.parametrize(
    "tape, expected",
    [
        param('3#a#b0#', ['a#b', ''], id="example-1"),
        param('', [], id="example-2"),
        param('2#411#x', ['41', 'x'], id="example-3"),
        param('0#0#', ['', ''], id="empty-pair"),
        param('0002#é界', ['é界'], id="characters"),
        param('10#0123456789', ['0123456789'], id="long-count"),
        param('1##1# ', ['#', ' '], id="literal-symbols"),
    ],
)
def test_cases(tape, expected):
    """Examples and edge cases for Read Tape."""
    check_case(tape, expected)


def test_random():
    """Brute-force check against independently constructed small cases."""
    rng = random.Random(1)
    for _ in range(100):
        messages = ["".join(rng.choices("ab 12#界", k=rng.randrange(16))) for _ in range(rng.randrange(12))]
        tape = "".join(f"{len(s)}#{s}" for s in messages)
        check_case(tape, messages)


def test_large():
    """Performance at the input limit."""
    check_case("0" * 99999 + "#", [""])
    check_case("1##0#" * 20000, ["#", ""] * 20000)

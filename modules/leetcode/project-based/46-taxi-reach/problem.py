# Run the tests from the repo root:
#   run pb 46
#   run 46-taxi-reach
#   run pb 46 -v               # verbose output
#   run pb 46 -k <test_name>   # run only matching tests
#   run pb 46 -d               # run this file's __main__ block (debugging)
#
# Reset the problem (asks for confirmation):
#   rst pb 46
#   rst --all                  # reset all problems
# Without the .venv activated, use scripts/run and scripts/rst instead.

class Solution:
    def taxiReach(self, points: list[list[int]]) -> int:
        raise NotImplementedError


if __name__ == "__main__":
    # print(Solution().taxiReach([[0, 1], [2, 0]]))
    # # expected: 3
    pass

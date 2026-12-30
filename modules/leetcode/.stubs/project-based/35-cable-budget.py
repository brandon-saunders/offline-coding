# Run the tests from the repo root:
#   run pb 35
#   run 35-cable-budget
#   run pb 35 -v               # verbose output
#   run pb 35 -k <test_name>   # run only matching tests
#   run pb 35 -d               # run this file's __main__ block (debugging)
#
# Reset the problem (asks for confirmation):
#   rst pb 35
#   rst --all                  # reset all problems
# Without the .venv activated, use scripts/run and scripts/rst instead.

class Solution:
    def cableBudget(self, n: int, edges: list[list[int]]) -> int:
        raise NotImplementedError


if __name__ == "__main__":
    # print(Solution().cableBudget(2, [[0, 1, 4]]))
    # # expected: 4
    pass

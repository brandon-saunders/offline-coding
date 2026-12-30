# Run the tests from the repo root:
#   run pb 47
#   run 47-switch-cost
#   run pb 47 -v               # verbose output
#   run pb 47 -k <test_name>   # run only matching tests
#   run pb 47 -d               # run this file's __main__ block (debugging)
#
# Reset the problem (asks for confirmation):
#   rst pb 47
#   rst --all                  # reset all problems
# Without the .venv activated, use scripts/run and scripts/rst instead.

class Solution:
    def switchCost(self, a: int, b: int) -> int:
        raise NotImplementedError


if __name__ == "__main__":
    # print(Solution().switchCost(3, 5))
    # # expected: 2
    pass

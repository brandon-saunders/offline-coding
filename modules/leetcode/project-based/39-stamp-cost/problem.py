# Run the tests from the repo root:
#   run pb 39
#   run 39-stamp-cost
#   run pb 39 -v               # verbose output
#   run pb 39 -k <test_name>   # run only matching tests
#   run pb 39 -d               # run this file's __main__ block (debugging)
#
# Reset the problem (asks for confirmation):
#   rst pb 39
#   rst --all                  # reset all problems
# Without the .venv activated, use scripts/run and scripts/rst instead.

class Solution:
    def stampCost(self, a: list[int], k: int) -> int:
        raise NotImplementedError


if __name__ == "__main__":
    # print(Solution().stampCost([2, 3], 6))
    # # expected: 2
    pass

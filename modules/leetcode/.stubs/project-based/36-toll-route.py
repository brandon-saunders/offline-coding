# Run the tests from the repo root:
#   run pb 36
#   run 36-toll-route
#   run pb 36 -v               # verbose output
#   run pb 36 -k <test_name>   # run only matching tests
#   run pb 36 -d               # run this file's __main__ block (debugging)
#
# Reset the problem (asks for confirmation):
#   rst pb 36
#   rst --all                  # reset all problems
# Without the .venv activated, use scripts/run and scripts/rst instead.

class Solution:
    def tollRoute(self, n: int, edges: list[list[int]]) -> int:
        raise NotImplementedError


if __name__ == "__main__":
    # print(Solution().tollRoute(2, [[0, 1, 5]]))
    # # expected: 5
    pass

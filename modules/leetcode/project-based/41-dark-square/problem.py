# Run the tests from the repo root:
#   run pb 41
#   run 41-dark-square
#   run pb 41 -v               # verbose output
#   run pb 41 -k <test_name>   # run only matching tests
#   run pb 41 -d               # run this file's __main__ block (debugging)
#
# Reset the problem (asks for confirmation):
#   rst pb 41
#   rst --all                  # reset all problems
# Without the .venv activated, use scripts/run and scripts/rst instead.

class Solution:
    def darkSquare(self, grid: list[list[int]]) -> int:
        raise NotImplementedError


if __name__ == "__main__":
    # print(Solution().darkSquare([[0, 0], [0, 0]]))
    # # expected: 2
    pass

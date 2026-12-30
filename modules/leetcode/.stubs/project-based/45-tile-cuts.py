# Run the tests from the repo root:
#   run pb 45
#   run 45-tile-cuts
#   run pb 45 -v               # verbose output
#   run pb 45 -k <test_name>   # run only matching tests
#   run pb 45 -d               # run this file's __main__ block (debugging)
#
# Reset the problem (asks for confirmation):
#   rst pb 45
#   rst --all                  # reset all problems
# Without the .venv activated, use scripts/run and scripts/rst instead.

class Solution:
    def tileCuts(self, w: int, h: int) -> int:
        raise NotImplementedError


if __name__ == "__main__":
    # print(Solution().tileCuts(6, 4))
    # # expected: 6
    pass

# Run the tests from the repo root:
#   run pb 14
#   run 14-dock-pairs
#   run pb 14 -v               # verbose output
#   run pb 14 -k <test_name>   # run only matching tests
#   run pb 14 -d               # run this file's __main__ block (debugging)
#
# Reset the problem (asks for confirmation):
#   rst pb 14
#   rst --all                  # reset all problems
# Without the .venv activated, use scripts/run and scripts/rst instead.

class Solution:
    def dockPairs(self, a: list[int], k: int) -> int:
        raise NotImplementedError


if __name__ == "__main__":
    # print(Solution().dockPairs([1, 4, 3], 5))
    # # expected: 1
    pass

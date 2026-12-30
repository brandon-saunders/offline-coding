# Run the tests from the repo root:
#   run pb 15
#   run 15-shared-stops
#   run pb 15 -v               # verbose output
#   run pb 15 -k <test_name>   # run only matching tests
#   run pb 15 -d               # run this file's __main__ block (debugging)
#
# Reset the problem (asks for confirmation):
#   rst pb 15
#   rst --all                  # reset all problems
# Without the .venv activated, use scripts/run and scripts/rst instead.

class Solution:
    def sharedStops(self, a: list[int], b: list[int]) -> int:
        raise NotImplementedError


if __name__ == "__main__":
    # print(Solution().sharedStops([1, 1, 2], [1, 3]))
    # # expected: 1
    pass

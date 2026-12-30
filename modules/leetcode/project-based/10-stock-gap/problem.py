# Run the tests from the repo root:
#   run pb 10
#   run 10-stock-gap
#   run pb 10 -v               # verbose output
#   run pb 10 -k <test_name>   # run only matching tests
#   run pb 10 -d               # run this file's __main__ block (debugging)
#
# Reset the problem (asks for confirmation):
#   rst pb 10
#   rst --all                  # reset all problems
# Without the .venv activated, use scripts/run and scripts/rst instead.

class Solution:
    def stockGap(self, a: list[int], b: list[int]) -> int:
        raise NotImplementedError


if __name__ == "__main__":
    # print(Solution().stockGap([1], [1, 1]))
    # # expected: 1
    pass

# Run the tests from the repo root:
#   run pb 24
#   run 24-tower-height
#   run pb 24 -v               # verbose output
#   run pb 24 -k <test_name>   # run only matching tests
#   run pb 24 -d               # run this file's __main__ block (debugging)
#
# Reset the problem (asks for confirmation):
#   rst pb 24
#   rst --all                  # reset all problems
# Without the .venv activated, use scripts/run and scripts/rst instead.

class Solution:
    def towerHeight(self, a: list[int]) -> int:
        raise NotImplementedError


if __name__ == "__main__":
    # print(Solution().towerHeight([]))
    # # expected: 1
    pass

# Run the tests from the repo root:
#   run pb 13
#   run 13-full-palette
#   run pb 13 -v               # verbose output
#   run pb 13 -k <test_name>   # run only matching tests
#   run pb 13 -d               # run this file's __main__ block (debugging)
#
# Reset the problem (asks for confirmation):
#   rst pb 13
#   rst --all                  # reset all problems
# Without the .venv activated, use scripts/run and scripts/rst instead.

class Solution:
    def fullPalette(self, s: str) -> int:
        raise NotImplementedError


if __name__ == "__main__":
    # print(Solution().fullPalette('abca'))
    # # expected: 3
    pass

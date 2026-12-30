# Run the tests from the repo root:
#   run pb 6
#   run 06-last-signal
#   run pb 6 -v               # verbose output
#   run pb 6 -k <test_name>   # run only matching tests
#   run pb 6 -d               # run this file's __main__ block (debugging)
#
# Reset the problem (asks for confirmation):
#   rst pb 6
#   rst --all                 # reset all problems
# Without the .venv activated, use scripts/run and scripts/rst instead.

class Solution:
    def lastSignal(self, grid: list[str]) -> int:
        raise NotImplementedError


if __name__ == "__main__":
    # print(Solution().lastSignal(['S..S']))
    # # expected: 1
    pass

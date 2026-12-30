# Run the tests from the repo root:
#   run pb 21
#   run 21-signal-spacing
#   run pb 21 -v               # verbose output
#   run pb 21 -k <test_name>   # run only matching tests
#   run pb 21 -d               # run this file's __main__ block (debugging)
#
# Reset the problem (asks for confirmation):
#   rst pb 21
#   rst --all                  # reset all problems
# Without the .venv activated, use scripts/run and scripts/rst instead.

class Solution:
    def signalSpacing(self, a: list[int], k: int) -> int:
        raise NotImplementedError


if __name__ == "__main__":
    # print(Solution().signalSpacing([0, 3, 9], 2))
    # # expected: 9
    pass

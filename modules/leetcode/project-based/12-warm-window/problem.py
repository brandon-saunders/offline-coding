# Run the tests from the repo root:
#   run pb 12
#   run 12-warm-window
#   run pb 12 -v               # verbose output
#   run pb 12 -k <test_name>   # run only matching tests
#   run pb 12 -d               # run this file's __main__ block (debugging)
#
# Reset the problem (asks for confirmation):
#   rst pb 12
#   rst --all                  # reset all problems
# Without the .venv activated, use scripts/run and scripts/rst instead.

class Solution:
    def warmWindow(self, a: list[int], k: int) -> int:
        raise NotImplementedError


if __name__ == "__main__":
    # print(Solution().warmWindow([3, 1, 3], 2))
    # # expected: 0
    pass

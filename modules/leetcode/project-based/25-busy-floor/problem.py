# Run the tests from the repo root:
#   run pb 25
#   run 25-busy-floor
#   run pb 25 -v               # verbose output
#   run pb 25 -k <test_name>   # run only matching tests
#   run pb 25 -d               # run this file's __main__ block (debugging)
#
# Reset the problem (asks for confirmation):
#   rst pb 25
#   rst --all                  # reset all problems
# Without the .venv activated, use scripts/run and scripts/rst instead.

class Solution:
    def busyFloor(self, a: list[int]) -> int:
        raise NotImplementedError


if __name__ == "__main__":
    # print(Solution().busyFloor([0, 0]))
    # # expected: 1
    pass

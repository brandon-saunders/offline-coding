# Run the tests from the repo root:
#   run pb 17
#   run 17-next-surge
#   run pb 17 -v               # verbose output
#   run pb 17 -k <test_name>   # run only matching tests
#   run pb 17 -d               # run this file's __main__ block (debugging)
#
# Reset the problem (asks for confirmation):
#   rst pb 17
#   rst --all                  # reset all problems
# Without the .venv activated, use scripts/run and scripts/rst instead.

class Solution:
    def nextSurge(self, a: list[int]) -> list[int]:
        raise NotImplementedError


if __name__ == "__main__":
    # print(Solution().nextSurge([2, 2, 3]))
    # # expected: [2, 1, 0]
    pass

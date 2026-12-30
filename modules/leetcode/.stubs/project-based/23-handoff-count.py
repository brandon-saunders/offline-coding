# Run the tests from the repo root:
#   run pb 23
#   run 23-handoff-count
#   run pb 23 -v               # verbose output
#   run pb 23 -k <test_name>   # run only matching tests
#   run pb 23 -d               # run this file's __main__ block (debugging)
#
# Reset the problem (asks for confirmation):
#   rst pb 23
#   rst --all                  # reset all problems
# Without the .venv activated, use scripts/run and scripts/rst instead.

class Solution:
    def handoffCount(self, a: list[int]) -> int:
        raise NotImplementedError


if __name__ == "__main__":
    # print(Solution().handoffCount([1, 0]))
    # # expected: 2
    pass

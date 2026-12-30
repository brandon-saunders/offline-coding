# Run the tests from the repo root:
#   run pb 11
#   run 11-quiet-span
#   run pb 11 -v               # verbose output
#   run pb 11 -k <test_name>   # run only matching tests
#   run pb 11 -d               # run this file's __main__ block (debugging)
#
# Reset the problem (asks for confirmation):
#   rst pb 11
#   rst --all                  # reset all problems
# Without the .venv activated, use scripts/run and scripts/rst instead.

class Solution:
    def quietSpan(self, a: list[int], k: int) -> int:
        raise NotImplementedError


if __name__ == "__main__":
    # print(Solution().quietSpan([0, 2, 0], 1))
    # # expected: 3
    pass

# Run the tests from the repo root:
#   run pb 32
#   run 32-safe-codes
#   run pb 32 -v               # verbose output
#   run pb 32 -k <test_name>   # run only matching tests
#   run pb 32 -d               # run this file's __main__ block (debugging)
#
# Reset the problem (asks for confirmation):
#   rst pb 32
#   rst --all                  # reset all problems
# Without the .venv activated, use scripts/run and scripts/rst instead.

class Solution:
    def safeCodes(self, n: int) -> int:
        raise NotImplementedError


if __name__ == "__main__":
    # print(Solution().safeCodes(3))
    # # expected: 5
    pass

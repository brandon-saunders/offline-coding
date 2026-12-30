# Run the tests from the repo root:
#   run pb 42
#   run 42-sync-length
#   run pb 42 -v               # verbose output
#   run pb 42 -k <test_name>   # run only matching tests
#   run pb 42 -d               # run this file's __main__ block (debugging)
#
# Reset the problem (asks for confirmation):
#   rst pb 42
#   rst --all                  # reset all problems
# Without the .venv activated, use scripts/run and scripts/rst instead.

class Solution:
    def syncLength(self, a: str, b: str) -> int:
        raise NotImplementedError


if __name__ == "__main__":
    # print(Solution().syncLength('ab', 'bc'))
    # # expected: 3
    pass

# Run the tests from the repo root:
#   run pb 50
#   run 50-queue-peak
#   run pb 50 -v               # verbose output
#   run pb 50 -k <test_name>   # run only matching tests
#   run pb 50 -d               # run this file's __main__ block (debugging)
#
# Reset the problem (asks for confirmation):
#   rst pb 50
#   rst --all                  # reset all problems
# Without the .venv activated, use scripts/run and scripts/rst instead.

class Solution:
    def queuePeak(self, s: str) -> int:
        raise NotImplementedError


if __name__ == "__main__":
    # print(Solution().queuePeak('saas'))
    # # expected: 2
    pass

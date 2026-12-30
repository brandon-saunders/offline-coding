# Run the tests from the repo root:
#   run pb 16
#   run 16-echo-fold
#   run pb 16 -v               # verbose output
#   run pb 16 -k <test_name>   # run only matching tests
#   run pb 16 -d               # run this file's __main__ block (debugging)
#
# Reset the problem (asks for confirmation):
#   rst pb 16
#   rst --all                  # reset all problems
# Without the .venv activated, use scripts/run and scripts/rst instead.

class Solution:
    def echoFold(self, s: str) -> str:
        raise NotImplementedError


if __name__ == "__main__":
    # print(Solution().echoFold('abba'))
    # # expected: ''
    pass

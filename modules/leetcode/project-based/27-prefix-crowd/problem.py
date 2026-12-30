# Run the tests from the repo root:
#   run pb 27
#   run 27-prefix-crowd
#   run pb 27 -v               # verbose output
#   run pb 27 -k <test_name>   # run only matching tests
#   run pb 27 -d               # run this file's __main__ block (debugging)
#
# Reset the problem (asks for confirmation):
#   rst pb 27
#   rst --all                  # reset all problems
# Without the .venv activated, use scripts/run and scripts/rst instead.

class Solution:
    def prefixCrowd(self, words: list[str]) -> int:
        raise NotImplementedError


if __name__ == "__main__":
    # print(Solution().prefixCrowd(['cat', 'car']))
    # # expected: 2
    pass

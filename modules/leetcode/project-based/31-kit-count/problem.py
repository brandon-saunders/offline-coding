# Run the tests from the repo root:
#   run pb 31
#   run 31-kit-count
#   run pb 31 -v               # verbose output
#   run pb 31 -k <test_name>   # run only matching tests
#   run pb 31 -d               # run this file's __main__ block (debugging)
#
# Reset the problem (asks for confirmation):
#   rst pb 31
#   rst --all                  # reset all problems
# Without the .venv activated, use scripts/run and scripts/rst instead.

class Solution:
    def kitCount(self, a: list[int], k: int) -> int:
        raise NotImplementedError


if __name__ == "__main__":
    # print(Solution().kitCount([1, 1, 2], 2))
    # # expected: 2
    pass

# Run the tests from the repo root:
#   run pb 49
#   run 49-cache-misses
#   run pb 49 -v               # verbose output
#   run pb 49 -k <test_name>   # run only matching tests
#   run pb 49 -d               # run this file's __main__ block (debugging)
#
# Reset the problem (asks for confirmation):
#   rst pb 49
#   rst --all                  # reset all problems
# Without the .venv activated, use scripts/run and scripts/rst instead.

class Solution:
    def cacheMisses(self, a: list[int], k: int) -> int:
        raise NotImplementedError


if __name__ == "__main__":
    # print(Solution().cacheMisses([1, 2, 1], 2))
    # # expected: 2
    pass

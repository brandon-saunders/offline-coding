# Run the tests from the repo root:
#   run pb 5
#   run 05-isolated-pairs
#   run pb 5 -v               # verbose output
#   run pb 5 -k <test_name>   # run only matching tests
#   run pb 5 -d               # run this file's __main__ block (debugging)
#
# Reset the problem (asks for confirmation):
#   rst pb 5
#   rst --all                 # reset all problems
# Without the .venv activated, use scripts/run and scripts/rst instead.

class Solution:
    def isolatedPairs(self, n: int, links: list[list[int]]) -> int:
        raise NotImplementedError


if __name__ == "__main__":
    # print(Solution().isolatedPairs(4, [[0, 1], [2, 3]]))
    # # expected: 4
    pass

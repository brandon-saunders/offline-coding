# Run the tests from the repo root:
#   run pb 33
#   run 33-radio-groups
#   run pb 33 -v               # verbose output
#   run pb 33 -k <test_name>   # run only matching tests
#   run pb 33 -d               # run this file's __main__ block (debugging)
#
# Reset the problem (asks for confirmation):
#   rst pb 33
#   rst --all                  # reset all problems
# Without the .venv activated, use scripts/run and scripts/rst instead.

class Solution:
    def radioGroups(self, n: int, edges: list[list[int]]) -> int:
        raise NotImplementedError


if __name__ == "__main__":
    # print(Solution().radioGroups(3, [[0, 1]]))
    # # expected: 2
    pass

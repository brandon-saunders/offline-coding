# Run the tests from the repo root:
#   run pb 44
#   run 44-lit-minutes
#   run pb 44 -v               # verbose output
#   run pb 44 -k <test_name>   # run only matching tests
#   run pb 44 -d               # run this file's __main__ block (debugging)
#
# Reset the problem (asks for confirmation):
#   rst pb 44
#   rst --all                  # reset all problems
# Without the .venv activated, use scripts/run and scripts/rst instead.

class Solution:
    def litMinutes(self, slots: list[list[int]]) -> int:
        raise NotImplementedError


if __name__ == "__main__":
    # print(Solution().litMinutes([[1, 4], [2, 6]]))
    # # expected: 5
    pass

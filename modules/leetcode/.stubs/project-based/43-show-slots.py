# Run the tests from the repo root:
#   run pb 43
#   run 43-show-slots
#   run pb 43 -v               # verbose output
#   run pb 43 -k <test_name>   # run only matching tests
#   run pb 43 -d               # run this file's __main__ block (debugging)
#
# Reset the problem (asks for confirmation):
#   rst pb 43
#   rst --all                  # reset all problems
# Without the .venv activated, use scripts/run and scripts/rst instead.

class Solution:
    def showSlots(self, slots: list[list[int]]) -> int:
        raise NotImplementedError


if __name__ == "__main__":
    # print(Solution().showSlots([[0, 2], [2, 4]]))
    # # expected: 2
    pass

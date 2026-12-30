# Run the tests from the repo root:
#   run pb 3
#   run 03-peak-minutes
#   run pb 3 -v               # verbose output
#   run pb 3 -k <test_name>   # run only matching tests
#   run pb 3 -d               # run this file's __main__ block (debugging)
#
# Reset the problem (asks for confirmation):
#   rst pb 3
#   rst --all                 # reset all problems
# Without the .venv activated, use scripts/run and scripts/rst instead.

class Solution:
    def peakMinutes(self, slots: list[list[int]]) -> int:
        raise NotImplementedError


if __name__ == "__main__":
    # print(Solution().peakMinutes([[0, 5], [1, 2], [3, 5]]))
    # # expected: 3
    pass

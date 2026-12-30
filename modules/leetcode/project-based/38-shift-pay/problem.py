# Run the tests from the repo root:
#   run pb 38
#   run 38-shift-pay
#   run pb 38 -v               # verbose output
#   run pb 38 -k <test_name>   # run only matching tests
#   run pb 38 -d               # run this file's __main__ block (debugging)
#
# Reset the problem (asks for confirmation):
#   rst pb 38
#   rst --all                  # reset all problems
# Without the .venv activated, use scripts/run and scripts/rst instead.

class Solution:
    def shiftPay(self, a: list[int]) -> int:
        raise NotImplementedError


if __name__ == "__main__":
    # print(Solution().shiftPay([4, 3, 2, 5]))
    # # expected: 9
    pass

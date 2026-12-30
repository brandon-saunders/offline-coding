# Run the tests from the repo root:
#   run pb 29
#   run 29-splice-bill
#   run pb 29 -v               # verbose output
#   run pb 29 -k <test_name>   # run only matching tests
#   run pb 29 -d               # run this file's __main__ block (debugging)
#
# Reset the problem (asks for confirmation):
#   rst pb 29
#   rst --all                  # reset all problems
# Without the .venv activated, use scripts/run and scripts/rst instead.

class Solution:
    def spliceBill(self, a: list[int]) -> int:
        raise NotImplementedError


if __name__ == "__main__":
    # print(Solution().spliceBill([1, 2, 3]))
    # # expected: 9
    pass

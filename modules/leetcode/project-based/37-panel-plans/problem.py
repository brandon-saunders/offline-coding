# Run the tests from the repo root:
#   run pb 37
#   run 37-panel-plans
#   run pb 37 -v               # verbose output
#   run pb 37 -k <test_name>   # run only matching tests
#   run pb 37 -d               # run this file's __main__ block (debugging)
#
# Reset the problem (asks for confirmation):
#   rst pb 37
#   rst --all                  # reset all problems
# Without the .venv activated, use scripts/run and scripts/rst instead.

class Solution:
    def panelPlans(self, n: int) -> int:
        raise NotImplementedError


if __name__ == "__main__":
    # print(Solution().panelPlans(3))
    # # expected: 2
    pass

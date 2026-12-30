# Run the tests from the repo root:
#   run pb 7
#   run 07-forced-build-order
#   run pb 7 -v               # verbose output
#   run pb 7 -k <test_name>   # run only matching tests
#   run pb 7 -d               # run this file's __main__ block (debugging)
#
# Reset the problem (asks for confirmation):
#   rst pb 7
#   rst --all                 # reset all problems
# Without the .venv activated, use scripts/run and scripts/rst instead.

class Solution:
    def forcedBuildOrder(self, logs: list[str]) -> str:
        raise NotImplementedError


if __name__ == "__main__":
    # print(Solution().forcedBuildOrder(['ac', 'cb']))
    # # expected: 'acb'
    pass

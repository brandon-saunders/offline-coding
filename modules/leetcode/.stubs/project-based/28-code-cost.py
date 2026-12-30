# Run the tests from the repo root:
#   run pb 28
#   run 28-code-cost
#   run pb 28 -v               # verbose output
#   run pb 28 -k <test_name>   # run only matching tests
#   run pb 28 -d               # run this file's __main__ block (debugging)
#
# Reset the problem (asks for confirmation):
#   rst pb 28
#   rst --all                  # reset all problems
# Without the .venv activated, use scripts/run and scripts/rst instead.

class Solution:
    def codeCost(self, words: list[str]) -> int:
        raise NotImplementedError


if __name__ == "__main__":
    # print(Solution().codeCost(['go', 'gone']))
    # # expected: 4
    pass

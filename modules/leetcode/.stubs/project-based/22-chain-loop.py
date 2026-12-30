# Run the tests from the repo root:
#   run pb 22
#   run 22-chain-loop
#   run pb 22 -v               # verbose output
#   run pb 22 -k <test_name>   # run only matching tests
#   run pb 22 -d               # run this file's __main__ block (debugging)
#
# Reset the problem (asks for confirmation):
#   rst pb 22
#   rst --all                  # reset all problems
# Without the .venv activated, use scripts/run and scripts/rst instead.

class Solution:
    def chainLoop(self, a: list[int]) -> int:
        raise NotImplementedError


if __name__ == "__main__":
    # print(Solution().chainLoop([1, 2, 1]))
    # # expected: 2
    pass

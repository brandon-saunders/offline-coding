# Run the tests from the repo root:
#   run pb 9
#   run 09-late-echo
#   run pb 9 -v               # verbose output
#   run pb 9 -k <test_name>   # run only matching tests
#   run pb 9 -d               # run this file's __main__ block (debugging)
#
# Reset the problem (asks for confirmation):
#   rst pb 9
#   rst --all                 # reset all problems
# Without the .venv activated, use scripts/run and scripts/rst instead.

class Solution:
    def lateEcho(self, a: list[int]) -> int:
        raise NotImplementedError


if __name__ == "__main__":
    # print(Solution().lateEcho([3, 1, 3]))
    # # expected: 2
    pass

# Run the tests from the repo root:
#   run pb 26
#   run 26-leaf-load
#   run pb 26 -v               # verbose output
#   run pb 26 -k <test_name>   # run only matching tests
#   run pb 26 -d               # run this file's __main__ block (debugging)
#
# Reset the problem (asks for confirmation):
#   rst pb 26
#   rst --all                  # reset all problems
# Without the .venv activated, use scripts/run and scripts/rst instead.

class Solution:
    def leafLoad(self, a: list[int]) -> int:
        raise NotImplementedError


if __name__ == "__main__":
    # print(Solution().leafLoad([]))
    # # expected: 1
    pass

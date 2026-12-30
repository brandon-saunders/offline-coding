# Run the tests from the repo root:
#   run pb 48
#   run 48-odd-lights
#   run pb 48 -v               # verbose output
#   run pb 48 -k <test_name>   # run only matching tests
#   run pb 48 -d               # run this file's __main__ block (debugging)
#
# Reset the problem (asks for confirmation):
#   rst pb 48
#   rst --all                  # reset all problems
# Without the .venv activated, use scripts/run and scripts/rst instead.

class Solution:
    def oddLights(self, a: list[int]) -> int:
        raise NotImplementedError


if __name__ == "__main__":
    # print(Solution().oddLights([3, 1]))
    # # expected: 1
    pass

# Run the tests from the repo root:
#   run pb 30
#   run 30-cooling-rack
#   run pb 30 -v               # verbose output
#   run pb 30 -k <test_name>   # run only matching tests
#   run pb 30 -d               # run this file's __main__ block (debugging)
#
# Reset the problem (asks for confirmation):
#   rst pb 30
#   rst --all                  # reset all problems
# Without the .venv activated, use scripts/run and scripts/rst instead.

class Solution:
    def coolingRack(self, a: list[int], k: int) -> int:
        raise NotImplementedError


if __name__ == "__main__":
    # print(Solution().coolingRack([8, 3], 2))
    # # expected: 5
    pass

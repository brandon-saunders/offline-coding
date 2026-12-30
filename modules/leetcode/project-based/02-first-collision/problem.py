# Run the tests from the repo root:
#   run pb 2
#   run 02-first-collision
#   run pb 2 -v               # verbose output
#   run pb 2 -k <test_name>   # run only matching tests
#   run pb 2 -d               # run this file's __main__ block (debugging)
#
# Reset the problem (asks for confirmation):
#   rst pb 2
#   rst --all                 # reset all problems
# Without the .venv activated, use scripts/run and scripts/rst instead.

class Solution:
    def firstCollision(self, slots: list[list[int]]) -> int:
        raise NotImplementedError


if __name__ == "__main__":
    # print(Solution().firstCollision([[4, 7], [1, 5]]))
    # # expected: 4
    pass

# Run the tests from the repo root:
#   run pb 20
#   run 20-last-beacon
#   run pb 20 -v               # verbose output
#   run pb 20 -k <test_name>   # run only matching tests
#   run pb 20 -d               # run this file's __main__ block (debugging)
#
# Reset the problem (asks for confirmation):
#   rst pb 20
#   rst --all                  # reset all problems
# Without the .venv activated, use scripts/run and scripts/rst instead.

class Solution:
    def lastBeacon(self, a: list[int], k: int) -> int:
        raise NotImplementedError


if __name__ == "__main__":
    # print(Solution().lastBeacon([2, 2, 5], 2))
    # # expected: 1
    pass

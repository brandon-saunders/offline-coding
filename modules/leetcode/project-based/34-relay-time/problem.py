# Run the tests from the repo root:
#   run pb 34
#   run 34-relay-time
#   run pb 34 -v               # verbose output
#   run pb 34 -k <test_name>   # run only matching tests
#   run pb 34 -d               # run this file's __main__ block (debugging)
#
# Reset the problem (asks for confirmation):
#   rst pb 34
#   rst --all                  # reset all problems
# Without the .venv activated, use scripts/run and scripts/rst instead.

class Solution:
    def relayTime(self, n: int, edges: list[list[int]]) -> int:
        raise NotImplementedError


if __name__ == "__main__":
    # print(Solution().relayTime(2, [[0, 1]]))
    # # expected: 1
    pass

# Run the tests from the repo root:
#   run pb 18
#   run 18-relay-depth
#   run pb 18 -v               # verbose output
#   run pb 18 -k <test_name>   # run only matching tests
#   run pb 18 -d               # run this file's __main__ block (debugging)
#
# Reset the problem (asks for confirmation):
#   rst pb 18
#   rst --all                  # reset all problems
# Without the .venv activated, use scripts/run and scripts/rst instead.

class Solution:
    def relayDepth(self, s: str) -> int:
        raise NotImplementedError


if __name__ == "__main__":
    # print(Solution().relayDepth('uudd'))
    # # expected: 2
    pass

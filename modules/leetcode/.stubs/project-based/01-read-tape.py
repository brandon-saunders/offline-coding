# Run the tests from the repo root:
#   run pb 1
#   run 01-read-tape
#   run pb 1 -v               # verbose output
#   run pb 1 -k <test_name>   # run only matching tests
#   run pb 1 -d               # run this file's __main__ block (debugging)
#
# Reset the problem (asks for confirmation):
#   rst pb 1
#   rst --all                 # reset all problems
# Without the .venv activated, use scripts/run and scripts/rst instead.

class Solution:
    def readTape(self, tape: str) -> list[str]:
        raise NotImplementedError


if __name__ == "__main__":
    # print(Solution().readTape('3#a#b0#'))
    # # expected: ['a#b', '']
    pass

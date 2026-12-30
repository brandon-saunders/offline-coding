# Run the tests from the repo root:
#   run pb 19
#   run 19-crate-limit
#   run pb 19 -v               # verbose output
#   run pb 19 -k <test_name>   # run only matching tests
#   run pb 19 -d               # run this file's __main__ block (debugging)
#
# Reset the problem (asks for confirmation):
#   rst pb 19
#   rst --all                  # reset all problems
# Without the .venv activated, use scripts/run and scripts/rst instead.

class Solution:
    def crateLimit(self, a: list[int], k: int) -> int:
        raise NotImplementedError


if __name__ == "__main__":
    # print(Solution().crateLimit([3, 1, 2], 2))
    # # expected: 3
    pass

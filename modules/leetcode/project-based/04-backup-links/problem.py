# Run the tests from the repo root:
#   run pb 4
#   run 04-backup-links
#   run pb 4 -v               # verbose output
#   run pb 4 -k <test_name>   # run only matching tests
#   run pb 4 -d               # run this file's __main__ block (debugging)
#
# Reset the problem (asks for confirmation):
#   rst pb 4
#   rst --all                 # reset all problems
# Without the .venv activated, use scripts/run and scripts/rst instead.

class Solution:
    def backupLinks(self, n: int, links: list[list[int]]) -> list[int]:
        raise NotImplementedError


if __name__ == "__main__":
    # print(Solution().backupLinks(3, [[0, 1], [1, 2], [2, 0]]))
    # # expected: [2]
    pass

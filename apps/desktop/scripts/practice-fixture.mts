// Synthetic exercises for testing legacy catalog IDs without shipping legacy content.
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'

const pair = `import pytest
from testinfo import check
from problem import Solution


@pytest.mark.parametrize("values, total, result", [
    pytest.param([13, 31, 6], 44, [0, 1], id="example-1"),
    pytest.param([4, 13, 17], 21, [0, 2], id="example-2"),
    pytest.param([-2, 8, 7], 6, [0, 1], id="example-3"),
    pytest.param([8, 1, 1], 2, [1, 2], id="duplicate"),
])
def test_pair(values, total, result):
    check(lambda: Solution().twoSum(values, total), result, inputs={"nums":values, "target":total})
`
const chain = `from problem import Solution, ListNode
from testinfo import check


def test_example():
    check(lambda: Solution().reverseList(ListNode(42)).val, 42, inputs={"head": [42]})
`
const search = `from problem import Solution
from testinfo import check


def test_example():
    check(lambda: Solution().search([5, 33, 91], 33), 1, inputs={"nums": [5,33,91], "target":33})
`
const stack = `from problem import MinStack
from testinfo import check


def test_example():
    check(lambda: MinStack(), None, inputs={})
`
const cases: Record<string, [string, string, string, string?, string?]> = {
  '0001-two-sum': ['Two Sum', 'twoSum(self, nums: list[int], target: int) -> list[int]', pair],
  '0036-valid-sudoku': ['Valid Sudoku', 'validate(self, grid)', '', 'Medium'],
  '0704-binary-search': ['Binary Search', 'search(self, nums, target)', search],
  '0155-min-stack': ['Min Stack', '__init__(self)', stack, 'Medium'],
  '0206-reverse-linked-list': [
    'Reverse Linked List',
    'reverseList(self, head: ListNode) -> ListNode',
    chain,
    'Easy',
    'ListNode'
  ],
  '0133-clone-graph': ['Clone Graph', 'cloneGraph(self, node: Node)', '', 'Medium', 'Node'],
  '0297-tree-codec': ['Tree Codec', 'serialize(self, root: TreeNode)', '', 'Hard', 'TreeNode']
}

export function seedPractice(root: string, ids = Object.keys(cases)): void {
  const source = resolve(import.meta.dirname, '../../../modules/leetcode')
  for (const file of ['testinfo.py', 'conftest.py', 'debug_helpers.py'])
    copyFileSync(join(source, file), join(root, file))
  for (const id of ids) {
    const [title, signature, suite, level = 'Easy', helper] = cases[id]
    const folder = join(
      'leetcode',
      id.startsWith('0704') ? 'binary-search' : 'arrays-and-hashing',
      id
    )
    const stub = join(root, '.stubs', folder + '.py')
    const cls = id.startsWith('0155') ? 'MinStack' : id.startsWith('0297') ? 'Codec' : 'Solution'
    const prefix = helper
      ? `from __future__ import annotations\n\nclass ${helper}:\n    def __init__(self, val):\n        self.val = val\n        self.next = None\n\n`
      : ''
    const code =
      prefix + `class ${cls}:\n    def ${signature}:\n        raise NotImplementedError\n`
    mkdirSync(dirname(stub), { recursive: true })
    mkdirSync(join(root, folder), { recursive: true })
    writeFileSync(stub, code)
    writeFileSync(join(root, folder, 'problem.py'), code)
    writeFileSync(join(root, folder, 'test_problem.py'), suite)
    writeFileSync(
      join(root, folder, 'problem-description.md'),
      `# ${parseInt(id)}. ${title}\n\n${level}\n\nSynthetic test fixture.\n`
    )
    for (const doc of ['solution', 'preface']) writeFileSync(join(root, folder, doc + '.md'), title)
  }
}

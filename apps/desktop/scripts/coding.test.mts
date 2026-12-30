// Run with Node's TypeScript support. Tests use disposable files, never the live tracker.
import { seedPractice } from './practice-fixture.mts'
import { after, test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import type { Mode, Result } from '../src/shared/coding.ts'
import type { ProblemProgress } from '../../../modules/leetcode/dashboard/shared/types.ts'
import { judge } from '../src/main/coding/judge.ts'
import { readSource } from '../src/main/coding/source.ts'
import { editorCode, editorResult, newlineCount, providedCode } from '../src/shared/practice.ts'
import { appendAction, readProgress } from '../../../modules/leetcode/dashboard/server/progress.ts'
import { scanRepo } from '../../../modules/leetcode/dashboard/server/repo.ts'

const source = resolve(import.meta.dirname, '../../../modules/leetcode')
const root = mkdtempSync(join(tmpdir(), 'judge-test-'))
after(() => rmSync(root, { recursive: true, force: true }))
seedPractice(root)
const python =
  process.env.OFFLINE_CODING_PYTHON ||
  join(source, '.venv', process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python')
const runner = resolve(import.meta.dirname, '../resources/coding_runner.py')
const { problems } = scanRepo(root)
const twoSum = problems.find((p) => p.id === '1')!
const reverseList = problems.find((p) => p.id === '206')!
const solution = `class Solution:
    def twoSum(self, nums, target):
        print("running")
        seen = {}
        for i, n in enumerate(nums):
            if target - n in seen:
                return [seen[target - n], i]
            seen[n] = i
`

function check(
  code: string,
  mode: Mode = 'run',
  problem = twoSum,
  signal = new AbortController().signal
): Promise<Result> {
  return judge(root, python, runner, problem.folder, code, mode, signal)
}

test('examples and the complete suite run the draft, including stdout', async () => {
  const result = await check(solution)
  assert.equal(result.status, 'Examples passed')
  assert.equal(result.total, 3)
  assert.equal(result.cases.length, 3)
  assert.equal(result.cases[0].output, '[0, 1]')
  assert.match(result.stdout ?? '', /running/)
  const all = await check(solution, 'submit')
  assert.equal(all.status, 'Accepted')
  assert.equal(all.total, all.passed)
  assert.ok(all.total > result.total)
})

test('failures keep the first case, editor line and stack trace', async () => {
  const wrong = await check(
    solution.replace('return [seen[target - n], i]', 'return [0, 1]'),
    'submit'
  )
  assert.equal(wrong.status, 'Wrong Answer')
  assert.equal(wrong.failedAt, 2)
  assert.match(wrong.failure ?? '', /EXPECTED:[\s\S]*OUTPUT:/)
  assert.ok(wrong.passed > 1)
  const syntax = await check('class Solution:\n    x = (]')
  assert.equal(syntax.status, 'SyntaxError')
  assert.equal(syntax.line, 2)
  const missing = await check('import missing_practice_library')
  assert.equal(missing.status, 'ModuleNotFoundError')
  assert.equal(missing.line, 1)
  assert.doesNotMatch(missing.trace ?? '', /test_problem\.py/)
  const stack = problems.find((p) => p.id === '155')!
  const exception = await check(
    'class MinStack:\n    def __init__(self):\n        raise ValueError("constructor")',
    'run',
    stack
  )
  assert.equal(exception.status, 'ValueError')
  assert.equal(exception.line, 3)
  assert.match(exception.trace ?? '', /constructor/)
})

test('starters hide future imports and comment only the supplied classes', () => {
  for (const { folder } of problems) {
    const { starter, provided } = readSource(root, folder)
    assert.doesNotMatch(starter, /^from __future__ import annotations/m, folder)
    assert.equal(editorCode(starter, provided), starter, folder)
    assert.equal(starter.match(/^class /gm)?.length, 1, folder)
  }
  for (const [id, helper, target] of [
    ['206', 'ListNode', 'Solution'],
    ['133', 'Node', 'Solution'],
    ['297', 'TreeNode', 'Codec']
  ]) {
    const { starter, provided } = readSource(root, problems.find((p) => p.id === id)!.folder)
    const [header, body] = starter.split('class ' + target + ':')
    assert.ok(header.includes('# class ' + helper + ':'))
    assert.ok(
      header
        .trim()
        .split('\n')
        .every((line) => line.startsWith('#'))
    )
    assert.ok(body.includes('raise NotImplementedError'))
    assert.ok(provided.includes('class ' + helper + ':'))
    assert.ok(!provided.includes('class ' + target + ':'))
  }
})

test('custom helpers are hidden independently of which exercises are installed', () => {
  for (const [helper, target] of [
    ['TreeNode', 'BSTIterator'],
    ['NestedInteger', 'NestedIterator'],
    ['Interval', 'Solution']
  ]) {
    const code = `class ${helper}:\n    pass\n\nclass ${target}:\n    def solve(self):\n        raise NotImplementedError\n`
    const supplied = providedCode(code)
    assert.equal(supplied, `class ${helper}:\n    pass\n`)
    assert.ok(editorCode(code, supplied).includes(`# class ${helper}:`))
    assert.ok(editorCode(code, supplied).includes(`\nclass ${target}:`))
  }
})

test('old drafts and previews keep custom code and point to the visible error line', () => {
  const { provided, starter } = readSource(root, reverseList.folder)
  const custom = 'class Cache:\n    pass\n\n'
  const body = starter
    .slice(starter.indexOf('class Solution:'))
    .replace('NotImplementedError', 'ValueError')
  const original = provided + '\n\n' + custom + body
  const visible = editorCode(original, provided)
  assert.equal(visible, starter.slice(0, starter.indexOf('class Solution:')) + custom + body)
  const line = newlineCount(original)
  const result = editorResult(
    {
      status: 'ValueError',
      passed: 0,
      total: 1,
      cases: [],
      ms: 0,
      line,
      trace: `  Test line 43 in test_reversal\n  Line ${line} in reverseList`
    },
    line - newlineCount(visible)
  )
  assert.equal(result.line, newlineCount(visible))
  assert.equal(
    result.trace,
    `  Test line 43 in test_reversal\n  Line ${result.line} in reverseList`
  )
  const edited = original.replace('self.val = val', 'self.val = val + 1')
  assert.match(editorCode(edited, provided), /^class ListNode:/m)
})

test('Reverse Linked List runs with hidden annotations and nodes even after deleting the comments', async () => {
  const { starter } = readSource(root, reverseList.folder)
  const solved = starter.replace(
    'raise NotImplementedError',
    `assert isinstance(self.reverseList.__annotations__["head"], str)
        previous = None
        while head:
            assert isinstance(head, ListNode)
            head.next, previous, head = previous, head, head.next
        return previous`
  )
  assert.equal((await check(solved, 'run', reverseList)).status, 'Examples passed')
  const bare = solved.slice(solved.indexOf('class Solution:'))
  assert.equal((await check(bare, 'submit', reverseList)).status, 'Accepted')
  const failure = await check(starter, 'run', reverseList)
  assert.equal(failure.status, 'NotImplementedError')
  assert.equal(failure.line, newlineCount(starter))
  assert.ok(failure.trace?.includes(`Line ${failure.line} in reverseList`))
  const syntax = await check('class Solution:\n    x = (]', 'run', reverseList)
  assert.equal(syntax.status, 'SyntaxError')
  assert.equal(syntax.line, 2)
})

test('cancel stops a stuck draft', async () => {
  const controller = new AbortController()
  const stuck = check('while True: pass', 'run', twoSum, controller.signal)
  setTimeout(() => controller.abort(), 350)
  assert.equal((await stuck).status, 'Stopped')
})

test('history replays manual stages, failed attempts, accepted submits and undo', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'coding-log-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const file = join(dir, 'events.jsonl')
  const problem = twoSum.key
  const state = (): ProblemProgress => readProgress(file)[problem]
  const submit = (status: string, passed: number): string =>
    appendAction(
      {
        type: 'submit',
        problem,
        submission: { code: solution, result: { status, passed, total: 3, cases: [], ms: 1 } }
      },
      file
    ).eventId!
  appendAction({ type: 'stage', stage: 2, problem }, file)
  const failed = submit('Wrong Answer', 1)
  assert.equal(state().stage, 2)
  assert.equal(state().completions.length, 0)
  assert.equal(state().attempts[0].submission.result.status, 'Wrong Answer')
  const passed = submit('Accepted', 3)
  assert.equal(state().stage, 2)
  assert.equal(state().stageSolves, 1)
  assert.equal(state().attempts[1].submission.code, solution)
  assert.equal(state().completions.length, 1)
  appendAction({ type: 'remove', problem, completion: passed }, file)
  assert.equal(state().stage, 2)
  assert.equal(state().stageSolves, 0)
  assert.deepEqual(
    state().attempts.map((a) => a.id),
    [failed]
  )
  appendAction({ type: 'remove', problem, completion: failed }, file)
  assert.equal(state().attempts.length, 0)
  assert.equal(state().stage, 2)
})
